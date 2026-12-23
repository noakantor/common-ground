import { describe, expect, it } from 'vitest'
import { initialState } from './seed'
import { advanceTo } from './days'
import { reducer, suggestedStep, type Action } from './reducer'
import { extension, isFree, returnRows, nextFree, pickupCounts, returnCounts, searchCatalog, totals } from './rules'
import { load, save } from './storage'
import { period, range } from './dates'
import type { Inspection, State } from './types'

const J12 = '2026-06-12', J15 = '2026-06-15', JULY = '2026-07-06'
const run = (s: State, ...actions: Action[]) => actions.reduce(reducer, s)
const plan: Action = { type: 'setPlan', plan: { category: 'Camping & Travel', from: J12, to: J15, pickup: 'Central Library' } }
const add = (itemId: string): Action => ({ type: 'add', itemId })
const confirm: Action = { type: 'confirm' }
const planned = () => run(initialState(), plan)
const reserved = () => run(planned(), add('tent'), confirm)
const damaged: Inspection = {
  condition: 'Damaged', checks: ['Body and structure intact'], cleanliness: 'Clean', damage: true,
  damageType: 'Broken part', description: 'Zipper mechanism does not close properly.', photos: [],
}
const handOver: Action = { type: 'handOver', loanId: '10486' }

describe('dates', () => {
  it('labels ranges', () => {
    expect(range(J12, J15)).toBe('June 12–15')
    expect(range('2026-06-28', '2026-07-02')).toBe('June 28–July 2')
    expect(period(J12, J15)).toBe('June 12 – June 15, 2026')
  })
})

describe('reserving', () => {
  it('takes cost plus hold for the tent', () => {
    const s = reserved()
    expect(s.credits).toBe(8)
    expect(s.loans.find((l) => l.mine)?.number).toBe('#10486')
    expect(s.cart).toEqual([])
  })
  it('totals two and three items', () => {
    const two = run(planned(), add('tent'), add('sleeping-bag'))
    expect(totals(two)).toMatchObject({ total: 18, left: 2, short: 0 })
    const three = run(two, add('stove'))
    expect(totals(three)).toMatchObject({ total: 24, short: 4 })
    expect(run(three, confirm)).toBe(three)
  })
  it('gives every item in one reservation the same number', () => {
    const s = run(planned(), add('tent'), add('sleeping-bag'), confirm)
    expect(s.loans.filter((l) => l.mine).map((l) => l.number)).toEqual(['#10486', '#10486'])
    expect(s.credits).toBe(2)
  })
  it('never charges twice', () => {
    expect(run(reserved(), confirm).credits).toBe(8)
  })
  it('refuses items that stopped being free after changing dates', () => {
    const s = run(initialState(), { type: 'setPlan', plan: { from: '2026-06-18', to: '2026-06-20', pickup: 'Central Library' } }, add('cooler'), plan)
    expect(isFree(s, 'cooler', J12, J15)).toBe(false)
    expect(run(s, confirm)).toBe(s)
  })
  it('knows when the cooler is free again', () => {
    const s = planned()
    expect(isFree(s, 'cooler', J12, J15)).toBe(false)
    expect(nextFree(s, 'cooler')).toBe('2026-06-18')
  })
  it('refuses reservations past June 30 during June', () => {
    const s = run(initialState(), { type: 'setPlan', plan: { from: '2026-06-28', to: '2026-07-03', pickup: 'Central Library' } }, add('tent'))
    expect(run(s, confirm)).toBe(s)
  })
})

describe('catalog', () => {
  const base = { category: 'Camping & Travel' as const }
  it('searches', () => {
    const s = planned()
    expect(searchCatalog(s, base)).toHaveLength(6)
    expect(searchCatalog(s, { ...base, q: 'tent' })).toHaveLength(1)
    expect(searchCatalog(s, { ...base, q: 'kayak' })).toHaveLength(0)
    expect(searchCatalog(s, { ...base, conditions: ['Like New'] }).map((i) => i.id)).toEqual(['sleeping-bag', 'lantern'])
    expect(searchCatalog(s, { ...base, lowHold: true })).toHaveLength(4)
    expect(searchCatalog(s, { category: 'Kitchen & Baking' }).map((i) => i.id)).toEqual(['baking-set'])
    expect(searchCatalog(s, { category: 'Arts & Crafts', branches: ['Central Library'] })).toHaveLength(0)
  })
})

describe('staff side', () => {
  it('refuses handover before the pickup date', () => {
    const s = reserved()
    expect(run(s, handOver)).toBe(s)
  })
  it('hands over once', () => {
    const s = run(advanceTo(reserved(), J12), handOver)
    expect(s.loans.find((l) => l.id === '10486')?.status).toBe('onLoan')
    expect(pickupCounts(s)).toEqual({ ready: 2, pickedUpToday: 3, upcoming: 2, missing: 0 })
  })
  it('matches the drawn counts', () => {
    expect(pickupCounts(advanceTo(initialState(), J12))).toEqual({ ready: 3, pickedUpToday: 2, upcoming: 2, missing: 0 })
    expect(returnCounts(advanceTo(initialState(), J15))).toEqual({ pending: 5, damaged: 2, cleaning: 3, open: 4 })
  })
  it('releases the hold once when the damaged tent goes to repair', () => {
    let s = run(advanceTo(reserved(), J15), { type: 'completeInspection', loanId: '10486', inspection: damaged })
    const noOne: Action = { type: 'saveNext', loanId: '10486', next: 'repair', employee: '', notes: '' }
    expect(run(s, noOne)).toBe(s)
    const save: Action = { ...noOne, employee: 'Tomer Azulay' }
    s = run(s, save, save)
    expect(s.credits).toBe(18)
    expect(s.loans.find((l) => l.id === '10486')?.status).toBe('inRepair')
    expect(isFree(s, 'tent', '2026-06-20', '2026-06-22')).toBe(false)
    expect(returnCounts(s)).toMatchObject({ pending: 4, damaged: 2 })
  })
  it('refuses an inspection with missing damage details', () => {
    const s = advanceTo(reserved(), J15)
    expect(run(s, { type: 'completeInspection', loanId: '10486', inspection: { ...damaged, description: ' ' } })).toBe(s)
  })
  it('puts a cleaned item back in the catalog', () => {
    const s = run(advanceTo(initialState(), J15), { type: 'markCleaned', loanId: '10476' })
    expect(s.loans.find((l) => l.id === '10476')?.status).toBe('completed')
    expect(searchCatalog(s, { category: 'Hosting & Events' }).map((i) => i.name)).toEqual(['Tableware Set for 12', 'Folding Table'])
  })
  it('replaces the cooler', () => {
    const s = run(advanceTo(initialState(), J12), { type: 'replace', loanId: '10491', reason: 'Can’t find it', itemId: 'wheeled-cooler' })
    expect(s.loans.find((l) => l.id === '10491')).toMatchObject({ itemId: 'wheeled-cooler', hold: 8, cost: 0, status: 'onLoan' })
    expect(s.items.find((i) => i.id === 'cooler')?.status).toBe('missing')
    expect(pickupCounts(s)).toEqual({ ready: 2, pickedUpToday: 3, upcoming: 2, missing: 1 })
  })
  it('cancels and refunds the tent', () => {
    const cancel: Action = { type: 'cancel', loanId: '10486', reason: 'It’s damaged' }
    const s = run(advanceTo(reserved(), J12), cancel, cancel)
    expect(s.credits).toBe(20)
    expect(s.loans.find((l) => l.id === '10486')?.status).toBe('cancelled')
  })
})

describe('contributions', () => {
  const approve = (number: string): Action => ({ type: 'approve', number, condition: 'Fair', checks: 4, cost: 1, hold: 3, description: 'A can.' })
  it('gives 15 once for the watering can and adds it', () => {
    const s = run(advanceTo(reserved(), J12), approve('#C-2031'), approve('#C-2031'))
    expect(s.credits).toBe(23)
    expect(searchCatalog(s, { category: 'Garden & Outdoor' }).map((i) => i.name)).toEqual(['Garden Wheelbarrow', 'Metal Watering Can'])
  })
  it('gives 5 for lending', () => {
    let s = run(initialState(), {
      type: 'sendContribution',
      draft: { kind: 'lend', name: 'Drill', category: 'Home & DIY', condition: 'Good', description: '', photos: ['x'], branch: 'Central Library', dropDate: J12, until: '2026-12-31' },
    })
    expect(run(s, approve('#C-2031'))).toBe(s)
    s = run(advanceTo(s, J12), approve('#C-2031'))
    expect(s.credits).toBe(20 - 12 + 5)
    expect(s.contributions.filter((c) => c.mine)).toHaveLength(1)
  })
  it('keeps the reason when not accepted', () => {
    const s = run(advanceTo(reserved(), J12), { type: 'reject', number: '#C-2031', reason: 'Missing parts', message: 'No spout' })
    expect(s.credits).toBe(8)
    expect(s.contributions.find((c) => c.mine)).toMatchObject({ status: 'notAccepted', reason: 'Missing parts' })
  })
})

describe('demo days and extending', () => {
  it('fills skipped steps', () => {
    const s = advanceTo(initialState(), JULY)
    expect(s.credits).toBe(12)
    expect(s.loans.find((l) => l.id === '10531')).toMatchObject({ to: '2026-07-10', status: 'onLoan', itemId: 'sleeping-bag' })
    expect(s.loans.find((l) => l.id === '10486')?.status).toBe('completed')
    expect(advanceTo(s, J12)).toBe(s)
  })
  it('prices extensions', () => {
    const s = advanceTo(initialState(), JULY)
    expect(extension(s, '10531', '2026-07-13')).toMatchObject({ days: 3, cost: 1, allowed: true })
    expect(extension(s, '10531', '2026-07-11').cost).toBe(1)
    expect(extension(s, '10531', '2026-07-14').cost).toBe(2)
    const go: Action = { type: 'extend', loanId: '10531', to: '2026-07-13' }
    expect(run(s, go, go).credits).toBe(11)
  })
  it('respects someone else’s booking', () => {
    const s = run(advanceTo(initialState(), JULY), { type: 'toggleBag' })
    expect(extension(s, '10531', '2026-07-12')).toMatchObject({ allowed: false, takenFrom: '2026-07-12' })
    expect(extension(s, '10531', '2026-07-11').allowed).toBe(true)
  })
  it('drops dates that passed without confirming', () => {
    const s = advanceTo(run(planned(), add('sleeping-bag')), J15)
    expect(s.plan.from).toBeUndefined()
    expect(s.cart).toEqual(['sleeping-bag'])
  })
})

describe('saving', () => {
  it('starts fresh on damaged or old data', () => {
    expect(load('{oops').wasReset).toBe(true)
    expect(load(JSON.stringify({ version: -1 }))).toEqual({ state: initialState(), wasReset: true })
    expect(load(null).wasReset).toBe(false)
    expect(load(JSON.stringify(reserved())).state.credits).toBe(8)
  })
  it('drops only uploaded photos when storage is full', () => {
    let kept = ''
    const store = { setItem: (_: string, v: string) => { if (v.includes('data:image')) throw new Error('full'); kept = v } }
    const s = reserved()
    s.contributions = [{ ...s.contributions[0], photos: ['data:image/jpeg;base64,AAAA', '/photos/tent.jpg'] }]
    expect(save(store, s)).toBe('photosDropped')
    expect(JSON.parse(kept)).toMatchObject({ credits: 8, contributions: [{ photos: ['/photos/tent.jpg'] }] })
  })
})

describe('changing course', () => {
  it('moves the tent to new dates at no cost, but not onto taken dates', () => {
    const s = run(reserved(), { type: 'reschedule', number: '#10486', from: '2026-06-20', to: '2026-06-23' })
    expect(s.loans.find((l) => l.id === '10486')).toMatchObject({ from: '2026-06-20', to: '2026-06-23', status: 'upcoming' })
    expect(s.credits).toBe(8)
    const cooler = run(initialState(), { type: 'setPlan', plan: { category: 'Camping & Travel', from: '2026-06-20', to: '2026-06-22', pickup: 'Central Library' } }, add('cooler'), confirm)
    const number = cooler.loans.find((l) => l.mine)!.number
    expect(run(cooler, { type: 'reschedule', number, from: '2026-06-13', to: '2026-06-16' })).toBe(cooler)
  })
  it('cancels Matan’s own reservation and gives everything back', () => {
    const s = run(reserved(), { type: 'cancelMine', number: '#10486' }, { type: 'cancelMine', number: '#10486' })
    expect(s.credits).toBe(20)
    expect(s.loans.find((l) => l.id === '10486')).toMatchObject({ status: 'cancelled', reason: 'Cancelled by the borrower' })
    expect(isFree(s, 'tent', J12, J15)).toBe(true)
  })
  it('lets staff cancel a pickup without marking the item missing', () => {
    const s = run(advanceTo(reserved(), J12), { type: 'cancelReservation', loanId: '10486', reason: 'Borrower didn’t come' })
    expect(s.credits).toBe(20)
    expect(s.items.find((i) => i.id === 'tent')?.status).toBe('ok')
    expect(run(s, { type: 'cancelReservation', loanId: '10491', reason: 'Lost interest' })).toBe(s)
  })
})

describe('after a return', () => {
  const broken = () => run(advanceTo(reserved(), J12), handOver)
  const inspected = () => run(advanceTo(broken(), J15), { type: 'completeInspection', loanId: '10486', inspection: damaged })
  it('suggests repair for damage and cleaning for a dirty item', () => {
    expect(suggestedStep(damaged)).toBe('repair')
    expect(suggestedStep({ ...damaged, damage: false, condition: 'Good', cleanliness: 'Deep cleaning' })).toBe('cleaning')
    expect(suggestedStep({ ...damaged, damage: false, condition: 'Good' })).toBe('inventory')
  })
  it('brings a repaired tent back, and Undo puts it back in repair', () => {
    const repair = run(inspected(), { type: 'saveNext', loanId: '10486', next: 'repair', employee: 'Tomer Azulay', notes: '' })
    const fixed = run(repair, { type: 'markRepaired', loanId: '10486' })
    expect(fixed.items.find((i) => i.id === 'tent')?.status).toBe('ok')
    expect(searchCatalog(fixed, { category: 'Camping & Travel', now: true }).map((i) => i.id)).toContain('tent')
    const undone = run(fixed, { type: 'undo' })
    expect(undone.items.find((i) => i.id === 'tent')?.status).toBe('repair')
    expect(undone.loans.find((l) => l.id === '10486')?.status).toBe('inRepair')
    expect(undone.flash).toBeUndefined()
  })
  it('undoes a saved status and takes the released credits back', () => {
    const before = inspected()
    const saved = run(before, { type: 'saveNext', loanId: '10486', next: 'repair', employee: 'Tomer Azulay', notes: '' })
    expect(saved.credits).toBe(18)
    const undone = run(saved, { type: 'undo' })
    expect(undone.credits).toBe(8)
    expect(undone.loans.find((l) => l.id === '10486')?.status).toBe('pendingInspection')
    expect(run(undone, { type: 'undo' })).toBe(undone)
  })
  it('puts a missing cooler back on the shelf', () => {
    const lost = run(advanceTo(initialState(), J12), { type: 'replace', loanId: '10491', reason: 'Can’t find it', itemId: 'wheeled-cooler' })
    const s = run(lost, { type: 'found', itemId: 'cooler' })
    expect(s.items.find((i) => i.id === 'cooler')?.status).toBe('ok')
    expect(pickupCounts(s).missing).toBe(0)
  })
})

describe('the first demo day', () => {
  it('has returns to handle on June 10, sorted out by June 12 if nobody does', () => {
    const s = initialState()
    expect(returnCounts(s)).toMatchObject({ pending: 2, damaged: 1, cleaning: 1 })
    expect(returnRows(s).map((l) => l.number).sort()).toEqual(['#10425', '#10428', '#10431', '#10434', '#10435', '#10437'])
    const later = advanceTo(s, J12)
    expect(later.loans.filter((l) => l.settles).map((l) => l.status).sort()).toEqual(['completed', 'completed', 'completed', 'completed', 'inRepair', 'inRepair'])
    expect(later.items.find((i) => i.id === 'bike-trailer')?.status).toBe('repair')
  })
  it('keeps a return that staff already handled', () => {
    const s = run(initialState(), { type: 'markCleaned', loanId: '10434' })
    expect(advanceTo(s, J12).loans.find((l) => l.id === '10434')?.status).toBe('completed')
  })
  it('gives every item and contribution a photo', () => {
    expect(initialState().contributions.every((c) => c.photos.length > 0)).toBe(true)
    expect(initialState().items.filter((i) => !i.photos.length).map((i) => i.id)).toEqual([])
  })
})

import { expect, test } from 'vitest'
import { advanceTo } from './days'
import { reducer, type Action } from './reducer'
import { canConfirm, extension, searchCatalog } from './rules'
import { initialState } from './seed'
import type { State } from './types'

const run = (s: State, ...actions: Action[]) => actions.reduce(reducer, s)
const C = 'Central Library', N = 'North Branch'
const plan = (from: string, to: string, pickup: typeof C | typeof N = C): Action => ({ type: 'setPlan', plan: { from, to, pickup, dropoff: pickup } })

test('a cancelled tent never comes back as a second loan', () => {
  let s = run(initialState(), plan('2026-06-10', '2026-06-13'), { type: 'add', itemId: 'tent' }, { type: 'confirm' }, { type: 'cancel', loanId: '10486', reason: 'It’s damaged' })
  expect(s.credits).toBe(20)
  s = advanceTo(s, '2026-07-06')
  expect(s.loans.filter((l) => l.itemId === 'tent' && l.mine)).toHaveLength(1)
  expect(new Set(s.loans.map((l) => l.id)).size).toBe(s.loans.length)
  expect(s.credits).toBe(14) // 20, minus 6 for the sleeping bag
})
test('an item is collected at its own branch', () => {
  const s = run(initialState(), plan('2026-06-12', '2026-06-15', N), { type: 'add', itemId: 'tent' })
  expect(canConfirm(s)).toBe(false)
  expect(run(s, { type: 'confirm' }).credits).toBe(20)
})
test('an extension never overlaps a booking that starts before the current return date', () => {
  const s = run(advanceTo(initialState(), '2026-07-06'), { type: 'extend', loanId: '10531', to: '2026-07-13' }, { type: 'toggleBag' })
  expect(extension(s, '10531', '2026-07-16').allowed).toBe(false)
})
test('a lent item leaves the catalog after its last day', () => {
  const s = initialState()
  const lent = { ...s, day: '2026-06-15', items: s.items.map((i) => (i.id === 'lantern' ? { ...i, availableUntil: '2026-06-14' } : i)) }
  expect(searchCatalog(lent, {}).some((i) => i.id === 'lantern')).toBe(false)
})

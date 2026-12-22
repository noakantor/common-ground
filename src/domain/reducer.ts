import { credits, day as dayLabel } from './dates'
import { advanceTo, newLoan } from './days'
import { canConfirm, canReschedule, extension, isReady, itemOf, myUpcoming, nextContributionNumber, nextReservationNumber, reward, similarItems } from './rules'
import { initialState } from './seed'
import type { Condition, ContributionDraft, Inspection, Item, ItemStatus, Loan, LoanStatus, NextStep, Plan, State } from './types'

export type Action =
  | { type: 'setPlan'; plan: Partial<Plan> }
  | { type: 'add'; itemId: string }
  | { type: 'remove'; itemId: string }
  | { type: 'confirm' }
  | { type: 'extend'; loanId: string; to: string }
  | { type: 'notify'; itemId: string }
  | { type: 'profile'; profile: State['profile'] }
  | { type: 'draft'; draft: Partial<ContributionDraft> }
  | { type: 'addPhotos'; photos: string[] }
  | { type: 'sendContribution'; draft: ContributionDraft }
  | { type: 'handOver'; loanId: string; signature?: string }
  | { type: 'replace'; loanId: string; reason: string; itemId: string }
  | { type: 'cancel'; loanId: string; reason: string }
  | { type: 'saveDraft'; loanId: string; inspection: Inspection }
  | { type: 'completeInspection'; loanId: string; inspection: Inspection }
  | { type: 'saveNext'; loanId: string; next: NextStep; employee: string; notes: string }
  | { type: 'markCleaned'; loanId: string }
  | { type: 'markRepaired'; loanId: string }
  | { type: 'found'; itemId: string }
  | { type: 'undo' }
  | { type: 'reschedule'; number: string; from: string; to: string }
  | { type: 'cancelMine'; number: string }
  | { type: 'cancelReservation'; loanId: string; reason: string }
  | { type: 'approve'; number: string; condition: Condition; checks: number; cost: number; hold: number; description: string }
  | { type: 'reject'; number: string; reason: string; message: string }
  | { type: 'clearFlash' }
  | { type: 'setDay'; day: string }
  | { type: 'toggleBag' }
  | { type: 'reset' }

export const firstName = (name: string) => name.split(' ')[0]
export const inspectionReady = (i: Inspection) =>
  !!i.condition && !!i.cleanliness && (i.condition !== 'Damaged' || i.damage) && (!i.damage || (!!i.damageType && !!i.description.trim()))
/** What the inspection says should happen next. */
export const suggestedStep = (i: Inspection): NextStep => (i.damage ? 'repair' : i.cleanliness && i.cleanliness !== 'Clean' ? 'cleaning' : 'inventory')
export const STAFF_CANCEL_REASONS = ['Borrower asked to cancel', 'Borrower didn’t come']
/** Damage found means someone has to own the follow-up. */
export const needsEmployee = (l: Loan) => !!l.inspection?.damage

const emptyDraft = (): ContributionDraft => ({ name: '', description: '', photos: [] })
const REASON_STATUS: Record<string, ItemStatus> = { 'Can’t find it': 'missing', 'It’s damaged': 'repair', 'Not returned yet': 'notReturned' }
const AFTER: Record<NextStep, { loan: LoanStatus; item: ItemStatus; text: string }> = {
  repair: { loan: 'inRepair', item: 'repair', text: 'now in repair' },
  cleaning: { loan: 'awaitingCleaning', item: 'cleaning', text: 'waiting to be cleaned' },
  inventory: { loan: 'completed', item: 'ok', text: 'available to borrow again' },
  out: { loan: 'completed', item: 'out', text: 'out of service' },
}

const patchLoan = (s: State, id: string, patch: Partial<Loan>) => s.loans.map((l) => (l.id === id ? { ...l, ...patch } : l))
const patchItem = (s: State, id: string, patch: Partial<Item>) => s.items.map((i) => (i.id === id ? { ...i, ...patch } : i))
const isAre = (noun: string) => (noun.endsWith('s') ? 'are' : 'is')

/** Every rule is checked here too, so a double click or a stale page can never charge twice. */
export function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'setPlan': return { ...s, plan: { ...s.plan, ...a.plan } }
    case 'add': return s.cart.includes(a.itemId) || !itemOf(s, a.itemId) ? s : { ...s, cart: [...s.cart, a.itemId] }
    case 'remove': return { ...s, cart: s.cart.filter((id) => id !== a.itemId) }
    case 'confirm': {
      if (!canConfirm(s)) return s
      const { from, to, pickup, dropoff } = s.plan
      const number = nextReservationNumber(s)
      const made = s.cart.map((itemId, i) => ({
        ...newLoan(s, itemId, number, i ? `${number}-${i + 1}` : String(number), from!, to!), pickup: pickup!, dropoff: dropoff ?? pickup!,
      }))
      return { ...s, cart: [], loans: [...made, ...s.loans], credits: s.credits - made.reduce((n, l) => n + l.cost + l.hold, 0) }
    }
    case 'extend': {
      const e = extension(s, a.loanId, a.to)
      return e.allowed ? { ...s, credits: s.credits - e.cost, loans: patchLoan(s, a.loanId, { to: a.to, extendedFor: e.cost }) } : s
    }
    case 'notify': return s.notify.includes(a.itemId) ? s : { ...s, notify: [...s.notify, a.itemId] }
    case 'profile': return { ...s, profile: a.profile }
    case 'draft': return { ...s, draft: { ...s.draft, ...a.draft } }
    case 'addPhotos': return { ...s, draft: { ...s.draft, photos: [...s.draft.photos, ...a.photos] } }
    case 'sendContribution': {
      const { kind, name, category, condition, description, photos, branch, dropDate, until } = a.draft
      if (!kind || !name.trim() || !category || !condition || !photos.length || !branch || !dropDate || (kind === 'lend' && !until)) return s
      const made = {
        number: nextContributionNumber(s), kind, name: name.trim(), category, condition, description, photos, branch, dropDate,
        until: kind === 'lend' ? until : undefined, owner: s.profile.name, mine: true, status: 'toReview' as const,
      }
      return { ...s, draft: emptyDraft(), contributions: [made, ...s.contributions] }
    }
    case 'handOver': {
      const l = s.loans.find((x) => x.id === a.loanId)
      if (!l || !isReady(s, l)) return s
      return {
        ...s, loans: patchLoan(s, l.id, { status: 'onLoan', pickedUpOn: s.day, signature: a.signature }),
        flash: { on: 'reservations', title: `Reservation ${l.number} handed over.`, text: `${l.borrower} has the ${itemOf(s, l.itemId)?.noun} until ${dayLabel(l.to)}.` },
      }
    }
    case 'replace': {
      const l = s.loans.find((x) => x.id === a.loanId)
      const status = REASON_STATUS[a.reason]
      const swap = l && similarItems(s, l).find((i) => i.id === a.itemId)
      if (!l || !isReady(s, l) || !swap || !status) return s
      return {
        ...s, credits: s.credits + (l.mine ? l.cost : 0), items: patchItem(s, l.itemId, { status }),
        loans: patchLoan(s, l.id, { itemId: swap.id, cost: 0, status: 'onLoan', pickedUpOn: s.day, reason: a.reason }),
        flash: {
          on: 'reservations', title: `Reservation ${l.number} updated and handed over.`,
          text: `${l.borrower} has the ${swap.name} until ${dayLabel(l.to)}, and got ${credits(l.cost)} back.`,
        },
      }
    }
    case 'cancel': {
      const l = s.loans.find((x) => x.id === a.loanId)
      const status = REASON_STATUS[a.reason]
      if (!l || !isReady(s, l) || !status) return s
      return {
        ...s, credits: s.credits + (l.mine ? l.cost + l.hold : 0), items: patchItem(s, l.itemId, { status }),
        loans: patchLoan(s, l.id, { status: 'cancelled', reason: a.reason, releasedOn: s.day }),
        flash: { on: 'reservations', title: `${itemOf(s, l.itemId)?.name} cancelled.`, text: `${l.borrower} got ${credits(l.cost + l.hold)} back.` },
      }
    }
    case 'saveDraft': return { ...s, loans: patchLoan(s, a.loanId, { draft: a.inspection }) }
    case 'completeInspection': {
      const l = s.loans.find((x) => x.id === a.loanId)
      if (l?.status !== 'pendingInspection' || !inspectionReady(a.inspection)) return s
      return { ...s, loans: patchLoan(s, l.id, { inspection: a.inspection, draft: a.inspection, inspectedOn: s.day }) }
    }
    case 'saveNext': {
      const l = s.loans.find((x) => x.id === a.loanId)
      if (!l?.inspection || !['pendingInspection', 'damaged'].includes(l.status) || (needsEmployee(l) && !a.employee)) return s
      const after = AFTER[a.next]
      const item = itemOf(s, l.itemId)!
      const { condition } = l.inspection
      const { lastInspected, lastReturned, note, times } = item
      return {
        ...s, credits: s.credits + (l.mine ? l.hold : 0),
        loans: patchLoan(s, l.id, { status: after.loan, next: a.next, employee: a.employee, notes: a.notes, releasedOn: s.day, inspectedOn: l.inspectedOn ?? s.day,
          before: { condition: item.condition, lastInspected, lastReturned, note, times } }),
        items: patchItem(s, l.itemId, {
          status: after.item, lastInspected: s.day, lastReturned: l.returnedOn ?? s.day, times: item.times + 1,
          inCatalog: item.inCatalog || a.next === 'inventory',
          ...(condition && condition !== 'Damaged' && { condition }),
          ...(l.inspection.damage && { note: l.inspection.description }),
        }),
        flash: { on: 'returns', title: `Return ${l.number} saved.`, text: `The ${item.noun} ${isAre(item.noun)} ${after.text}, and ${credits(l.hold)} were released to ${l.borrower}.`,
          undo: { loan: l, item, credits: l.mine ? l.hold : 0 } },
      }
    }
    case 'markCleaned': {
      const l = s.loans.find((x) => x.id === a.loanId)
      if (l?.status !== 'awaitingCleaning') return s
      const item = itemOf(s, l.itemId)!
      return {
        ...s, loans: patchLoan(s, l.id, { status: 'completed' }), items: patchItem(s, item.id, { status: 'ok', inCatalog: true }),
        flash: { on: 'returns', title: `${item.name} marked as cleaned.`, text: 'It’s available to borrow again.', undo: { loan: l, item, credits: 0 } },
      }
    }
    case 'markRepaired': {
      const l = s.loans.find((x) => x.id === a.loanId)
      if (l?.status !== 'inRepair') return s
      const item = itemOf(s, l.itemId)!
      return {
        ...s, loans: patchLoan(s, l.id, { status: 'completed' }), items: patchItem(s, item.id, { status: 'ok', inCatalog: true, note: `Repaired. ${item.note}` }),
        flash: { on: 'returns', title: `${item.name} marked as repaired.`, text: 'It’s available to borrow again.', undo: { loan: l, item, credits: 0 } },
      }
    }
    case 'found': {
      const item = itemOf(s, a.itemId)
      if (!item || !['missing', 'notReturned'].includes(item.status)) return s
      return {
        ...s, items: patchItem(s, item.id, { status: 'ok' }),
        flash: { on: 'reservations', title: `${item.name} is back on the shelf.`, text: 'It can be reserved and handed over again.', undo: { item, credits: 0 } },
      }
    }
    case 'undo': {
      const u = s.flash?.undo
      if (!u || s.credits < u.credits) return s
      return {
        ...s, flash: undefined, credits: s.credits - u.credits,
        loans: u.loan ? s.loans.map((l) => (l.id === u.loan!.id ? u.loan! : l)) : s.loans,
        items: u.item ? s.items.map((i) => (i.id === u.item!.id ? u.item! : i)) : s.items,
      }
    }
    case 'reschedule': {
      if (!canReschedule(s, a.number, a.from, a.to)) return s
      const ids = myUpcoming(s, a.number).map((l) => l.id)
      return { ...s, loans: s.loans.map((l) => (ids.includes(l.id) ? { ...l, from: a.from, to: a.to } : l)) }
    }
    case 'cancelMine': {
      const loans = myUpcoming(s, a.number)
      if (!loans.length) return s
      const ids = loans.map((l) => l.id)
      return {
        ...s, credits: s.credits + loans.reduce((n, l) => n + l.cost + l.hold, 0),
        loans: s.loans.map((l) => (ids.includes(l.id) ? { ...l, status: 'cancelled', reason: 'Cancelled by the borrower', releasedOn: s.day } : l)),
      }
    }
    case 'cancelReservation': {
      const l = s.loans.find((x) => x.id === a.loanId)
      if (l?.status !== 'upcoming' || !STAFF_CANCEL_REASONS.includes(a.reason)) return s
      return {
        ...s, credits: s.credits + (l.mine ? l.cost + l.hold : 0),
        loans: patchLoan(s, l.id, { status: 'cancelled', reason: a.reason, releasedOn: s.day }),
        flash: { on: 'reservations', title: `Reservation ${l.number} cancelled.`, text: `${l.borrower} got ${credits(l.cost + l.hold)} back.` },
      }
    }
    case 'approve': {
      const c = s.contributions.find((x) => x.number === a.number)
      if (c?.status !== 'toReview' || c.dropDate > s.day || a.checks < 4 || !a.cost || !a.hold) return s
      const earned = reward(c.kind)
      const item: Item = {
        id: c.number.slice(1).toLowerCase(), name: c.name, noun: c.name.toLowerCase(), category: c.category, condition: a.condition, cost: a.cost, hold: a.hold,
        branch: c.branch, photos: c.photos, description: a.description.trim() || c.name, points: ['Works and is safe to use', 'Clean', 'All parts included'].map((text) => ({ ok: true, text })),
        times: 0, lastInspected: s.day, lastReturned: '', assetId: `EQ-${c.number.slice(3)}`, shelf: 'Storage room, shelf A1', note: 'Newly added item.', status: 'ok',
        inCatalog: true, addedOrder: Math.max(...s.items.map((i) => i.addedOrder)) + 1, availableUntil: c.until,
      }
      return {
        ...s, credits: s.credits + (c.mine ? earned : 0), items: [...s.items, item],
        contributions: s.contributions.map((x) => (x === c ? { ...c, status: 'approved', condition: a.condition, cost: a.cost, hold: a.hold, description: a.description } : x)),
        flash: { on: 'newItems', title: `${c.name} approved.`, text: `It’s now in the catalog, and ${credits(earned)} were given to ${c.owner}.` },
      }
    }
    case 'reject': {
      const c = s.contributions.find((x) => x.number === a.number)
      if (c?.status !== 'toReview' || c.dropDate > s.day || !a.reason) return s
      return {
        ...s, contributions: s.contributions.map((x) => (x === c ? { ...c, status: 'notAccepted', reason: a.reason, message: a.message.trim() } : x)),
        flash: { on: 'newItems', title: `${c.name} not accepted.`, text: `${c.owner} will see your reason and can collect the item.` },
      }
    }
    case 'clearFlash': return s.flash ? { ...s, flash: undefined } : s
    case 'setDay': return advanceTo(s, a.day)
    case 'toggleBag': return { ...s, bagBookedFromJuly12: !s.bagBookedFromJuly12 }
    case 'reset': return initialState()
  }
}

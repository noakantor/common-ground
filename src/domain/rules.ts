import { addDays, daysBetween } from './dates'
import type { Branch, Category, Condition, Item, Loan, State } from './types'

export const itemOf = (s: State, id: string): Item | undefined => s.items.find((i) => i.id === id)
export const isJune = (s: State) => s.day < '2026-07-01'
/** June loans end by June 30 so they never run into the July story. */
export const lastReturnDate = (s: State) => (isJune(s) ? '2026-06-30' : addDays(s.day, 90))

const active: Loan['status'][] = ['upcoming', 'onLoan']
const waiting: Loan['status'][] = ['pendingInspection', 'awaitingCleaning', 'inRepair', 'damaged']

interface Block { from: string; to: string }
function bookings(s: State, itemId: string, exceptLoan?: string): Block[] {
  const out: Block[] = s.loans.filter((l) => l.itemId === itemId && l.id !== exceptLoan && active.includes(l.status))
  return itemId === 'sleeping-bag' && s.bagBookedFromJuly12 ? [...out, { from: '2026-07-12', to: '2026-07-18' }] : out
}
/** Being checked, repaired, missing and so on: no date is possible yet. */
const blocked = (s: State, item: Item) =>
  item.status !== 'ok' || s.loans.some((l) => l.itemId === item.id && waiting.includes(l.status))

export function isFree(s: State, itemId: string, from: string, to: string): boolean {
  const item = itemOf(s, itemId)
  if (!item || blocked(s, item)) return false
  if (item.availableUntil && to > item.availableUntil) return false
  return !bookings(s, itemId).some((b) => b.from <= to && from <= b.to)
}
/** Free for new dates, ignoring the reservation that already holds the item. */
export function isFreeFor(s: State, loan: Loan, from: string, to: string): boolean {
  const item = itemOf(s, loan.itemId)
  if (!item || blocked(s, item)) return false
  if (item.availableUntil && to > item.availableUntil) return false
  return !bookings(s, loan.itemId, loan.id).some((b) => b.from <= to && from <= b.to)
}
/** A reservation's items, while none of them has been picked up. */
export const myUpcoming = (s: State, number: string) => {
  const all = s.loans.filter((l) => l.mine && l.number === number && l.status !== 'cancelled')
  return all.length && all.every((l) => l.status === 'upcoming') ? all : []
}
export const canReschedule = (s: State, number: string, from: string, to: string) => {
  const loans = myUpcoming(s, number)
  return loans.length > 0 && from >= s.day && to > from && to <= lastReturnDate(s)
    && loans.some((l) => l.from !== from || l.to !== to) && loans.every((l) => isFreeFor(s, l, from, to))
}
/** Items are collected at their own branch. */
export const atPlanBranch = (s: State, item: Item) => !s.plan.pickup || s.plan.pickup === item.branch
/** A lent item that has gone back to its owner. */
export const lendingEnded = (s: State, item: Item) => !!item.availableUntil && item.availableUntil < s.day
/** Free for the chosen dates, or today when no dates are chosen. */
export const isFreeForPlan = (s: State, itemId: string) => isFree(s, itemId, s.plan.from ?? s.day, s.plan.to ?? s.plan.from ?? s.day)

export function nextFree(s: State, itemId: string): string | undefined {
  const start = s.plan.from ?? s.day
  const length = s.plan.from && s.plan.to ? daysBetween(s.plan.from, s.plan.to) : 0
  for (let n = 0; n < 60; n++) {
    const from = addDays(start, n)
    if (isFree(s, itemId, from, addDays(from, length))) return from
  }
  return undefined
}

export function totals(s: State) {
  const items = s.cart.map((id) => itemOf(s, id)!).filter(Boolean)
  const cost = items.reduce((n, i) => n + i.cost, 0)
  const hold = items.reduce((n, i) => n + i.hold, 0)
  const total = cost + hold
  return { cost, hold, total, left: s.credits - total, short: Math.max(0, total - s.credits) }
}
export const validDates = (s: State) =>
  !!s.plan.from && !!s.plan.to && s.plan.from >= s.day && s.plan.to > s.plan.from && s.plan.to <= lastReturnDate(s)
export const canConfirm = (s: State) =>
  s.cart.length > 0 && validDates(s) && !!s.plan.pickup && totals(s).short === 0 && s.cart.every((id) => isFree(s, id, s.plan.from!, s.plan.to!) && atPlanBranch(s, itemOf(s, id)!))

export interface Filters {
  category?: Category
  q?: string
  now?: boolean
  dates?: boolean
  within?: boolean
  under3?: boolean
  lowHold?: boolean
  conditions?: Condition[]
  branches?: Branch[]
  sort?: 'relevant' | 'recent'
}
export function searchCatalog(s: State, f: Filters): Item[] {
  const q = f.q?.trim().toLowerCase()
  const found = s.items.filter((i) =>
    i.inCatalog && i.status !== 'out' && !lendingEnded(s, i)
    && (!f.category || i.category === f.category)
    && (!q || i.name.toLowerCase().includes(q))
    && (!f.now || isFree(s, i.id, s.day, s.day))
    && (!f.dates || isFreeForPlan(s, i.id))
    && (!f.within || i.cost + i.hold <= s.credits)
    && (!f.under3 || i.cost < 3)
    && (!f.lowHold || i.hold <= 5)
    && (!f.conditions?.length || f.conditions.includes(i.condition))
    && (!f.branches?.length || f.branches.includes(i.branch)))
  return f.sort === 'recent' ? found.sort((a, b) => b.addedOrder - a.addedOrder) : found
}

export const lastDayToExtend = (loan: Loan) => addDays(loan.to, -3)
export function extension(s: State, loanId: string, newReturn: string) {
  const loan = s.loans.find((l) => l.id === loanId)
  if (!loan) return { days: 0, cost: 0, allowed: false, takenFrom: undefined }
  const days = daysBetween(loan.to, newReturn)
  const cost = Math.max(0, Math.ceil(days / 3))
  const takenFrom = bookings(s, loan.itemId, loan.id).filter((b) => b.to > loan.to).map((b) => b.from).sort()[0]
  const until = itemOf(s, loan.itemId)?.availableUntil
  const allowed = loan.mine && loan.status === 'onLoan' && s.day <= lastDayToExtend(loan) && days > 0 && cost <= s.credits
    && newReturn <= lastReturnDate(s) && (!takenFrom || newReturn < takenFrom) && (!until || newReturn <= until)
  return { days, cost, allowed, takenFrom }
}

export const similarItems = (s: State, loan: Loan) => {
  const item = itemOf(s, loan.itemId)
  return s.items.filter((i) => item?.kind && i.kind === item.kind && i.id !== item.id && isFree(s, i.id, loan.from, loan.to))
}

export const isReady = (s: State, l: Loan) => l.status === 'upcoming' && l.from <= s.day
export const pickupRows = (s: State) => s.loans.filter((l) => l.inPickups)
export const returnRows = (s: State) => s.loans.filter((l) => l.inReturns && l.returnedOn)
export const pickupCounts = (s: State) => {
  const rows = pickupRows(s)
  return {
    ready: rows.filter((l) => isReady(s, l)).length,
    pickedUpToday: rows.filter((l) => l.pickedUpOn === s.day).length,
    upcoming: rows.filter((l) => l.status === 'upcoming' && l.from > s.day).length,
    missing: s.items.filter((i) => i.status === 'missing').length,
  }
}
export const returnCounts = (s: State) => {
  const count = (status: Loan['status']) => returnRows(s).filter((l) => l.status === status).length
  // The Requests & Issues page is not designed, so its count stays as drawn.
  return { pending: count('pendingInspection'), damaged: count('damaged'), cleaning: count('awaitingCleaning'), open: 4 }
}

const nextNumber = (used: number[], first: number) => { let n = first; while (used.includes(n)) n++; return n }
export function nextReservationNumber(s: State) {
  const used = s.loans.map((l) => Number(l.number.slice(1)))
  // 10531 is the July sleeping bag loan.
  return nextNumber([...used, 10531], used.includes(10486) ? 10496 : 10486)
}
export const nextContributionNumber = (s: State) => `#C-${nextNumber(s.contributions.map((c) => Number(c.number.slice(3))), 2031)}`
export const reward = (kind: 'donate' | 'lend' | undefined) => (kind === 'lend' ? 5 : 15)

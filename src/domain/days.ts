import { nextContributionNumber } from './rules'
import { wateringCan } from './seed'
import type { Loan, State } from './types'

export const DEMO_DAYS = [
  { day: '2026-06-10', label: 'June 10', hint: 'Search, reserve and contribute' },
  { day: '2026-06-12', label: 'June 12', hint: 'Hand over pickups, review new items' },
  { day: '2026-06-15', label: 'June 15', hint: 'Inspect returned equipment' },
  { day: '2026-07-06', label: 'July 6', hint: 'Extend the sleeping bag loan' },
]

export const newLoan = (s: State, itemId: string, number: number, id: string, from: string, to: string): Loan => {
  const item = s.items.find((i) => i.id === itemId)!
  return {
    id, number: `#${number}`, itemId, borrower: s.profile.name, mine: true, from, to, pickup: 'Central Library', dropoff: 'Central Library',
    cost: item.cost, hold: item.hold, status: 'upcoming', inPickups: true, inReturns: true,
  }
}

/** Gives Matan the sample tent reservation and contribution if those steps were skipped. */
function fillJune12(s: State): State {
  let next = s
  if (!s.loans.some((l) => l.mine)) {
    const tent = newLoan(s, 'tent', 10486, '10486', '2026-06-12', '2026-06-15')
    next = { ...next, loans: [tent, ...next.loans], credits: next.credits - tent.cost - tent.hold, cart: next.cart.filter((id) => id !== 'tent') }
  }
  if (!s.contributions.some((c) => c.mine)) {
    next = { ...next, contributions: [wateringCan(nextContributionNumber(s)), ...next.contributions] }
  }
  return next
}

const moveLoan = (day: string) => (l: Loan): Loan => {
  let next = l
  if (next.status === 'upcoming' && (next.from < day || (next.autoPickup && next.from <= day))) next = { ...next, status: 'onLoan', pickedUpOn: next.from }
  if (next.status === 'onLoan' && next.to <= day) next = { ...next, status: next.arrivesAs ?? (next.inReturns ? 'pendingInspection' : 'completed'), returnedOn: next.to }
  return next
}

/** Sample returns from before the demo that nobody handled are sorted out by June 12. */
const SETTLED: Partial<Record<Loan['status'], Partial<Loan>>> = {
  pendingInspection: { status: 'completed', next: 'inventory' },
  awaitingCleaning: { status: 'completed' },
  damaged: { status: 'inRepair', next: 'repair', employee: 'Yossi Mor' },
}
function settle(s: State, day: string): State {
  const done = s.loans.filter((l) => l.settles && SETTLED[l.status])
  if (!done.length) return s
  const repair = done.filter((l) => l.status === 'damaged').map((l) => l.itemId)
  return {
    ...s,
    loans: s.loans.map((l) => (done.includes(l) ? { ...l, ...SETTLED[l.status], inspectedOn: l.inspectedOn ?? day, releasedOn: l.releasedOn ?? day } : l)),
    items: s.items.map((i) => (repair.includes(i.id) ? { ...i, status: 'repair' as const } : i)),
  }
}

function startJuly(s: State): State {
  let credits = s.credits
  const loans = s.loans.map((l) => {
    if (l.status !== 'pendingInspection') return l
    if (l.mine) credits += l.hold
    return { ...l, status: 'completed' as const, releasedOn: l.returnedOn }
  })
  const items = s.items.map((i) => (i.id === 'sleeping-bag' ? { ...i, status: 'ok' as const } : i))
  const ready = { ...s, items }
  const bag: Loan = { ...newLoan(ready, 'sleeping-bag', 10531, '10531', '2026-07-03', '2026-07-10'), status: 'onLoan', pickedUpOn: '2026-07-03', inPickups: false }
  return { ...ready, credits: Math.max(0, credits - bag.cost - bag.hold), loans: [bag, ...loans], cart: s.cart.filter((id) => id !== 'sleeping-bag') }
}

export function advanceTo(s: State, day: string): State {
  if (day <= s.day) return s
  let next = s
  for (const { day: d } of DEMO_DAYS) {
    if (d <= s.day || d > day) continue
    if (d === '2026-06-12') next = settle(fillJune12(next), d)
    next = { ...next, day: d, flash: undefined, loans: next.loans.map(moveLoan(d)) }
    if (d === '2026-07-06') next = startJuly(next)
    if (next.plan.from && next.plan.from < d) next = { ...next, plan: { ...next.plan, from: undefined, to: undefined } }
  }
  return next
}

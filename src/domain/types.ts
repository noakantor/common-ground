export const CATEGORIES = [
  'Home & DIY', 'Garden & Outdoor', 'Camping & Travel', 'Hosting & Events',
  'Sports & Fitness', 'Kids & Family', 'Kitchen & Baking', 'Arts & Crafts',
] as const
export type Category = (typeof CATEGORIES)[number]
export const BRANCHES = ['Central Library', 'North Branch', 'South Branch'] as const
export type Branch = (typeof BRANCHES)[number]
export const CONDITIONS = ['Like New', 'Good', 'Fair'] as const
export type Condition = (typeof CONDITIONS)[number]
export const EMPLOYEES = ['Gali Cohen', 'Tomer Azulay', 'Rina Peretz', 'Yossi Mor']

export type ItemStatus = 'ok' | 'missing' | 'notReturned' | 'repair' | 'cleaning' | 'out'
export interface Item {
  id: string
  name: string
  /** How sentences refer to it: "the tent". */
  noun: string
  /** Items of the same kind can replace each other. */
  kind?: string
  category: Category
  condition: Condition
  cost: number
  hold: number
  branch: Branch
  photos: string[]
  description: string
  points: { ok: boolean; text: string }[]
  times: number
  lastInspected: string
  lastReturned: string
  assetId: string
  shelf: string
  note: string
  status: ItemStatus
  inCatalog: boolean
  addedOrder: number
  /** Lent items go back to their owner after this date. */
  availableUntil?: string
}

export type LoanStatus =
  | 'upcoming' | 'onLoan' | 'pendingInspection' | 'awaitingCleaning'
  | 'inRepair' | 'damaged' | 'completed' | 'cancelled'
export type NextStep = 'repair' | 'cleaning' | 'inventory' | 'out'
export interface Inspection {
  condition?: Condition | 'Damaged'
  checks: string[]
  cleanliness?: 'Clean' | 'Light cleaning' | 'Deep cleaning'
  damage: boolean
  damageType: string
  description: string
  photos: { name: string; url: string }[]
}
export interface Loan {
  id: string
  number: string
  itemId: string
  borrower: string
  mine: boolean
  from: string
  to: string
  pickup: Branch
  dropoff: Branch
  cost: number
  hold: number
  status: LoanStatus
  /** Sample records list in only one of the staff tables. */
  inPickups: boolean
  inReturns: boolean
  /** Sample behavior: already handed over / already sorted when their date arrives. */
  autoPickup?: boolean
  arrivesAs?: LoanStatus
  /** Sample return from before June 10: sorted out by June 12 if nobody handles it. */
  settles?: boolean
  pickedUpOn?: string
  returnedOn?: string
  releasedOn?: string
  reason?: string
  /** Credits paid for the latest extension. */
  extendedFor?: number
  draft?: Inspection
  inspection?: Inspection
  inspectedOn?: string
  next?: NextStep
  employee?: string
  notes?: string
  /** The item as it was before this return was handled. */
  before?: Pick<Item, 'condition' | 'lastInspected' | 'lastReturned' | 'note' | 'times'>
  signature?: string
}

export type ContributionStatus = 'toReview' | 'approved' | 'notAccepted'
export interface ContributionDraft {
  kind?: 'donate' | 'lend'
  name: string
  category?: Category
  condition?: Condition
  description: string
  photos: string[]
  branch?: Branch
  dropDate?: string
  until?: string
}
export interface Contribution {
  number: string
  kind: 'donate' | 'lend'
  name: string
  category: Category
  condition: Condition
  description: string
  photos: string[]
  branch: Branch
  dropDate: string
  until?: string
  owner: string
  mine: boolean
  status: ContributionStatus
  reason?: string
  message?: string
  cost?: number
  hold?: number
}

export interface Plan {
  category?: Category
  from?: string
  to?: string
  pickup?: Branch
  dropoff?: Branch
}
/** What a staff action changed, so Undo can put it back. `credits` is what the action added to Matan's balance. */
export interface Undo { loan?: Loan; item?: Item; credits: number }
export interface Flash { on: 'reservations' | 'returns' | 'newItems'; title: string; text: string; undo?: Undo }
export interface State {
  version: number
  day: string
  credits: number
  plan: Plan
  cart: string[]
  items: Item[]
  loans: Loan[]
  contributions: Contribution[]
  draft: ContributionDraft
  profile: { name: string; email: string; phone: string }
  bagBookedFromJuly12: boolean
  notify: string[]
  flash?: Flash
}

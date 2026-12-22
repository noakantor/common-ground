import type { Branch, Category, Condition, Contribution, Inspection, Item, Loan, LoanStatus, State } from './types'

export const VERSION = 3
export const START_DAY = '2026-06-10'
const photo = (name: string) => `${import.meta.env.BASE_URL}photos/${name}.jpg`
const ok = (text: string) => ({ ok: true, text })
const info = (text: string) => ({ ok: false, text })

type CampingRow = Pick<Item, 'id' | 'name' | 'noun' | 'kind' | 'condition' | 'cost' | 'hold' | 'description' | 'points' | 'times' | 'lastInspected' | 'lastReturned' | 'assetId' | 'shelf' | 'note'> & { photos: string[]; hidden?: boolean }
const camping: CampingRow[] = [
  {
    id: 'tent', name: '2-Person Camping Tent', noun: 'tent', kind: 'tent', condition: 'Good', cost: 2, hold: 10, photos: ['tent', 'cat-camping'],
    description: 'Lightweight two-person tent, suitable for weekend trips and moderate weather.',
    points: [ok('Fully functional and waterproof'), info('Small cosmetic marks on outer fabric'), ok('All tent poles and accessories included')],
    times: 8, lastInspected: '2026-06-04', lastReturned: '2026-06-03', assetId: 'EQ-2048', shelf: 'B4', note: 'Minor cosmetic fabric marks.',
  },
  {
    id: 'sleeping-bag', name: 'Sleeping Bag – 5°C', noun: 'sleeping bag', kind: 'sleeping-bag', condition: 'Like New', cost: 1, hold: 5, photos: ['sleeping-bag'],
    description: 'Warm mummy sleeping bag, comfortable down to 5°C. Packs small.',
    points: [ok('Clean and freshly aired'), ok('Zipper runs smoothly'), ok('Storage bag included')],
    times: 3, lastInspected: '2026-06-02', lastReturned: '2026-06-01', assetId: 'EQ-2112', shelf: 'B2', note: 'No marks found.',
  },
  {
    id: 'stove', name: 'Portable Camping Stove', noun: 'stove', kind: 'stove', condition: 'Good', cost: 1, hold: 5, photos: ['stove'],
    description: 'Single-burner gas stove with a carry case. Gas is not included.',
    points: [ok('Lights on the first try'), info('Light scratches around the burner'), ok('Carry case included')],
    times: 11, lastInspected: '2026-06-05', lastReturned: '2026-06-04', assetId: 'EQ-1987', shelf: 'B6', note: 'Light scratches around the burner.',
  },
  {
    id: 'cooler', name: 'Large Camping Cooler', noun: 'cooler', kind: 'cooler', condition: 'Fair', cost: 2, hold: 8, photos: ['cooler'],
    description: 'Hard cooler with two latches, big enough for a weekend of food for four.',
    points: [ok('Keeps cold and closes properly'), info('Scratches on the lid and sides'), ok('Both latches and handles included')],
    times: 14, lastInspected: '2026-06-08', lastReturned: '2026-06-07', assetId: 'EQ-1973', shelf: 'C1', note: 'Scratches on the lid and sides.',
  },
  {
    id: 'chairs', name: 'Folding Camp Chairs', noun: 'chairs', kind: 'chairs', condition: 'Good', cost: 1, hold: 4, photos: ['chairs'],
    description: 'Set of two folding chairs with armrests and carry bags.',
    points: [ok('Frames are steady and lock open'), info('Slight fading on the fabric'), ok('Both carry bags included')],
    times: 9, lastInspected: '2026-06-03', lastReturned: '2026-06-02', assetId: 'EQ-2020', shelf: 'B8', note: 'Slight fading on the fabric.',
  },
  {
    id: 'lantern', name: 'Camping Lantern', noun: 'lantern', kind: 'lantern', condition: 'Like New', cost: 1, hold: 3, photos: ['lantern'],
    description: 'Bright LED lantern with a dimmer and a handle for hanging.',
    points: [ok('All light settings work'), ok('Holds a full charge'), ok('Charging cable included')],
    times: 2, lastInspected: '2026-06-06', lastReturned: '2026-06-05', assetId: 'EQ-2130', shelf: 'B1', note: 'No marks found.',
  },
  {
    id: 'wheeled-cooler', name: 'Wheeled Cooler', noun: 'cooler', kind: 'cooler', condition: 'Good', cost: 2, hold: 8, photos: ['wheeled-cooler'], hidden: true,
    description: 'Hard cooler with wheels and a pull handle.',
    points: [ok('Keeps cold and closes properly'), ok('Wheels and handle work')],
    times: 6, lastInspected: '2026-06-08', lastReturned: '2026-06-07', assetId: 'EQ-1981', shelf: 'C2', note: 'No marks found.',
  },
  {
    id: 'soft-cooler', name: 'Soft Cooler Bag', noun: 'cooler bag', kind: 'cooler', condition: 'Good', cost: 2, hold: 8, photos: ['soft-cooler'], hidden: true,
    description: 'Soft insulated bag with a shoulder strap.',
    points: [ok('Zipper and strap work'), ok('Clean inside')],
    times: 4, lastInspected: '2026-06-08', lastReturned: '2026-06-06', assetId: 'EQ-1990', shelf: 'C3', note: 'No marks found.',
  },
]
const campingItems: Item[] = camping.map(({ hidden, photos, shelf, ...row }, i) => ({
  ...row, category: 'Camping & Travel', branch: 'Central Library', photos: photos.map(photo),
  shelf: `Storage room, shelf ${shelf}`, status: 'ok', inCatalog: !hidden, addedOrder: i + 1,
}))

/** One item for each of the other categories, shown in the category photo, spread over the three branches. */
type ShelfRow = Omit<CampingRow, 'kind' | 'hidden'> & { category: Category; branch: Branch }
const shelfItems: Item[] = ([
  {
    id: 'drill-set', name: 'Cordless Drill & Tool Set', noun: 'tool set', category: 'Home & DIY', branch: 'Central Library', condition: 'Good', cost: 2, hold: 8, photos: ['cat-home'],
    description: 'Cordless drill with two batteries, a hammer and a tape measure. Enough for shelves, curtains and small repairs.',
    points: [ok('Both batteries hold a charge'), info('Scuffs on the drill handle'), ok('Drill bits and charger included')],
    times: 12, lastInspected: '2026-06-06', lastReturned: '2026-06-05', assetId: 'EQ-1760', shelf: 'D2', note: 'Scuffs on the drill handle.',
  },
  {
    id: 'tableware', name: 'Tableware Set for 12', noun: 'tableware set', category: 'Hosting & Events', branch: 'North Branch', condition: 'Like New', cost: 1, hold: 5, photos: ['cat-hosting'],
    description: 'Twelve dinner plates and twelve glasses in a padded crate, with linen napkins.',
    points: [ok('No chips or cracks'), ok('Washed and packed'), ok('Padded crate included')],
    times: 5, lastInspected: '2026-06-07', lastReturned: '2026-06-06', assetId: 'EQ-1530', shelf: 'E3', note: 'No marks found.',
  },
  {
    id: 'workout-set', name: 'Home Workout Set', noun: 'workout set', category: 'Sports & Fitness', branch: 'South Branch', condition: 'Good', cost: 1, hold: 4, photos: ['cat-sports'],
    description: 'Exercise mat, a pair of 4 kg dumbbells and a water bottle.',
    points: [ok('Mat lies flat and doesn’t slip'), info('Light marks on the mat'), ok('Both dumbbells included')],
    times: 7, lastInspected: '2026-06-05', lastReturned: '2026-06-04', assetId: 'EQ-2095', shelf: 'F1', note: 'Light marks on the mat.',
  },
  {
    id: 'toy-wagon', name: 'Wooden Wagon & Blocks', noun: 'wagon', category: 'Kids & Family', branch: 'North Branch', condition: 'Good', cost: 1, hold: 4, photos: ['cat-kids'],
    description: 'Wooden pull wagon with a set of building blocks and a picnic blanket.',
    points: [ok('Wheels turn smoothly'), info('Small dents on the wagon edge'), ok('All 24 blocks included')],
    times: 10, lastInspected: '2026-06-04', lastReturned: '2026-06-03', assetId: 'EQ-2210', shelf: 'E5', note: 'Small dents on the wagon edge.',
  },
  {
    id: 'baking-set', name: 'Stand Mixer & Baking Set', noun: 'baking set', category: 'Kitchen & Baking', branch: 'Central Library', condition: 'Like New', cost: 2, hold: 10, photos: ['cat-kitchen'],
    description: 'Stand mixer with a steel bowl, two mixing bowls, a rolling pin and wooden spoons.',
    points: [ok('All mixer speeds work'), ok('Bowls and attachments clean'), ok('Whisk, hook and beater included')],
    times: 4, lastInspected: '2026-06-08', lastReturned: '2026-06-07', assetId: 'EQ-1460', shelf: 'D7', note: 'No marks found.',
  },
  {
    id: 'easel-set', name: 'Painting Easel Set', noun: 'easel set', category: 'Arts & Crafts', branch: 'South Branch', condition: 'Fair', cost: 1, hold: 4, photos: ['cat-arts'],
    description: 'Table easel with a palette and brushes. Paints are not included.',
    points: [ok('Easel stands steady'), info('Paint stains on the palette and legs'), ok('Eight brushes included')],
    times: 15, lastInspected: '2026-06-06', lastReturned: '2026-06-05', assetId: 'EQ-1855', shelf: 'F4', note: 'Paint stains on the palette and legs.',
  },
] as ShelfRow[]).map(({ photos, shelf, ...row }, i) => ({
  ...row, photos: photos.map(photo), shelf: `Storage room, shelf ${shelf}`, status: 'ok', inCatalog: true, addedOrder: camping.length + i + 1,
}))

/** Items that only appear in the staff tables. The Figma has no photos for them. */
const other = (id: string, name: string, noun: string, category: Category, branch: Branch, asset: number, condition: Condition = 'Good'): Item => ({
  id, name, noun, category, branch, condition, cost: 2, hold: 8, photos: [], description: `${name} from the ${branch} collection.`,
  points: [ok('Works properly'), info('Normal signs of use'), ok('All parts included')], times: 5,
  lastInspected: '2026-06-05', lastReturned: '2026-06-04', assetId: `EQ-${asset}`, shelf: `Storage room, shelf D${asset % 9 + 1}`,
  note: 'Normal signs of use.', status: 'ok', inCatalog: false, addedOrder: 0,
})
const otherItems: Item[] = [
  other('sewing-machine', 'Sewing Machine', 'sewing machine', 'Arts & Crafts', 'North Branch', 1840),
  other('drill', 'Cordless Drill', 'drill', 'Home & DIY', 'Central Library', 1711),
  other('table', 'Folding Table', 'table', 'Hosting & Events', 'Central Library', 1522),
  other('projector', 'Projector', 'projector', 'Hosting & Events', 'Central Library', 1903),
  other('sander', 'Electric Sander', 'sander', 'Home & DIY', 'Central Library', 1718),
  other('tile-cutter', 'Tile Cutter', 'tile cutter', 'Home & DIY', 'South Branch', 1725),
  // The only garden item a borrower can find; the Figma has no photo of it.
  { ...other('wheelbarrow', 'Garden Wheelbarrow', 'wheelbarrow', 'Garden & Outdoor', 'South Branch', 1604), inCatalog: true, addedOrder: 15 },
  other('pressure-washer', 'Pressure Washer', 'pressure washer', 'Garden & Outdoor', 'North Branch', 1633),
  other('backpack', 'Hiking Backpack', 'backpack', 'Sports & Fitness', 'South Branch', 2071),
  other('ladder', 'Extension Ladder', 'ladder', 'Home & DIY', 'Central Library', 1702, 'Fair'),
  other('sewing-machine-2', 'Sewing Machine', 'sewing machine', 'Arts & Crafts', 'North Branch', 1841),
  other('mixer', 'Stand Mixer', 'mixer', 'Kitchen & Baking', 'Central Library', 1455),
  other('yoga-mats', 'Yoga Mat Set', 'yoga mats', 'Sports & Fitness', 'South Branch', 2090, 'Fair'),
  other('trays', 'Serving Trays', 'trays', 'Kitchen & Baking', 'North Branch', 1467),
  // Returned before June 10, so the Returns page has work on the first demo day.
  other('carpet-cleaner', 'Carpet Cleaner', 'carpet cleaner', 'Home & DIY', 'Central Library', 1731),
  other('glue-gun', 'Glue Gun Set', 'glue gun set', 'Arts & Crafts', 'North Branch', 1862),
  other('speaker', 'Party Speaker', 'speaker', 'Hosting & Events', 'North Branch', 1540),
  other('bike-trailer', 'Kids Bike Trailer', 'bike trailer', 'Kids & Family', 'South Branch', 2230),
  { ...other('hedge-trimmer', 'Hedge Trimmer', 'hedge trimmer', 'Garden & Outdoor', 'Central Library', 1612), status: 'repair', note: 'The motor stops after a few seconds.' },
  other('bread-maker', 'Bread Maker', 'bread maker', 'Kitchen & Baking', 'South Branch', 1472),
]

const damage = (damageType: string, description: string): Inspection => ({
  condition: 'Damaged', checks: ['All accessories included'], cleanliness: 'Clean', damage: true, damageType, description, photos: [],
})

const loan = (number: number, itemId: string, borrower: string, from: string, to: string, branch: Branch, extra: Partial<Loan>): Loan => {
  const item = [...campingItems, ...otherItems].find((i) => i.id === itemId)!
  return {
    id: String(number), number: `#${number}`, itemId, borrower, mine: false, from, to, pickup: branch, dropoff: branch,
    cost: item.cost, hold: item.hold, status: 'upcoming', inPickups: false, inReturns: false, ...extra,
  }
}
const checked = (cleanliness: Inspection['cleanliness']): Inspection => ({
  condition: 'Good', checks: ['Body and structure intact', 'All parts working', 'All accessories included', 'No tears, cracks or dents'], cleanliness, damage: false, damageType: '', description: '', photos: [],
})
/** Already back when the demo starts on June 10. */
const early = (status: LoanStatus, returned: string, extra: Partial<Loan> = {}): Partial<Loan> => ({
  inReturns: true, settles: true, status, returnedOn: returned, ...extra,
})
const pickup = { inPickups: true }
const both = { inPickups: true, inReturns: true, autoPickup: true }
const back = (arrivesAs: LoanStatus, extra: Partial<Loan> = {}): Partial<Loan> => ({ inReturns: true, status: 'onLoan', arrivesAs, ...extra })
const june = (n: number) => `2026-06-${String(n).padStart(2, '0')}`
const C: Branch = 'Central Library', N: Branch = 'North Branch', S: Branch = 'South Branch'

const loans: Loan[] = [
  loan(10491, 'cooler', 'Dana Peretz', june(12), june(17), C, pickup),
  loan(10488, 'sewing-machine', 'Ruth Avrahami', june(12), june(19), N, pickup),
  loan(10482, 'drill', 'Daniel Cohen', june(12), june(15), C, { ...both, arrivesAs: 'pendingInspection' }),
  loan(10476, 'table', 'Noa Shahar', june(12), june(14), C, { ...both, arrivesAs: 'awaitingCleaning' }),
  loan(10471, 'wheelbarrow', 'Amir Tal', june(9), june(14), S, back('completed')),
  loan(10468, 'projector', 'Yael Bar', june(11), june(13), C, { ...both, arrivesAs: 'pendingInspection' }),
  loan(10494, 'sander', 'Lior Ben David', june(13), june(18), C, pickup),
  loan(10495, 'tile-cutter', 'Maya Friedman', june(14), june(20), S, pickup),
  loan(10465, 'pressure-washer', 'Omer Katz', june(10), june(13), N, back('awaitingCleaning')),
  loan(10462, 'backpack', 'Tamar Rosen', june(8), june(12), S, back('completed')),
  loan(10458, 'ladder', 'Eli Mizrahi', june(8), june(12), C, back('damaged', { inspection: damage('Broken part', 'One of the locking hooks is bent.') })),
  loan(10455, 'sewing-machine-2', 'Dana Mizrahi', june(7), june(12), N, back('pendingInspection')),
  loan(10451, 'mixer', 'Ron Shalev', june(7), june(11), C, back('pendingInspection')),
  loan(10447, 'yoga-mats', 'Lior Ben Ami', june(6), june(11), S, back('damaged', { inspection: damage('Tear, crack or dent', 'One mat is torn along the edge.') })),
  loan(10443, 'trays', 'Michal Katz', june(6), june(11), N, back('awaitingCleaning')),
  loan(10437, 'carpet-cleaner', 'Shira Levy', june(5), june(9), C, early('pendingInspection', june(9))),
  loan(10435, 'glue-gun', 'Tal Nissim', june(6), june(9), N, early('pendingInspection', june(9))),
  loan(10434, 'speaker', 'Avi Golan', june(5), june(8), N, early('awaitingCleaning', june(8), { inspection: checked('Light cleaning'), inspectedOn: june(8), next: 'cleaning', releasedOn: june(8) })),
  loan(10431, 'bike-trailer', 'Yonatan Peri', june(4), june(8), S, early('damaged', june(8), { inspection: damage('Missing part', 'The hitch pin is missing.') })),
  loan(10428, 'hedge-trimmer', 'Moran Dahan', june(3), june(7), C, early('inRepair', june(7), {
    inspection: damage('Doesn’t work', 'The motor stops after a few seconds.'), inspectedOn: june(7), next: 'repair', employee: 'Yossi Mor', releasedOn: june(7) })),
  loan(10425, 'bread-maker', 'Hila Barak', june(3), june(6), S, early('completed', june(6), { inspection: checked('Clean'), inspectedOn: june(6), next: 'inventory', releasedOn: june(6) })),
]

const contribution = (n: number, name: string, category: Category, owner: string, branch: Branch, day: number, extra: Partial<Contribution> = {}): Contribution => ({
  number: `#C-${n}`, kind: 'donate', name, category, condition: 'Good', description: `${name}, in good working order.`, photos: [],
  branch, dropDate: june(day), owner, mine: false, status: 'toReview', ...extra,
})
export const wateringCan = (number: string): Contribution => contribution(0, 'Metal Watering Can', 'Garden & Outdoor', 'Matan Levi', C, 12, {
  number, mine: true, condition: 'Fair', description: 'Classic metal can with a long spout. Some paint wear, no leaks.', photos: [photo('cat-garden')],
})

export const initialState = (): State => ({
  version: VERSION,
  day: START_DAY,
  credits: 20,
  plan: {},
  cart: [],
  items: structuredClone([...campingItems, ...shelfItems, ...otherItems]),
  loans: structuredClone(loans),
  contributions: [
    contribution(2030, 'Board Game Set', 'Kids & Family', 'Noa Shahar', N, 12, { kind: 'lend', until: '2026-12-31', photos: [photo('board-game')],
      description: 'Family board game with the board, six pawns and two dice. All pieces are there.' }),
    contribution(2028, 'Electric Kettle', 'Kitchen & Baking', 'Amir Tal', S, 10, { photos: [photo('kettle')], description: 'Steel kettle, 1.7 litres. Boils fast, a few water marks on the side.' }),
    contribution(2025, 'Camping Hammock', 'Camping & Travel', 'Yael Bar', C, 10, { status: 'approved', cost: 1, hold: 5, photos: [photo('hammock')],
      description: 'Two-person hammock with tree straps and a stuff sack.' }),
    contribution(2022, 'Bread Toaster', 'Kitchen & Baking', 'Eli Mizrahi', N, 9, { status: 'notAccepted', reason: 'Broken or unsafe', photos: [photo('toaster')],
      description: 'Old two-slice toaster. Still heats up.' }),
  ],
  draft: { name: '', description: '', photos: [] },
  profile: { name: 'Matan Levi', email: 'matan.levi@example.com', phone: '050-123-4567' },
  bagBookedFromJuly12: false,
  notify: [],
})

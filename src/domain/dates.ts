const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAY = 86_400_000
const ms = (d: string) => Date.parse(`${d}T00:00:00Z`)
const parts = (d: string) => { const [y, m, day] = d.split('-').map(Number); return { y, m, day } }

export const addDays = (d: string, n: number) => new Date(ms(d) + n * DAY).toISOString().slice(0, 10)
export const daysBetween = (a: string, b: string) => Math.round((ms(b) - ms(a)) / DAY)
export const weekday = (d: string) => new Date(ms(d)).getUTCDay()
export const monthOf = (d: string) => d.slice(0, 7)
export const addMonths = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7)
}
export const daysInMonth = (month: string) => daysBetween(`${month}-01`, `${addMonths(month, 1)}-01`)
export const monthLabel = (month: string) => `${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`

/** June 12 */
export const day = (d: string) => `${MONTHS[parts(d).m - 1]} ${parts(d).day}`
/** June 12, 2026 */
export const long = (d: string) => `${day(d)}, ${parts(d).y}`
/** Jun 12, 2026 */
export const short = (d: string) => `${shortDay(d)}, ${parts(d).y}`
/** Jun 12 */
export const shortDay = (d: string) => `${MONTHS[parts(d).m - 1].slice(0, 3)} ${parts(d).day}`
/** June 12–15 */
export const range = (a: string, b: string) => (monthOf(a) === monthOf(b) ? `${day(a)}–${parts(b).day}` : `${day(a)}–${day(b)}`)
/** June 12 – June 15, 2026 */
export const period = (a: string, b: string) => `${day(a)} – ${long(b)}`
/** June 12 – 17, 2026 */
export const compactPeriod = (a: string, b: string) => (monthOf(a) === monthOf(b) ? `${day(a)} – ${parts(b).day}, ${parts(b).y}` : period(a, b))

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
export const credits = (n: number) => plural(n, 'credit')

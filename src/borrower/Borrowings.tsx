import { useEffect, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { credits, day, range } from '../domain/dates'
import { itemOf, lastDayToExtend, reward, validDates } from '../domain/rules'
import type { Loan } from '../domain/types'
import { useStore } from '../store'
import { ButtonLink, CONTRIBUTION_STATUS, Tag, type Tone } from '../ui/controls'
import { ContactBox, EmptyState, Photo } from '../ui/feedback'
import { Intro } from './Layout'

const Section = ({ title, text, past, children }: { title: string; text: string; past?: boolean; children: ReactNode }) =>
  <section className={`card pad-l${past ? ' past' : ''}`}><h2 className="t-section">{title}</h2><p className="muted section-text">{text}</p><ul className="item-rows wide-rows">{children}</ul></section>
const Row = ({ item, tag, lines, children, note }: { item: { name: string; photos: string[] }; tag: [Tone, string]; lines: string[]; children?: ReactNode; note?: string }) => (
  <li className="item-row"><Photo item={item} /><div className="grow"><div className="row name-row"><h3 className="t-value">{item.name}</h3><Tag tone={tag[0]}>{tag[1]}</Tag></div></div>
    <p className="muted row-lines">{lines.filter(Boolean).map((l) => <span key={l} className={/^#\d/.test(l) ? 'num' : l.startsWith('Last day') ? 'after' : undefined}>{l}</span>)}</p>{children}{note && <p className="t-small muted row-note">{note}</p>}</li>
)

export function Borrowings() {
  // Coming back from the extension window: return to the link that opened it.
  const focus = (useLocation().state as { focus?: string } | null)?.focus
  useEffect(() => { if (focus) document.querySelector<HTMLElement>(`a[href="/extend/${focus}"]`)?.focus() }, [focus])
  const { state } = useStore()
  const { plan, cart, contributions } = state
  const mine = state.loans.filter((l) => l.mine)
  const now = mine.filter((l) => l.status === 'onLoan')
  const upcoming = mine.filter((l) => l.status === 'upcoming')
  const past = mine.filter((l) => !['onLoan', 'upcoming'].includes(l.status))
  const shared = contributions.filter((c) => c.mine)
  const item = (l: Loan) => itemOf(state, l.itemId)!
  const details = (l: Loan) => <ButtonLink look="secondary" to={`/confirmed/${l.number.slice(1)}`} aria-label={`View details of ${item(l).name}`}>View details</ButtonLink>
  const empty = !cart.length && !mine.length && !shared.length
  const text = now.length || past.length ? 'See what you have now and what you’ve returned.' : shared.length ? 'See what you’ve reserved, confirmed and shared.' : 'See what you’ve reserved and what you still need to confirm.'
  const pastLine = (l: Loan) => l.status === 'cancelled' ? `Cancelled ${day(l.releasedOn!)} · ${credits(l.cost + l.hold)} returned to you`
    : l.releasedOn ? `Returned ${day(l.returnedOn ?? l.to)} · ${l.hold} held credits released` : `Returned ${day(l.returnedOn ?? l.to)} · ${l.hold} credits held until inspection`
  const pastTag = (l: Loan): [Tone, string] => l.status === 'cancelled' ? ['damaged', 'Cancelled'] : l.releasedOn ? ['repair', 'Returned'] : ['pending', 'Being inspected']
  return (
    <>
      <Intro label="Your equipment" title="My Borrowings" text={text} />
      <div className="col sections">
        {empty && <EmptyState icon="bag" title="You haven’t borrowed anything yet" text="Your reservations will appear here."><ButtonLink look="secondary" to="/">Explore equipment</ButtonLink></EmptyState>}
        {cart.length > 0 && (
          <Section title="Not confirmed yet" text="These items aren’t held for you until you confirm.">
            {cart.map((id) => itemOf(state, id)!).map((i, n) => (
              <Row key={i.id} item={i} tag={['pending', 'Not confirmed']} lines={[validDates(state) ? range(plan.from!, plan.to!) : 'Choose new dates', plan.pickup ?? '', `${credits(i.cost)}, ${i.hold} held until return`]}>
                {n === 0 && <ButtonLink to="/reservation">Review reservation</ButtonLink>}</Row>
            ))}
          </Section>
        )}
        {now.length > 0 && (
          <Section title="With you now" text={now.length === 1 ? 'Return this by the date shown.' : 'Return these by the dates shown.'}>
            {now.map((l) => {
              const last = lastDayToExtend(l), open = state.day <= last
              return <Row key={l.id} item={item(l)} tag={['available', 'On loan']} lines={[l.number, `Return by ${day(l.to)} at ${l.dropoff}`, open ? `Last day to extend: ${day(last)}` : 'Can’t be extended any more']}>
                {open ? <ButtonLink to={`/extend/${l.id}`} aria-label={`Extend loan of ${item(l).name}`}>Extend loan</ButtonLink> : details(l)}</Row>
            })}
          </Section>
        )}
        {upcoming.length > 0 && (
          <Section title="Upcoming" text="Pick these up on the date shown.">
            {upcoming.map((l) => <Row key={l.id} item={item(l)} tag={['available', 'Confirmed']} lines={[l.number, `Pick up ${day(l.from)} at ${l.pickup}`, `Return by ${day(l.to)}`]}>{details(l)}</Row>)}
          </Section>
        )}
        {shared.length > 0 && (
          <Section title="Your contributions" text="Things you’ve donated or lent.">
            {shared.map((c) => (
              <Row key={c.number} item={c} tag={CONTRIBUTION_STATUS[c.status]} note={c.status === 'notAccepted' ? `Why: ${c.reason}.${c.message ? ` “${c.message}”` : ''} You can collect it from ${c.branch}.` : undefined}
                lines={[c.number, c.kind === 'lend' ? `Lending until ${day(c.until!)}` : 'Donation', c.status === 'toReview' ? `Drop off ${day(c.dropDate)} at ${c.branch}` : '', c.status === 'approved' ? `Earned ${credits(reward(c.kind))}` : c.status === 'toReview' ? `Earn ${credits(reward(c.kind))}` : 'No credits given']}>
                <ButtonLink look="secondary" to={`/contribute/sent/${c.number.slice(1)}`} aria-label={`View details of ${c.name}`}>View details</ButtonLink></Row>
            ))}
          </Section>
        )}
        {past.length > 0 && (
          <Section past title="Past loans" text="Equipment you’ve already returned.">
            {past.map((l) => <Row key={l.id} item={item(l)} tag={pastTag(l)} lines={[l.number, pastLine(l)]}>{details(l)}</Row>)}
          </Section>
        )}
        <ContactBox />
      </div>
    </>
  )
}

import { useNavigate, useParams } from 'react-router-dom'
import { day, long, period } from '../domain/dates'
import { itemOf } from '../domain/rules'
import type { Loan, NextStep, State } from '../domain/types'
import { useStore } from '../store'
import { Button, ButtonLink, LOAN_STATUS, Tag, type Tone } from '../ui/controls'
import { Fact } from '../ui/feedback'
import { Icon } from '../ui/Icon'
import { ActionBar, Head, StaffNotFound } from './Layout'
import { EquipmentCard, heldText } from './PickupDetails'

const RESULT: Record<NextStep, string> = { repair: 'Sent for repair.', cleaning: 'Sent for cleaning.', inventory: 'Returned to inventory.', out: 'Marked as out of service.' }
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

function history(s: State, l: Loan) {
  const item = itemOf(s, l.itemId)!
  const before = l.before ?? item
  const events: { date: string; kind: string; tone: Tone; text: string }[] = []
  if (l.status !== 'pendingInspection') {
    events.push({ date: l.inspectedOn ?? l.releasedOn ?? l.returnedOn!, kind: 'Inspection', tone: 'available', text: `${l.inspection?.damage ? `${l.inspection.damageType} found.` : 'Inspection completed.'}${l.next ? ` ${RESULT[l.next]}` : ''}` })
  }
  events.push({ date: l.returnedOn!, kind: 'Return', tone: 'cleaning', text: `Returned by ${l.borrower}, on time.` }, { date: l.pickedUpOn ?? l.from, kind: 'Borrow', tone: 'repair', text: `Borrowed by ${l.borrower}.` })
  if (before.lastInspected <= l.from) events.push({ date: before.lastInspected, kind: 'Inspection', tone: 'available', text: `Inspection completed, ${before.condition.toLowerCase()} condition.` })
  if (before.lastReturned && before.lastReturned <= l.from) events.push({ date: before.lastReturned, kind: 'Return', tone: 'cleaning', text: 'Returned by the previous borrower.' })
  return events.slice(0, 4)
}

export function ReturnDetails() {
  const { loanId } = useParams()
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const l = state.loans.find((x) => x.id === loanId && x.inReturns && x.returnedOn)
  if (!l) return <StaffNotFound />
  const item = itemOf(state, l.itemId)!
  const before = l.before ?? item
  const [tone, label] = LOAN_STATUS[l.status]
  const issue = l.inspection?.damage && l.status !== 'pendingInspection' ? `${day(l.inspectedOn ?? l.returnedOn!)}: ${lowerFirst(l.inspection.description)}` : `${before.note.replace(/\.$/, '')}, documented during previous inspection.`
  return (
    <>
      <Head crumbs={[{ to: '/staff/returns', label: 'Returns' }, l.number]} title="Return Details" tag={<Tag large tone={tone}>{label}</Tag>} />
      <div className="staff-details">
        <section className="card pad-l tall"><h2 className="t-section">Return Information</h2>
          <dl className="facts"><Fact label="Reservation">{l.number}</Fact><Fact label="Borrower">{l.borrower}</Fact><Fact label="Equipment">{item.name}</Fact><Fact label="Credits held">{heldText(l, 'released after inspection')}</Fact>
            <Fact label="Borrowing period">{period(l.from, l.to)}</Fact><Fact label="Actual return date"><span className="row">{long(l.returnedOn!)}<Tag tone="available" dot={false}>On time</Tag></span></Fact><Fact label="Return location">{l.dropoff}</Fact><Fact label="Received by">Gali Cohen</Fact></dl></section>
        <section className="card pad-l"><h2 className="t-section">Equipment History</h2>
          <ol className="history">{history(state, l).map((e, i) => <li key={i}><p className="row"><b className="t-strong">{day(e.date)}</b><Tag tone={e.tone} dot={false}>{e.kind}</Tag></p><p className="muted">{e.text}</p></li>)}</ol></section>
        <EquipmentCard item={item}><Fact label="Asset ID">{item.assetId}</Fact><Fact label="Condition before borrowing"><Tag>{before.condition}</Tag></Fact><Fact label="Total previous borrowings">{before.times}</Fact><Fact label="Last inspection">{long(item.lastInspected)}</Fact></EquipmentCard>
        <section className="card pad-l"><h2 className="t-section">Previous Issues</h2><p className="issue"><Icon name="info" />{issue}</p></section>
      </div>
      <ActionBar back="/staff/returns" backLabel="Back to Returns">
        {l.status === 'pendingInspection' && <ButtonLink to="inspect">Start Inspection</ButtonLink>}
        {l.status === 'damaged' && <ButtonLink to="next">Review Damage</ButtonLink>}
        {l.status === 'awaitingCleaning' && <Button onClick={() => { dispatch({ type: 'markCleaned', loanId: l.id }); navigate('/staff/returns') }}>Mark as Cleaned</Button>}
        {l.status === 'inRepair' && <Button onClick={() => { dispatch({ type: 'markRepaired', loanId: l.id }); navigate('/staff/returns') }}>Mark as Repaired</Button>}
      </ActionBar>
    </>
  )
}

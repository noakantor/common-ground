import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { credits, day, long, period } from '../domain/dates'
import { firstName } from '../domain/reducer'
import { isReady, itemOf } from '../domain/rules'
import type { Item, Loan } from '../domain/types'
import { useStore } from '../store'
import { Button, ButtonLink, Checkbox, Tag } from '../ui/controls'
import { Fact, Photo } from '../ui/feedback'
import { ActionBar, Head, StaffNotFound } from './Layout'
import { pickupStatus } from './Lists'
import { Signature } from './Signature'

const CHECKS = ['Item matches the photo', 'All parts are included', 'Clean and works properly']
export const heldText = (l: Loan, waiting: string) => {
  const released = l.releasedOn ?? (['completed', 'awaitingCleaning', 'inRepair'].includes(l.status) ? l.returnedOn : undefined)
  return released ? `0 · ${credits(l.hold)} released on ${day(released)}` : `${credits(l.hold)}, ${waiting}`
}
export const EquipmentCard = ({ item, children }: { item: Item; children: ReactNode }) => (
  <section className="card pad-l equipment"><h2 className="t-section">Equipment Information</h2><div className="row"><Photo item={item} /><dl>{children}</dl></div></section>
)

export function PickupDetails() {
  const { loanId } = useParams()
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const [checks, setChecks] = useState<string[]>([])
  const [signature, setSignature] = useState<string>()
  const l = state.loans.find((x) => x.id === loanId && x.inPickups)
  if (!l) return <StaffNotFound />
  const item = itemOf(state, l.itemId)!
  const ready = isReady(state, l), upcoming = l.status === 'upcoming', cancelled = l.status === 'cancelled'
  const name = firstName(l.borrower)
  const [tone, label] = pickupStatus(state, l)
  const handOver = () => { dispatch({ type: 'handOver', loanId: l.id, signature }); navigate('/staff/reservations') }
  return (
    <>
      <Head crumbs={[{ to: '/staff/reservations', label: 'Reservations' }, l.number]} title="Pickup Details" tag={<Tag large tone={tone}>{label}</Tag>} />
      <div className="staff-details">
        <section className="card pad-l tall"><h2 className="t-section">Reservation Information</h2>
          <dl className="facts"><Fact label="Reservation">{l.number}</Fact><Fact label="Borrower">{l.borrower}</Fact><Fact label="Equipment">{item.name}</Fact><Fact label="Credits held">{heldText(l, `until the ${item.noun} ${item.noun.endsWith('s') ? 'are' : 'is'} returned`)}</Fact>
            <Fact label="Borrowing period">{period(l.from, l.to)}</Fact><Fact label="Pickup date">{long(l.from)}</Fact><Fact label="Pickup location">{l.pickup}</Fact><Fact label="Return location">{l.dropoff}</Fact></dl></section>
        {cancelled ? (
          <section className="card pad-l"><h2 className="t-section">Cancelled</h2><p className="muted" style={{ marginTop: 14 }}>{l.reason}. {l.borrower} got {credits(l.cost + l.hold)} back.</p></section>
        ) : (
          <section className="card pad-l"><h2 className="t-section">Before Handing Over</h2><p className="t-small muted" style={{ margin: '14px 0' }}>{ready ? `Check these with ${name} at the desk.` : upcoming ? `You can hand this over on ${day(l.from)}.` : `Checked with ${name} on ${day(l.pickedUpOn ?? l.from)}.`}</p>
            <div className="col" style={{ gap: 10 }}>{CHECKS.map((c) => <Checkbox key={c} className="option option-check big" disabled={!ready} checked={(!ready && !upcoming) || checks.includes(c)} onChange={(on) => setChecks(on ? [...checks, c] : checks.filter((x) => x !== c))}>{c}</Checkbox>)}</div></section>
        )}
        <EquipmentCard item={item}><Fact label="Asset ID">{item.assetId}</Fact><Fact label="Condition"><Tag>{item.condition}</Tag></Fact><Fact label="Where to find it">{item.shelf}</Fact><Fact label="Last inspection">{long(item.lastInspected)}</Fact></EquipmentCard>
        {!cancelled && (
          <section className="card pad-l"><h2 className="t-section">Borrower Signature</h2><p className="t-small muted" style={{ margin: '14px 0' }}>{ready ? `${name} signs here to confirm the pickup.` : upcoming ? `${name} signs when picking up the item.` : `Signed by ${l.borrower}.`}</p>
            {ready ? <Signature name={name} signed={!!signature} onChange={setSignature} /> : l.signature ? <img className="signature" src={l.signature} alt={`Signature of ${l.borrower}`} /> : null}</section>
        )}
      </div>
      <ActionBar back="/staff/reservations" backLabel="Back to Reservations">
        {ready && <><ButtonLink look="secondary" to="replace">Item Missing or Damaged</ButtonLink><Button disabled={checks.length < 3 || !signature} onClick={handOver}>Hand Over Item</Button></>}
      </ActionBar>
    </>
  )
}

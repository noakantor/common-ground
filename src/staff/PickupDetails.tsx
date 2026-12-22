import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { credits, day, long, period } from '../domain/dates'
import { firstName, STAFF_CANCEL_REASONS } from '../domain/reducer'
import { isReady, itemOf } from '../domain/rules'
import type { Item, Loan } from '../domain/types'
import { useStore } from '../store'
import { Button, ButtonLink, Checkbox, Options, Tag } from '../ui/controls'
import { Fact, Message, Photo } from '../ui/feedback'
import { Modal } from '../ui/Modal'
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
  const [cancelling, setCancelling] = useState(false)
  const [reason, setReason] = useState<string>()
  const l = state.loans.find((x) => x.id === loanId && x.inPickups)
  if (!l) return <StaffNotFound />
  const item = itemOf(state, l.itemId)!
  const ready = isReady(state, l), upcoming = l.status === 'upcoming', cancelled = l.status === 'cancelled'
  const name = firstName(l.borrower)
  const [tone, label] = pickupStatus(state, l)
  const handOver = () => { dispatch({ type: 'handOver', loanId: l.id, signature }); navigate('/staff/reservations') }
  const cancel = () => { dispatch({ type: 'cancelReservation', loanId: l.id, reason: reason! }); navigate('/staff/reservations') }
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
        {upcoming && <Button look="secondary" onClick={() => setCancelling(true)}>Cancel Reservation</Button>}
        {ready && <><ButtonLink look="secondary" to="replace">Item Missing or Damaged</ButtonLink><Button disabled={checks.length < 3 || !signature} onClick={handOver}>Hand Over Item</Button></>}
      </ActionBar>
      {cancelling && (
        <Modal title="Cancel this reservation?" width={520} onClose={() => setCancelling(false)}>
          <h2 className="t-section">Cancel this reservation?</h2>
          <p className="muted" style={{ margin: '4px 0 16px' }}>{item.name} for {l.borrower}, {period(l.from, l.to)}.</p>
          <p className="field-label">Why is it cancelled?</p>
          <Options label="Why is it cancelled?" name="cancel-reason" options={STAFF_CANCEL_REASONS} value={reason} onChange={setReason} />
          <div style={{ margin: '16px 0 24px' }}><Message>{name} gets {credits(l.cost + l.hold)} back, and the {item.noun} can be reserved again.</Message></div>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button look="secondary" onClick={() => setCancelling(false)}>Keep Reservation</Button>
            <Button disabled={!reason} onClick={cancel}>Cancel Reservation</Button>
          </div>
        </Modal>
      )}
    </>
  )
}

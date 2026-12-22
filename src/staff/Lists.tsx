import { useState } from 'react'
import { short, shortDay, day } from '../domain/dates'
import { isReady, itemOf, pickupCounts, pickupRows, returnCounts, returnRows } from '../domain/rules'
import type { Loan, State } from '../domain/types'
import { useStore } from '../store'
import { Button, ButtonLink, CONTRIBUTION_STATUS, LOAN_STATUS, Tag, type Tone } from '../ui/controls'
import { Modal } from '../ui/Modal'
import { ListPage, type Row } from './ListPage'

export const pickupStatus = (s: State, l: Loan): [Tone, string] =>
  isReady(s, l) ? ['pending', 'Ready for Pickup'] : l.status === 'upcoming' || l.status === 'cancelled' ? LOAN_STATUS[l.status] : LOAN_STATUS.onLoan

/** Items marked missing or not returned at a pickup, until someone puts them back on the shelf. */
function FoundWindow({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useStore()
  const lost = state.items.filter((i) => i.status === 'missing' || i.status === 'notReturned')
  return (
    <Modal title="Missing items" width={520} onClose={onClose}>
      <h2 className="t-section">Missing items</h2>
      <p className="muted" style={{ margin: '4px 0 16px' }}>When an item turns up, put it back so it can be reserved again.</p>
      <ul className="col" style={{ gap: 12, marginBottom: 24 }}>{lost.map((i) => (
        <li key={i.id} className="between"><span><b className="t-strong">{i.name}</b><br /><span className="t-small muted">{i.status === 'missing' ? 'Can’t find it' : 'Not returned yet'} · {i.branch}, {i.shelf.replace('Storage room, ', '')}</span></span>
          <Button size="small" look="secondary" onClick={() => { dispatch({ type: 'found', itemId: i.id }); onClose() }}>{i.status === 'missing' ? 'Found It' : 'It’s Back'}</Button></li>
      ))}</ul>
      <div className="row" style={{ justifyContent: 'flex-end' }}><Button look="secondary" onClick={onClose}>Close</Button></div>
    </Modal>
  )
}

export function Reservations() {
  const { state } = useStore()
  const [finding, setFinding] = useState(false)
  const lost = state.items.filter((i) => i.status === 'missing' || i.status === 'notReturned').length
  const counts = pickupCounts(state)
  const days = [...new Set(pickupRows(state).filter((l) => l.status === 'upcoming' && l.from > state.day).map((l) => l.from))].sort()
  const missing = state.items.filter((i) => i.status === 'missing')
  const rows = pickupRows(state).map((l): Row => {
    const item = itemOf(state, l.itemId)!
    const ready = isReady(state, l)
    const [tone, label] = pickupStatus(state, l)
    const to = `/staff/reservations/${l.id}`
    return {
      id: l.id, date: l.from, mine: l.mine, search: `${l.number} ${l.borrower} ${item.name}`, tab: ready ? 'ready' : l.status === 'upcoming' ? 'upcoming' : l.status === 'cancelled' ? 'cancelled' : 'pickedUp',
      cells: [l.number, item.name, l.borrower, short(l.from), l.pickup, <Tag tone={tone}>{label}</Tag>],
      action: ready ? <ButtonLink size="small" to={to} aria-label={`Start Pickup ${l.number}, ${item.name}`}>Start Pickup</ButtonLink> : <ButtonLink size="small" look="quiet" to={to} aria-label={`View Details ${l.number}, ${item.name}`}>View Details</ButtonLink>,
    }
  })
  return (
    <>
    {finding && <FoundWindow onClose={() => setFinding(false)} />}
    <ListPage title="Reservations" text="Find a reservation and hand over the equipment." searchLabel="Search by name or reservation number" flashOn="reservations" table="Pickups" noun="pickups" week={['2026-06-11', '2026-06-17']} paged
      kpis={[
        { tone: 'pending', label: 'Ready for Pickup', value: counts.ready, text: 'To hand over today' }, { tone: 'available', label: 'Picked Up Today', value: counts.pickedUpToday, text: 'All branches' },
        { tone: 'repair', label: 'Upcoming', value: counts.upcoming, text: !days.length ? 'Nothing planned' : days.length === 1 ? day(days[0]) : days.length === 2 ? `${day(days[0])} and ${day(days[1]).split(' ')[1]}` : `${day(days[0])} to ${day(days.at(-1)!).split(' ')[1]}` },
        { tone: 'damaged', label: 'Missing Items', value: counts.missing, text: missing.length === 1 ? missing[0].name : 'To look for', alert: true,
          action: lost > 0 && <button type="button" className="link t-caption-strong" onClick={() => setFinding(true)}>Mark as found</button> },
      ]}
      tabs={[{ id: 'all', label: 'All' }, { id: 'ready', label: 'Ready for Pickup', found: 'pickups ready to hand over' }, { id: 'pickedUp', label: 'Picked Up', found: 'pickups handed over' }, { id: 'upcoming', label: 'Upcoming', found: 'upcoming pickups' }]}
      columns={['Reservation', 'Equipment', 'Borrower', 'Pickup Date', 'Location', 'Status']} widths={[108, 200, 160, 120, 140, 164]} rows={rows} />
    </>
  )
}

export function Returns() {
  const { state, dispatch } = useStore()
  const counts = returnCounts(state)
  const rows = returnRows(state).map((l): Row => {
    const item = itemOf(state, l.itemId)!
    const [tone, label] = LOAN_STATUS[l.status]
    const to = `/staff/returns/${l.id}`
    const about = `${l.number}, ${item.name}`
    return {
      id: l.id, tab: l.status, date: l.returnedOn!, mine: l.mine, search: `${l.number} ${item.name}`,
      cells: [l.number, item.name, l.borrower, short(l.returnedOn!), l.dropoff, <Tag tone={tone}>{label}</Tag>],
      action: l.status === 'pendingInspection' ? <ButtonLink size="small" to={to} aria-label={`Review Return ${about}`}>Review Return</ButtonLink>
        : l.status === 'awaitingCleaning' ? <Button size="small" look="secondary" aria-label={`Mark as Cleaned ${about}`} onClick={(e) => { if (e.detail < 2) dispatch({ type: 'markCleaned', loanId: l.id }) /* the next row moves up under a double-click */ }}>Mark as Cleaned</Button>
          : l.status === 'damaged' ? <ButtonLink size="small" look="secondary" to={`${to}/next`} aria-label={`Review Damage ${about}`}>Review Damage</ButtonLink>
          : l.status === 'inRepair' ? <Button size="small" look="secondary" aria-label={`Mark as Repaired ${about}`} onClick={(e) => { if (e.detail < 2) dispatch({ type: 'markRepaired', loanId: l.id }) }}>Mark as Repaired</Button>
            : <ButtonLink size="small" look="quiet" to={to} aria-label={`View Details ${about}`}>View Details</ButtonLink>,
    }
  })
  return (
    <ListPage title="Returns" text="Manage returned equipment and pending inspections." searchLabel="Search by item or reservation number" flashOn="returns" table="Recent Returns" noun="returns" week={['2026-06-11', '2026-06-17']} paged
      kpis={[
        { tone: 'pending', label: 'Pending Inspection', value: counts.pending, text: 'Awaiting staff inspection' }, { tone: 'damaged', label: 'Damaged Items', value: counts.damaged, text: 'Need repair review', alert: true },
        { tone: 'cleaning', label: 'Awaiting Cleaning', value: counts.cleaning, text: 'Before the next loan' }, { label: 'Open Issues', value: counts.open, text: 'Require follow-up' },
      ]}
      tabs={[{ id: 'all', label: 'All' }, { id: 'pendingInspection', label: 'Pending Inspection', found: 'returns pending inspection' }, { id: 'damaged', label: 'Damaged', found: 'damaged returns' }, { id: 'awaitingCleaning', label: 'Awaiting Cleaning', found: 'returns awaiting cleaning' }, { id: 'inRepair', label: 'In Repair', found: 'returns in repair' }, { id: 'completed', label: 'Completed', found: 'completed returns' }]}
      columns={['Reservation', 'Equipment', 'Borrower', 'Return Date', 'Location', 'Status']} widths={[108, 200, 160, 120, 140, 164]} rows={rows} />
  )
}

export function NewItems() {
  const { state } = useStore()
  const all = state.contributions
  const count = (status: string) => all.filter((c) => c.status === status).length
  const rows = all.map((c): Row => {
    const to = `/staff/new-items/${c.number.slice(1)}`
    const review = c.status === 'toReview' && c.dropDate <= state.day
    // Items are reviewed when they're dropped off, so a later drop-off says when.
    const [tone, label] = c.status === 'toReview' && !review ? ['pending' as const, `Arrives ${shortDay(c.dropDate)}`] : CONTRIBUTION_STATUS[c.status]
    return {
      id: c.number, tab: c.status, date: c.dropDate, mine: c.mine, search: `${c.number} ${c.name} ${c.owner}`,
      cells: [c.number, c.name, c.owner, c.until ? `Until ${shortDay(c.until)}` : 'Donation', short(c.dropDate), c.branch, <Tag tone={tone}>{label}</Tag>],
      action: <ButtonLink size="small" look={review ? 'primary' : 'quiet'} to={to} aria-label={`${review ? 'Review Item' : 'View Details'} ${c.number}, ${c.name}`}>{review ? 'Review Item' : 'View Details'}</ButtonLink>,
    }
  })
  return (
    <ListPage title="New Items" text="Check items people want to donate or lend." searchLabel="Search by item or name" flashOn="newItems" table="Contributions" noun="new items" week={['2026-06-08', '2026-06-14']}
      kpis={[{ tone: 'pending', label: 'To Review', value: count('toReview'), text: 'Waiting for a staff check' }, { tone: 'available', label: 'Approved', value: count('approved'), text: 'Added to the catalog' }, { tone: 'damaged', label: 'Not Accepted', value: count('notAccepted'), text: 'Returned to the owner' }]}
      tabs={[{ id: 'all', label: 'All' }, { id: 'toReview', label: 'To review' }, { id: 'approved', label: 'Approved' }, { id: 'notAccepted', label: 'Not accepted' }]}
      columns={['Number', 'Item', 'From', 'Type', 'Drop-off', 'Location', 'Status']} widths={[108, 190, 130, 120, 120, 130, 130]} rows={rows} />
  )
}

import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { compactPeriod, credits, range } from '../domain/dates'
import { firstName } from '../domain/reducer'
import { isReady, itemOf, similarItems } from '../domain/rules'
import { useStore } from '../store'
import { Button, conditionLabel, Options, Tag } from '../ui/controls'
import { Fact, Message, Photo } from '../ui/feedback'
import { Icon } from '../ui/Icon'
import { ActionBar, Head, StaffNotFound } from './Layout'

const REASONS = ['Can’t find it', 'It’s damaged', 'Not returned yet']

export function Replace() {
  const { loanId } = useParams()
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const [reason, setReason] = useState<string>()
  const [picked, setPicked] = useState<string>()
  const l = state.loans.find((x) => x.id === loanId && x.inPickups)
  if (!l) return <StaffNotFound />
  if (!isReady(state, l)) return <Navigate to={`/staff/reservations/${l.id}`} replace />
  const item = itemOf(state, l.itemId)!
  const similar = similarItems(state, l)
  const finish = () => {
    dispatch(similar.length ? { type: 'replace', loanId: l.id, reason: reason!, itemId: picked! } : { type: 'cancel', loanId: l.id, reason: reason! })
    navigate('/staff/reservations')
  }
  const name = firstName(l.borrower)
  // The Figma says "her" for Dana. Nobody else's pronoun is known.
  const refund = l.borrower === 'Dana Peretz' ? `Dana gets her ${credits(l.cost)} back.` : `${name} gets the ${credits(l.cost)} back.`
  return (
    <>
      <Head crumbs={[{ to: '/staff/reservations', label: 'Reservations' }, { to: `/staff/reservations/${l.id}`, label: l.number }, 'Find a replacement']} title="Find a Replacement" />
      <div className="col staff-stack">
        <section className="card result"><Photo item={item} /><div className="grow"><p className="t-eyebrow muted">Reserved item</p>
          <dl><Fact label="Item">{item.name}</Fact><Fact label="Asset ID">{item.assetId}</Fact><Fact label="Borrower">{l.borrower}</Fact><Fact label="Borrowing period">{compactPeriod(l.from, l.to)}</Fact>
            <div className="fact wide-fact"><dt className="t-caption muted">Where it should be</dt><dd className="t-value">{item.shelf}</dd></div><Fact label="Borrowing cost">{credits(l.cost)}</Fact><Fact label="Held until return">{credits(l.hold)}</Fact></dl></div></section>
        <section className="card pad"><h2 className="t-section gap-b">What happened to the item?</h2><Options label="What happened to the item?" name="reason" options={REASONS} value={reason} onChange={setReason} /></section>
        <section className="card pad"><h2 className="t-section gap-b">Similar items available {range(l.from, l.to)}</h2>
          {similar.length ? (
            <div className="two" role="radiogroup" aria-label="Similar items">{similar.map((s) => (
              <label key={s.id} className="branch swap"><input type="radio" className="sr" name="swap" checked={picked === s.id} onChange={() => setPicked(s.id)} /><Photo item={s} />
                <span className="grow"><b className="t-small-heading">{s.name}</b><Tag>{conditionLabel(s.condition)}</Tag><span className="t-small muted">{s.branch}, {s.shelf.replace('Storage room, ', '')}</span><span className="t-small muted">No extra cost · {credits(l.hold)} stay held</span></span><span className="ring" /></label>
            ))}</div>
          ) : <p className="muted">Nothing similar is free on these dates. You can cancel this item and give the credits back.</p>}</section>
      </div>
      <div className="bottom">
        <Message>{similar.length ? `${refund} The ${l.hold} held credits stay until the replacement is returned.` : `${name} gets all ${credits(l.cost + l.hold)} back for this item.`}</Message>
        <ActionBar back={`/staff/reservations/${l.id}`} backLabel="Back to Pickup">
          <Button disabled={!reason || (similar.length > 0 && !picked)} onClick={finish}><Icon name="check" />{similar.length ? 'Confirm and Hand Over' : 'Cancel and Refund'}</Button></ActionBar>
      </div>
    </>
  )
}

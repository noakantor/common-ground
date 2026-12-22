import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { addDays, credits, day, long, plural, range } from '../domain/dates'
import { extension, itemOf, lastDayToExtend, lastReturnDate } from '../domain/rules'
import type { Loan } from '../domain/types'
import { useStore } from '../store'
import { Calendar } from '../ui/Calendar'
import { Button, ButtonLink, Tag } from '../ui/controls'
import { DoneMark, Photo, PHONE } from '../ui/feedback'
import { Icon } from '../ui/Icon'
import { Modal } from '../ui/Modal'
import { useIsPhone } from '../ui/useMedia'
import { Borrowings } from './Borrowings'
import { NotFound } from './Layout'

export function Extend() {
  const { loanId } = useParams()
  const { state } = useStore()
  const phone = useIsPhone()
  const done = useSearchParams()[0].has('done')
  const loan = state.loans.find((l) => l.id === loanId && l.mine)
  if (!loan) return <NotFound />
  if (done && loan.extendedFor) return phone ? <Extended loan={loan} /> : <Navigate to="/borrowings" replace />
  if (loan.status !== 'onLoan' || state.day > lastDayToExtend(loan)) return <Navigate to="/borrowings" replace />
  return phone ? <Form key={loan.to} loan={loan} phone /> : <><Borrowings /><Form key={loan.to} loan={loan} /></>
}

function Form({ loan, phone }: { loan: Loan; phone?: boolean }) {
  const { state, dispatch, toast } = useStore()
  const navigate = useNavigate()
  const { takenFrom } = extension(state, loan.id, loan.to)
  const until = itemOf(state, loan.itemId)?.availableUntil
  const max = [takenFrom && addDays(takenFrom, -1), until, lastReturnDate(state)].filter((d): d is string => !!d).sort()[0]
  const possible = max > loan.to
  const [picked, setPicked] = useState<string>()
  const suggestion = addDays(loan.to, 3) < max ? addDays(loan.to, 3) : max
  const to = picked && picked <= max ? picked : suggestion
  const { days, cost, allowed } = extension(state, loan.id, to)
  const item = itemOf(state, loan.itemId)!
  const extra = plural(days, 'extra day')
  const close = () => navigate('/borrowings', { state: { focus: loan.id } })
  const extend = () => {
    dispatch({ type: 'extend', loanId: loan.id, to })
    if (phone) navigate(`/extend/${loan.id}?done`, { replace: true })
    else { toast(`${item.name}: you have until ${day(to)}.`); close() }
  }
  const calendar = (
    <Calendar label="New return date" from={loan.to} to={possible ? to : undefined} min={possible ? addDays(loan.to, 1) : loan.to} max={possible ? max : loan.to} onPick={(d) => d > loan.to && setPicked(d)}
      footer={<span>{possible ? `${range(loan.to, to)} · ${extra}` : 'No extra days are free'}</span>} />
  )
  const taken = !takenFrom ? !possible && (
    <div className="warn-box" role="status"><b className="t-strong">No extra days left</b>
      <p className="t-small">{until && until <= loan.to ? `It goes back to its owner after ${day(until)}.` : `Loans can’t run past ${day(max)}.`} Please return it by {day(loan.to)}.</p></div>
  ) : (
    <div className="warn-box" role="status"><b className="t-strong">Someone booked it from {day(takenFrom)}</b>
      <p className="t-small">{possible ? `You can keep it until ${day(max)} for ${credits(extension(state, loan.id, max).cost)}.` : `Please return it by ${day(loan.to)}.`}</p></div>
  )
  const low = possible && cost > state.credits && <p className="error">You need {credits(cost - state.credits)} more to extend this long.</p>
  const title = 'Extend your loan', text = `${item.name}. Choose a new return date.`, action = possible ? `Extend to ${day(to)}` : 'Can’t be extended'

  if (!phone) {
    return (
      <Modal title={title} width={720} onClose={close}>
        <h2 className="t-section">{title}</h2><p className="muted">{text}</p>
        <div className="extend">{calendar}
          <div className="grow col" style={{ gap: 14 }}>
            {taken || <p className="free t-small-strong tone-available"><i className="dot" />Free on these dates</p>}
            <dl className="lines" style={{ margin: 0 }}><div className="between"><dt className="muted">Return date now</dt><dd className="t-strong">{day(loan.to)}</dd></div>
              {possible && <><div className="between"><dt className="muted">New return date</dt><dd className="t-strong">{day(to)}</dd></div><div className="between"><dt className="muted">{extra}</dt><dd className="t-strong">{credits(cost)}</dd></div></>}</dl>
            <hr className="divider" />
            <div className="between"><span className="t-strong">Credits left</span><b className="t-section action">{credits(Math.max(0, state.credits - cost))}</b></div>
            {low}
            <p className="t-small muted">Every 3 extra days cost 1 credit. The return location stays the same: {loan.dropoff}.</p>
          </div>
        </div>
        <div className="row modal-actions"><Button look="secondary" onClick={close}>Cancel</Button><Button disabled={!allowed} onClick={extend}>{action}</Button></div>
      </Modal>
    )
  }
  return (
    <div className="phone-flow">
      <Link className="row t-strong action" to="/borrowings"><Icon name="back" size={16} />Back to My Borrowings</Link>
      <div><h1 className="t-staff">{title}</h1><p className="t-body muted">{text}</p></div>
      {calendar}
      {taken || (
        <section className="card pad"><p className="row t-strong tone-available"><i className="dot" />Free on these dates</p>
          <div className="between" style={{ margin: '8px 0 12px' }}><span className="muted">{extra}</span><b className="t-strong">{credits(cost)}</b></div><hr className="divider" />
          <div className="between" style={{ marginTop: 12 }}><span className="t-strong">Credits left</span><b className="t-section action">{credits(Math.max(0, state.credits - cost))}</b></div>{low}</section>
      )}
      {taken && <PhoneContact title="Need it longer?" />}
      <div className="phone-action"><Button size="large" block disabled={!allowed} onClick={extend}>{action}</Button></div>
    </div>
  )
}

const PhoneContact = ({ title }: { title: string }) => (
  <div className="card contact"><span className="round"><Icon name="phone" /></span><div className="grow"><h2 className="t-value">{title}</h2><p className="t-small muted">Central Library, open until 19:00</p><a href={`tel:${PHONE}`}>{PHONE}</a></div></div>
)

function Extended({ loan }: { loan: Loan }) {
  const { state } = useStore()
  const item = itemOf(state, loan.itemId)!
  const line = (label: string, value: string) => <div className="between"><dt className="muted">{label}</dt><dd className="t-strong">{value}</dd></div>
  return (
    <div className="phone-flow">
      <DoneMark />
      <div><h1 className="t-staff">You have until {day(loan.to)}</h1><p className="muted">No need to call or send anything. The library already has your new date.</p></div>
      <section className="card pad">
        <div className="item-row"><Photo item={item} /><div><h2 className="t-value">{item.name}</h2><Tag tone="available">On loan</Tag></div></div>
        <hr className="divider" style={{ margin: '14px 0' }} />
        <dl className="lines" style={{ margin: 0 }}>{line('Return by', long(loan.to))}{line('Return to', loan.dropoff)}{line('Reservation', loan.number)}{line('Cost', credits(loan.extendedFor!))}</dl>
      </section>
      <div className="phone-action"><ButtonLink size="large" block to="/borrowings">Back to My Borrowings</ButtonLink></div>
    </div>
  )
}

import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { credits, daysBetween, day, long, plural, range } from '../domain/dates'
import { atPlanBranch, canConfirm, canReschedule, isFree, isFreeFor, itemOf, lastReturnDate, myUpcoming, nextReservationNumber, totals, validDates } from '../domain/rules'
import type { Item, Loan } from '../domain/types'
import { useStore } from '../store'
import { Button, ButtonLink, conditionLabel, Tag, LOAN_STATUS, type Tone } from '../ui/controls'
import { ContactBox, DoneMark, EmptyState, Photo, SmallNote } from '../ui/feedback'
import { TextField } from '../ui/fields'
import { Calendar } from '../ui/Calendar'
import { Modal } from '../ui/Modal'
import { Icon, type IconName } from '../ui/Icon'
import { Crumbs, Intro, NotFound } from './Layout'

const Detail = ({ icon, label, children }: { icon: IconName; label: string; children: string }) =>
  <div className="row detail"><span className="round"><Icon name={icon} size={16} /></span><div><dt className="t-caption muted">{label}</dt><dd className="t-value">{children}</dd></div></div>
const Line = ({ label, children }: { label: string; children: string | number }) => <div className="between"><dt className="muted">{label}</dt><dd className="t-strong">{children}</dd></div>
const ItemRow = ({ item, cost, hold, children, alert, status, back }: { item: Item; cost: number; hold: number; children?: React.ReactNode; alert?: string; status?: [Tone, string]; back?: string }) => (
  <li className="item-row"><Photo item={item} /><div className="grow"><h3 className="t-value">{item.name}</h3>
    <p className="row t-small muted wrap">{status ? <Tag tone={status[0]}>{status[1]}</Tag> : alert ? <Tag tone="damaged">{alert}</Tag> : <Tag>{conditionLabel(item.condition)}</Tag>}{credits(cost)} · {hold} held until return{back && ` · ${back}`}</p></div>{children}</li>
)

function Borrower({ onEditing }: { onEditing: (editing: boolean) => void }) {
  const { state: { profile }, dispatch } = useStore()
  const [form, change] = useState<typeof profile>()
  const setForm = (f?: typeof profile) => { change(f); onEditing(!!f) }
  const [tried, setTried] = useState(false)
  const errors = form && tried ? {
    name: form.name.trim() ? '' : 'Please enter a name.',
    email: /^\S+@\S+\.\S+$/.test(form.email) ? '' : 'Please enter a valid email.',
    phone: form.phone.replace(/\D/g, '').length >= 7 ? '' : 'Please enter a phone number.',
  } : { name: '', email: '', phone: '' }
  const saveForm = () => {
    setTried(true)
    if (!form?.name.trim() || !/^\S+@\S+\.\S+$/.test(form.email) || form.phone.replace(/\D/g, '').length < 7) return
    dispatch({ type: 'profile', profile: { ...form, name: form.name.trim() } }); setForm(undefined); setTried(false)
  }
  const field = (key: keyof typeof profile, label: string, type: string) =>
    <TextField label={label} type={type} value={form![key]} error={errors[key]} onChange={(e) => setForm({ ...form!, [key]: e.target.value })} />
  return (
    <section className="card pad-l">
      <div className="between"><h2 className="t-section">Borrower Information</h2>{!form && <button type="button" className="link t-small-strong" aria-label="Edit borrower information" onClick={() => setForm(profile)}>Edit</button>}</div>
      {form ? (
        <form noValidate onSubmit={(e) => { e.preventDefault(); saveForm() }}>
          <div className="three">{field('name', 'Name', 'text')}{field('email', 'Email', 'email')}{field('phone', 'Phone', 'tel')}</div>
          <div className="row" style={{ marginTop: 16 }}><Button type="submit">Save</Button><Button look="secondary" onClick={() => { setForm(undefined); setTried(false) }}>Cancel</Button></div>
        </form>
      ) : (
        <dl className="three"><div><dt className="t-caption muted">Name</dt><dd className="t-value">{profile.name}</dd></div>
          <div><dt className="t-caption muted">Email</dt><dd className="t-value">{profile.email}</dd></div><div><dt className="t-caption muted">Phone</dt><dd className="t-value">{profile.phone}</dd></div></dl>
      )}
    </section>
  )
}

export function Reservation() {
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const { plan, cart } = state
  const [editing, setEditing] = useState(false)
  const crumbs = <Crumbs back="/catalog" backLabel="Keep browsing" trail={['Explore Equipment', 'Reservation']} />
  if (!cart.length) {
    return <>{crumbs}<Intro label="Reservation" title="Your reservation" text="Items you add will appear here." />
      <EmptyState icon="bag" title="Your reservation is empty" text="Find something you need and add it to your reservation."><ButtonLink look="secondary" to="/catalog">Keep browsing</ButtonLink></EmptyState></>
  }
  const sum = totals(state)
  const dated = validDates(state) && !!plan.pickup
  const taken = dated ? cart.filter((id) => !isFree(state, id, plan.from!, plan.to!)) : []
  const away = dated ? cart.filter((id) => !taken.includes(id) && !atPlanBranch(state, itemOf(state, id)!)) : []
  const [tone, label]: [Tone, string] = !dated ? ['pending', 'Choose dates'] : taken.length || away.length ? ['damaged', 'Not available'] : sum.short ? ['damaged', 'Over your credits'] : ['available', 'Ready to confirm']
  const confirm = () => {
    const number = nextReservationNumber(state)
    dispatch({ type: 'confirm' })
    navigate(`/confirmed/${number}`, { replace: true })
  }
  return (
    <>
      {crumbs}
      <Intro label="Reservation" title="Review your reservation" text="Check the details, then confirm your reservation." />
      <div className="split">
        <div className="col" style={{ gap: 16 }}>
          <section className="card pad-l"><h2 className="t-section">Your Equipment</h2>
            <ul className="item-rows">{cart.map((id) => {
              const item = itemOf(state, id)!
              return <ItemRow key={id} item={item} cost={item.cost} hold={item.hold} alert={taken.includes(id) ? 'Not available on these dates' : away.includes(id) ? `Only at ${item.branch}` : undefined}>
                <button type="button" className="link t-small-strong" aria-label={`Remove ${item.name}`} onClick={() => dispatch({ type: 'remove', itemId: id })}>Remove</button></ItemRow>
            })}</ul></section>
          <section className="card pad-l">
            <div className="between"><h2 className="t-section">Borrowing Period</h2><Link className="link t-small-strong" to="/dates?back=/reservation" aria-label="Edit borrowing period">Edit</Link></div>
            <dl className="period">
              <Detail icon="calendar" label="Pickup date">{plan.from ? long(plan.from) : 'Not chosen yet'}</Detail><Detail icon="calendar" label="Return date">{plan.to ? long(plan.to) : 'Not chosen yet'}</Detail>
              <Detail icon="pin" label="Pickup location">{plan.pickup ?? 'Not chosen yet'}</Detail><Detail icon="pin" label="Return location">{plan.dropoff ?? plan.pickup ?? 'Not chosen yet'}</Detail>
            </dl>
          </section>
          <Borrower onEditing={setEditing} />
        </div>
        <aside className="card card-raised summary-card">
          <div className="between"><h2 className="t-section">Summary</h2><Tag tone={tone}>{label}</Tag></div>
          <dl className="lines"><Line label="Items">{cart.length}</Line><Line label="Duration">{dated ? plural(daysBetween(plan.from!, plan.to!), 'day') : '–'}</Line>
            <Line label="Borrowing cost">{credits(sum.cost)}</Line><Line label="Held until return">{credits(sum.hold)}</Line></dl>
          <hr className="divider" />
          <div className="between"><span className="t-small-heading">Total now</span><b className={`t-num-m ${sum.short ? 'bad' : 'action'}`}>{credits(sum.total)}</b></div>
          <p className="t-small muted" style={{ textAlign: 'right' }}>{sum.short ? `You have ${credits(state.credits)}` : `${credits(sum.left)} left`}</p>
          <Button size="large" block className="main-action" disabled={!canConfirm(state) || editing} onClick={confirm}>Confirm Reservation</Button>
          {!dated ? <SmallNote>Choose dates up to {day(lastReturnDate(state))} and a pickup location to continue. <Link className="link" to="/dates?back=/reservation">Choose dates</Link></SmallNote>
            : taken.length ? <SmallNote error>{taken.map((id) => itemOf(state, id)!.name).join(' and ')} {taken.length === 1 ? 'isn’t' : 'aren’t'} available on these dates. Remove {taken.length === 1 ? 'it' : 'them'} or change your dates.</SmallNote>
              : away.length ? <SmallNote error>{away.map((id) => itemOf(state, id)!.name).join(' and ')} can’t be collected at {plan.pickup}. Remove {away.length === 1 ? 'it' : 'them'} or change the pickup location.</SmallNote>
              : sum.short ? <SmallNote error>You need {sum.short} more credit{sum.short === 1 ? '' : 's'}. Remove an item to continue.</SmallNote>
                : editing ? <SmallNote>Save or cancel your contact changes to continue.</SmallNote>
                : <SmallNote>Please return the equipment on time and in the same condition. Your {sum.hold} held credits come back after inspection.</SmallNote>}
        </aside>
      </div>
    </>
  )
}

/** Pick new dates for a reservation that hasn't been picked up yet. The cost stays the same. */
function ChangeDates({ number, loans, onClose }: { number: string; loans: Loan[]; onClose: () => void }) {
  const { state, dispatch, toast } = useStore()
  const [from, setFrom] = useState<string | undefined>(loans[0].from)
  const [to, setTo] = useState<string | undefined>(loans[0].to)
  const pick = (d: string) => {
    if (from && !to && d > from) setTo(d)
    else { setFrom(d); setTo(undefined) }
  }
  const taken = from && to ? loans.filter((l) => !isFreeFor(state, l, from, to)).map((l) => itemOf(state, l.itemId)!.name) : []
  const ok = !!from && !!to && canReschedule(state, number, from, to)
  const save = () => { dispatch({ type: 'reschedule', number, from: from!, to: to! }); toast(`New dates saved: ${range(from!, to!)}.`); onClose() }
  return (
    <Modal title="Change dates" width={520} onClose={onClose}>
      <h2 className="t-section">Change dates</h2>
      <p className="muted" style={{ margin: '4px 0 16px' }}>Choose a new pick-up date, then a new return date. The cost stays the same.</p>
      <Calendar label="New borrowing dates" from={from} to={to} min={state.day} max={lastReturnDate(state)} onPick={pick}
        footer={<span>{from && to ? `${range(from, to)} · ${plural(daysBetween(from, to), 'day')}` : 'Now choose a return date'}</span>} />
      {taken.length > 0 && <p className="error" style={{ marginTop: 12 }}>{taken.join(' and ')} {taken.length === 1 ? 'isn’t' : 'aren’t'} free on these dates. Try other dates.</p>}
      <div className="row modal-actions"><Button look="secondary" onClick={onClose}>Cancel</Button><Button disabled={!ok} onClick={save}>Save New Dates</Button></div>
    </Modal>
  )
}

function CancelReservation({ number, loans, onClose }: { number: string; loans: Loan[]; onClose: () => void }) {
  const { dispatch, toast } = useStore()
  const back = loans.reduce((n, l) => n + l.cost + l.hold, 0)
  const cancel = () => { dispatch({ type: 'cancelMine', number }); toast(`Reservation cancelled. ${credits(back)} are back in your balance.`); onClose() }
  return (
    <Modal title="Cancel this reservation?" width={440} onClose={onClose}>
      <h2 className="t-section">Cancel this reservation?</h2>
      <p className="muted" style={{ margin: '4px 0 24px' }}>You’ll get all {credits(back)} back right away, and the equipment goes back to the catalog.</p>
      <div className="row" style={{ justifyContent: 'flex-end' }}><Button look="secondary" onClick={onClose}>Keep Reservation</Button><Button onClick={cancel}>Cancel Reservation</Button></div>
    </Modal>
  )
}

const statusOf = (l: Loan): [Tone, string] => l.status === 'upcoming' ? ['available', 'Confirmed'] : l.status === 'onLoan' ? ['available', 'On loan']
  : l.status === 'cancelled' ? LOAN_STATUS.cancelled : l.releasedOn ? ['repair', 'Returned'] : ['pending', 'Being inspected']

export function Confirmed() {
  const { number } = useParams()
  const { state } = useStore()
  const [open, setOpen] = useState<'dates' | 'cancel'>()
  const loans = state.loans.filter((l) => l.mine && l.number === `#${number}`)
  const changeable = myUpcoming(state, `#${number}`)
  if (!loans.length) return <NotFound />
  const [first] = loans
  // Each item is handed over, returned and extended on its own.
  const kept = loans.filter((l) => l.status !== 'cancelled')
  const waiting = kept.filter((l) => !l.releasedOn)
  const out = loans.filter((l) => l.status === 'upcoming' || l.status === 'onLoan')
  const cost = kept.reduce((n, l) => n + l.cost, 0), held = waiting.reduce((n, l) => n + l.hold, 0)
  const released = loans.reduce((n, l) => n + l.hold + (l.status === 'cancelled' ? l.cost : 0), 0)
  const upcoming = loans.every((l) => l.status === 'upcoming')
  const done = !waiting.length
  const labels = new Set((kept.length ? kept : loans).map((l) => statusOf(l)[1]))
  const [tone, label]: [Tone, string] = labels.size === 1 ? statusOf(kept[0] ?? first) : ['repair', 'In progress']
  const differ = new Set(loans.map((l) => `${statusOf(l)[1]} ${l.to}`)).size > 1
  const dates = [...new Set((kept.length ? kept : loans).map((l) => l.to))].sort()
  const names = (some: Loan[]) => some.length > 1 && some.length === loans.length ? 'everything' : some.map((l) => `the ${itemOf(state, l.itemId)?.noun}`).join(' and ')
  const returnBy = [...new Set(out.map((l) => l.to))].sort().map((to) => `${names(out.filter((l) => l.to === to))} by ${day(to)}`).join(', and ')
  return (
    <>
      <div className="done-top"><DoneMark />
        {upcoming ? <Intro label="Reservation confirmed" title="You’re all set" text={`We’ve sent the details to ${state.profile.email}.`} />
          : <Intro label="Reservation" title={`Reservation #${number}`} text="Here are the details of this reservation." />}</div>
      <div className="split">
        <div className="col" style={{ gap: 16 }}>
          <section className="card pad-l"><h2 className="t-section">Your Equipment</h2>
            <ul className="item-rows">{loans.map((l) => <ItemRow key={l.id} item={itemOf(state, l.itemId)!} cost={l.cost} hold={l.hold} status={differ ? statusOf(l) : undefined} back={differ && out.includes(l) ? `return by ${day(l.to)}` : undefined} />)}</ul></section>
          <section className="card pad-l"><h2 className="t-section">Borrowing Period</h2>
            <dl className="period"><Detail icon="calendar" label="Pickup date">{long(first.from)}</Detail><Detail icon="calendar" label="Return date">{dates.map(long).join(' and ')}</Detail>
              <Detail icon="pin" label="Pickup location">{first.pickup}</Detail><Detail icon="pin" label="Return location">{first.dropoff}</Detail></dl></section>
          <ContactBox />
        </div>
        <aside className="card card-raised summary-card">
          <div className="between"><h2 className="t-section">Summary</h2><Tag tone={tone}>{label}</Tag></div>
          <dl className="lines"><Line label="Reservation number">{`#${number}`}</Line><Line label="Items">{loans.length}</Line><Line label="Duration">{dates.map((d) => plural(daysBetween(first.from, d), 'day')).join(' and ')}</Line>
            <Line label="Borrowing cost">{credits(cost)}</Line><Line label={done ? 'Released to you' : 'Held until return'}>{credits(done ? released : held)}</Line></dl>
          <hr className="divider" />
          <div className="between"><span className="t-small-heading">Credits left</span><b className="t-num-m action">{credits(state.credits)}</b></div>
          <ButtonLink size="large" block className="main-action" to="/catalog">Browse More Equipment</ButtonLink>
          {!done && <SmallNote>{out.length ? `Please return ${returnBy}. ` : `Thanks for returning ${names(waiting)}. `}Your {held} held credits come back after inspection.</SmallNote>}
          {changeable.length > 0 && (
            <div className="row" style={{ justifyContent: 'center', gap: 20, marginTop: 14 }}>
              <button type="button" className="link t-small-strong" onClick={() => setOpen('dates')}>Change dates</button>
              <button type="button" className="link t-small-strong" onClick={() => setOpen('cancel')}>Cancel reservation</button>
            </div>
          )}
        </aside>
      </div>
      {open === 'dates' && changeable.length > 0 && <ChangeDates number={`#${number}`} loans={changeable} onClose={() => setOpen(undefined)} />}
      {open === 'cancel' && changeable.length > 0 && <CancelReservation number={`#${number}`} loans={changeable} onClose={() => setOpen(undefined)} />}
    </>
  )
}

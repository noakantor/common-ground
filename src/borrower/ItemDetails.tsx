import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { credits, day, long, plural, range } from '../domain/dates'
import { atPlanBranch, isFreeForPlan, itemOf, lendingEnded, nextFree, totals, validDates } from '../domain/rules'
import { CONDITIONS } from '../domain/types'
import { useStore } from '../store'
import { Button, conditionLabel, Tag } from '../ui/controls'
import { Photo, PHONE } from '../ui/feedback'
import { Icon, type IconName } from '../ui/Icon'
import { unavailableLabel } from './Catalog'
import { Crumbs, Eyebrow, NotFound } from './Layout'

const SCALE = ['Fair', 'Good', 'Like New']
const SIGNS = { 'Like New': 'Like new – No signs of use', Good: 'Good – Minor signs of use', Fair: 'Fair – Visible signs of use' }

const Box = ({ icon, label, value, edit }: { icon: IconName; label: string; value: string; edit?: { to: string; label: string } }) => (
  <div className="fact-box"><Icon name={icon} /><span className="grow"><small className="t-caption muted">{label}</small><b className="t-strong">{value}</b></span>
    {edit && <Link className="link t-caption-strong" to={edit.to} aria-label={edit.label}>Edit</Link>}</div>
)

export function ItemDetails() {
  const { id = '' } = useParams()
  return <Details key={id} id={id} />
}
function Details({ id }: { id: string }) {
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const [shown, setShown] = useState(0)
  const [added, setAdded] = useState(false)
  const [explain, setExplain] = useState(false)
  useEffect(() => {
    if (!added) return
    const timer = setTimeout(() => setAdded(false), 6000)
    return () => clearTimeout(timer)
  }, [added])
  const item = itemOf(state, id)
  if (!item?.inCatalog) return <NotFound />

  const { plan } = state
  const planned = validDates(state) && !!plan.pickup
  const free = isFreeForPlan(state, id)
  const next = free ? undefined : nextFree(state, id)
  const here = atPlanBranch(state, item)
  const ended = lendingEnded(state, item)
  const inCart = state.cart.includes(id)
  const now = item.cost + item.hold
  const level = SCALE.indexOf(item.condition)
  const edit = `/dates?back=/item/${id}`
  const others = state.items.filter((i) => i.inCatalog && i.id !== id && i.category === item.category && i.status === 'ok')
    .sort((a, b) => a.hold + a.cost - b.hold - b.cost)
  const picks = item.category === 'Camping & Travel' && !['sleeping-bag', 'stove', 'lantern'].includes(id)
    ? ['sleeping-bag', 'stove', 'lantern'].flatMap((x) => others.filter((o) => o.id === x)) : others.slice(0, 3)
  const reserve = () => { dispatch({ type: 'add', itemId: id }); navigate('/reservation') }

  return (
    <>
      <Crumbs back="/catalog" backLabel="Back to results" trail={['Explore Equipment', item.category, item.name]} />
      <div role="status">
        {added && (
          <div className="card toast"><span className="round dark"><Icon name="check" /></span>
            <span className="grow"><b className="t-strong">Added to your reservation</b><br /><span className="t-caption muted">{item.name} · {totals(state).short ? `${credits(totals(state).short)} over your balance` : `${credits(totals(state).left)} left`}</span></span>
            <Link className="link t-small-strong" to="/reservation">View reservation</Link></div>
        )}
      </div>
      <div className="details">
        <div className="gallery">
          <Photo item={item} index={shown} className="main-photo" />
          {item.photos.length > 0 && (
            <div className="row thumbs">{item.photos.map((p, i) => (
              <button key={p.slice(0, 80) + i} type="button" aria-label={`Photo ${i + 1} of ${item.photos.length}`} aria-pressed={i === shown} onClick={() => setShown(i)}><img src={p} alt="" /></button>
            ))}</div>
          )}
          <p className="row t-caption-strong muted" style={{ gap: 6 }}><Icon name="camera" size={14} />{item.photos.length ? 'Actual item from' : 'At'} {item.branch}</p>
          {picks.length > 0 && (
            <section className="also"><h2 className="t-small-heading">You might also need</h2>
              <div className="also-grid">{picks.map((o) => (
                <Link key={o.id} to={`/item/${o.id}`} className="card"><Photo item={o} /><span><b className="t-small-strong">{o.name}</b><small className="t-caption muted">{credits(o.cost)}</small></span></Link>
              ))}</div></section>
          )}
        </div>
        <div className="info">
          <Eyebrow>{item.category}</Eyebrow>
          <h1 className="t-item">{item.name}</h1>
          <div className="row tags">{free && !here ? <Tag>At {item.branch}</Tag> : <Tag tone={free ? 'available' : 'damaged'}>{free ? 'Available' : unavailableLabel(planned)}</Tag>}<Tag>{conditionLabel(item.condition)}</Tag></div>
          <p className="muted">{item.description}</p>
          {item.availableUntil && !ended && <p className="t-small muted">Lent by its owner. You can borrow it until {day(item.availableUntil)}.</p>}
          <div className="pair">
            <section className="card pad">
              <h2 className="t-section">Item Condition</h2>
              <p className="t-value action" style={{ marginTop: 14 }}>{SIGNS[item.condition]}</p>
              <div className="scale" role="img" aria-label={`Condition: ${item.condition}, on a scale of ${CONDITIONS.length}`}>
                {SCALE.map((c, i) => <span key={c} className={i <= level ? 'full' : ''}><i /><small className={i === level ? 't-caption-strong' : 't-caption muted'}>{c === 'Like New' ? 'Like new' : c}</small></span>)}
              </div>
              <ul className="points">{item.points.map((p) => <li key={p.text}><i className={p.ok ? 'yes' : 'info'}>{p.ok ? <Icon name="check" size={14} /> : 'i'}</i>{p.text}</li>)}</ul>
            </section>
            <section className="card pad usage">
              <h2 className="t-section">Usage History</h2>
              <dl>
                <div><dt className="t-caption muted">Borrowed</dt><dd className="t-value">{plural(item.times, 'time')}</dd></div>
                <div><dt className="t-caption muted">Last inspected</dt><dd className="t-value">{long(item.lastInspected)}</dd></div>
                <div><dt className="t-caption muted">Last returned</dt><dd className="t-value">{item.lastReturned ? long(item.lastReturned) : 'Not borrowed yet'}</dd></div>
              </dl>
            </section>
          </div>
          <section className="card pad availability">
            <div className="between">
              <h2 className="t-section">Availability</h2>
              <p className={`row t-strong ${free ? 'tone-available action' : 'tone-damaged bad'}`}><i className="dot" />{free && !here ? `Available at ${item.branch}` : planned ? `${free ? 'Available' : 'Unavailable'} for your selected dates` : free ? 'Available today' : 'Unavailable right now'}</p>
            </div>
            <div className="boxes">
              <Box icon="calendar" label="Selected dates" value={planned ? range(plan.from!, plan.to!) : 'Not chosen yet'} edit={planned ? { to: edit, label: 'Edit dates' } : undefined} />
              <Box icon="pin" label="Pickup location" value={planned ? plan.pickup! : 'Not chosen yet'} edit={planned ? { to: edit, label: 'Edit pickup location' } : undefined} />
              <Box icon="coin" label="Borrowing cost" value={credits(item.cost)} />
              <Box icon="lock" label="Held until return" value={credits(item.hold)} />
            </div>
            <p className="t-caption muted hint"><Icon name="info" size={14} />
              {ended ? <span>This item has gone back to its owner.</span> : free && !here ? <span>You collect this item at {item.branch}. You chose {plan.pickup}.</span> : free ? <span>Uses {now} of your {credits(state.credits)} now. {item.hold} come back after inspection. &nbsp;<button type="button" className="link t-caption-strong" aria-expanded={explain} onClick={() => setExplain(!explain)}>How holds work</button></span>
                : state.notify.includes(id) || !next ? <span>{next ? `Next available: ${day(next)}` : item.availableUntil ? `It goes back to its owner after ${day(item.availableUntil)}. Try shorter or earlier dates.` : 'We don’t have a return date for this item yet.'}</span>
                  : <span>Next available: {day(next)}. Change your dates, or we can tell you when it’s free.</span>}
            </p>
            {free && here && explain && <p className="explain t-small">Held credits are a deposit. We set aside {credits(item.hold)} when you confirm, and staff release them after they inspect the returned item. Only the borrowing cost of {credits(item.cost)} is spent.</p>}
            {ended || (!free && !next && item.availableUntil) ? <div className="row actions"><Button size="large" look="secondary" onClick={() => navigate('/catalog')}>See other equipment</Button></div> : !free ? (state.notify.includes(id) ? (
              <><p className="done-row t-strong" role="status"><Icon name="check" />Done. We’ll email you when the {item.noun} {item.noun.endsWith('s') ? 'are' : 'is'} available.</p>
                <p className="t-small muted" style={{ marginTop: 12 }}>Need it sooner? Call Central Library, open until 19:00: &nbsp;<a className="t-small-strong action" href={`tel:${PHONE}`}>{PHONE}</a></p></>
            ) : (
              <div className="row actions"><Button size="large" onClick={() => dispatch({ type: 'notify', itemId: id })}>Notify me when available<Icon name="bell" /></Button>
                <p className="t-small muted">Or call Central Library, open until 19:00<br /><a className="t-strong action" href={`tel:${PHONE}`}>{PHONE}</a></p></div>
            )) : !here ? (
              <div className="row actions"><Button size="large" onClick={() => dispatch({ type: 'setPlan', plan: { pickup: item.branch, ...((!plan.dropoff || plan.dropoff === plan.pickup) && { dropoff: item.branch }) } })}>Pick up at {item.branch}<Icon name="pin" /></Button></div>
            ) : !planned ? (
              <div className="row actions"><Button size="large" onClick={() => navigate(edit)}>Choose dates and location<Icon name="calendar" /></Button></div>
            ) : (
              <div className="row actions">
                <Button size="large" disabled={inCart} onClick={() => { dispatch({ type: 'add', itemId: id }); setAdded(true) }}>{inCart ? 'Added to Reservation' : 'Add to Reservation'}<Icon name={inCart ? 'check' : 'bag'} /></Button>
                <Button size="large" look="secondary" onClick={reserve}>Reserve Now</Button>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  )
}

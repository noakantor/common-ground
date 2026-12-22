import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { day, daysBetween, plural, range } from '../domain/dates'
import { lastReturnDate, validDates } from '../domain/rules'
import { BRANCHES, CATEGORIES, type Branch, type Category } from '../domain/types'
import { useStore } from '../store'
import { Calendar } from '../ui/Calendar'
import { Button, Switch } from '../ui/controls'
import { Stepper } from '../ui/feedback'
import { Icon } from '../ui/Icon'
import { usePopover } from '../ui/usePopover'
import { Intro } from './Layout'

const PHOTO: Record<Category, string> = {
  'Home & DIY': 'cat-home', 'Garden & Outdoor': 'cat-garden', 'Camping & Travel': 'cat-camping', 'Hosting & Events': 'cat-hosting',
  'Sports & Fitness': 'cat-sports', 'Kids & Family': 'cat-kids', 'Kitchen & Baking': 'cat-kitchen', 'Arts & Crafts': 'cat-arts',
}
const ORDER: Category[] = [...CATEGORIES]

function Side({ step }: { step: 1 | 2 }) {
  const { category } = useStore().state.plan
  return (
    <aside className="side">
      <Stepper current={step} steps={[
        { title: 'Your Needs', text: step === 1 ? 'What you want to borrow' : category ?? 'All equipment', change: '/' },
        { title: 'Dates & Location', text: 'When and where you need it' },
        { title: 'Results', text: 'Equipment that fits your plans' },
      ]} />
      <div className="tip">
        <p className="row t-strong"><Icon name="gift" size={16} />Got equipment to share?</p>
        <p className="t-small">Donate it or lend it to the community.</p>
        <Link className="link t-small-strong" to="/contribute/1">Contribute Equipment</Link>
      </div>
    </aside>
  )
}

export function Needs() {
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const browseAll = () => {
    dispatch({ type: 'setPlan', plan: { category: undefined, ...(!state.cart.length && { from: undefined, to: undefined, pickup: undefined, dropoff: undefined }) } })
    navigate('/catalog')
  }
  return (
    <>
      <Intro label="Equipment search" title="What are you looking for?" text="Tell us a little about your plans so we can find the right equipment for you." />
      <div className="wizard">
        <Side step={1} />
        <section className="card card-raised form">
          <div className="form-body">
            <h2 className="t-section">Choose a category</h2>
            <p className="muted" id="pick">Pick the best match for what you’re planning.</p>
            <div className="categories" role="radiogroup" aria-labelledby="pick">
              {ORDER.map((c) => (
                <label key={c} className="category">
                  <input type="radio" name="category" className="sr" checked={state.plan.category === c} onChange={() => dispatch({ type: 'setPlan', plan: { category: c } })} />
                  <img src={`${import.meta.env.BASE_URL}photos/${PHOTO[c]}.jpg`} alt="" />
                  <span><b className="t-caption-strong">{c}</b><i className="tick"><Icon name="check" size={12} /></i></span>
                </label>
              ))}
            </div>
          </div>
          <div className="form-actions">
            <button type="button" className="link" onClick={browseAll}>Browse all equipment</button>
            <Button disabled={!state.plan.category} onClick={() => navigate('/dates')}>Continue<Icon name="arrow" /></Button>
          </div>
        </section>
      </div>
    </>
  )
}

export function BranchChoices({ name, value, onChange, label }: { name: string; value?: Branch; onChange: (b: Branch) => void; label: string }) {
  return (
    <fieldset>
      <legend className="field-label">{label}</legend>
      <div className="branches">
        {BRANCHES.map((b, i) => (
          <label key={b} className="branch">
            <input type="radio" name={name} className="sr" checked={value === b} onChange={() => onChange(b)} />
            <span className="grow"><b className="t-strong">{b}</b><small className="t-caption muted">{i ? 'Neighborhood branch' : 'Main branch'}</small></span>
            <i className="tick"><Icon name="check" size={12} /></i>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Only addresses inside this site are accepted, so a link can't send people elsewhere. */
const safeBack = (to: string | null) => (to && /^\/(item\/|reservation$|catalog)/.test(to) ? to : null)

export function Dates() {
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const back = safeBack(useSearchParams()[0].get('back'))
  // Editing an existing plan is only applied by Save, so Cancel leaves it alone.
  const [edited, setEdited] = useState(state.plan)
  const plan = back ? edited : state.plan
  const { open, setOpen, close, ref } = usePopover<HTMLDivElement>()
  const [editing, setEditing] = useState<'from' | 'to'>('from')
  const [elsewhere, setElsewhere] = useState(!!plan.dropoff && plan.dropoff !== plan.pickup)
  if (!plan.category && !back) return <Navigate to="/" replace />

  const set = (p: Partial<typeof plan>) => (back ? setEdited({ ...plan, ...p }) : dispatch({ type: 'setPlan', plan: p }))
  const save = () => { if (back) dispatch({ type: 'setPlan', plan: edited }); navigate(back ?? '/catalog') }
  const pick = (d: string) => {
    if (editing === 'to' && plan.from && d > plan.from) { set({ to: d }); setEditing('from') }
    else { set({ from: d, to: undefined }); setEditing('to') }
  }
  const field = (which: 'from' | 'to', label: string) => (
    <div className="field">
      <span className="field-label" id={`${which}-l`}>{label}</span>
      <button type="button" className="control soft" aria-expanded={open && editing === which} aria-haspopup="dialog" aria-labelledby={`${which}-l ${which}-v`}
        onClick={() => { setOpen(!(open && editing === which)); setEditing(which) }}>
        <Icon name="calendar" size={16} />
        <span id={`${which}-v`} className={plan[which] ? '' : 'placeholder'}>{plan[which] ? day(plan[which]!) : 'Select a date'}</span>
      </button>
    </div>
  )
  const ready = validDates({ ...state, plan }) && !!plan.pickup && (!elsewhere || !!plan.dropoff)
  return (
    <>
      <Intro label="Equipment search" title="When and where do you need it?" text="Choose your dates and a pickup location so we can check what’s available." />
      <div className="wizard">
        <Side step={2} />
        <section className="card card-raised form">
          <div className="form-body stack">
            <div>
              <h2 className="t-section">Dates &amp; location</h2>
              <p className="muted">Choose how long you need it and where you’d like to collect it.</p>
            </div>
            <div className="two" ref={ref} style={{ position: 'relative' }}>
              {field('from', 'Pick-up date')}
              {field('to', 'Return date')}
              {open && (
                <Calendar className="calendar-pop dates-pop" label="Borrowing dates" from={plan.from} to={plan.to} min={state.day} max={lastReturnDate(state)} onPick={pick}
                  footer={<>
                    <span>{plan.from && plan.to ? `${range(plan.from, plan.to)} · ${plural(daysBetween(plan.from, plan.to), 'day')}` : plan.from ? 'Now choose a return date' : 'Choose a pick-up date'}</span>
                    <Button size="small" onClick={close}>Done</Button>
                  </>} />
              )}
            </div>
            <BranchChoices name="pickup" label="Pick-up location" value={plan.pickup} onChange={(b) => set(elsewhere ? { pickup: b } : { pickup: b, dropoff: b })} />
            <Switch checked={elsewhere} onChange={(on) => { setElsewhere(on); set({ dropoff: on ? undefined : plan.pickup }) }}>Return to a different location</Switch>
            {elsewhere && <BranchChoices name="dropoff" label="Return location" value={plan.dropoff} onChange={(b) => set({ dropoff: b })} />}
          </div>
          <div className="form-actions">
            {back ? <Link className="link" to={back}>Cancel</Link> : <Link className="link" to="/">Back to categories</Link>}
            <Button disabled={!ready} onClick={save}>{back ? 'Save' : 'See results'}<Icon name="arrow" /></Button>
          </div>
        </section>
      </div>
    </>
  )
}

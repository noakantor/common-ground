import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { addDays, credits, day, long } from '../domain/dates'
import { nextContributionNumber, reward } from '../domain/rules'
import { CATEGORIES, CONDITIONS, type ContributionDraft } from '../domain/types'
import { useStore } from '../store'
import { Button, ButtonLink, conditionLabel, CONTRIBUTION_STATUS, Options, Tag } from '../ui/controls'
import { DoneMark, Message, Photo, SmallNote, Stepper } from '../ui/feedback'
import { DateField, SelectField, TextArea, TextField } from '../ui/fields'
import { Icon } from '../ui/Icon'
import { PhotoUpload } from '../ui/PhotoUpload'
import { Intro, NotFound } from './Layout'
import { BranchChoices } from './Search'

const PAGES = [
  ['Share something you own', 'Give your equipment a second life and earn credits for borrowing.'],
  ['Tell us about your item', 'Clear details help staff approve it faster.'],
  ['Bring it to a branch', 'Staff will check your item when you drop it off.'],
  ['Review your contribution', 'Check the details, then send it to staff.'],
]
const missing = (d: ContributionDraft) => ({
  name: d.name.trim() ? '' : 'Please enter a name.', category: d.category ? '' : 'Please select a category.',
  condition: d.condition ? '' : 'Please choose a condition.', photos: d.photos.length ? '' : 'Please add at least one photo.',
})
const kindLabel = (kind?: string) => (kind === 'lend' ? 'Lending' : 'Donation')

export function Contribute() {
  const step = Number(useParams().step)
  const { state, dispatch } = useStore()
  const { draft } = state
  const navigate = useNavigate()
  const [tried, setTried] = useState(false)
  // Send sits where Continue was, so a double tap must not reach it.
  const [settled, setSettled] = useState(0)
  useEffect(() => { const timer = setTimeout(() => setSettled(step), 600); return () => clearTimeout(timer) }, [step])
  const tooSoon = step === 4 && settled !== 4
  const errors = missing(draft)
  const detailsDone = !Object.values(errors).some(Boolean)
  const dropDone = !!draft.branch && !!draft.dropDate && draft.dropDate >= state.day && (draft.kind === 'donate' || (!!draft.until && draft.until > draft.dropDate))
  const reachable = !draft.kind ? 1 : !detailsDone ? 2 : !dropDone ? 3 : 4
  if (![1, 2, 3, 4].includes(step)) return <NotFound />
  if (step > reachable) return <Navigate to={`/contribute/${reachable}`} replace />

  const set = (d: Partial<ContributionDraft>) => dispatch({ type: 'draft', draft: d })
  const show = tried ? errors : { name: '', category: '', condition: '', photos: '' }
  const go = (n: number) => { setTried(false); navigate(`/contribute/${n}`) }
  const next = () => {
    if (tooSoon) return
    if (step === 2 && !detailsDone) return setTried(true)
    if (step < 4) return go(step + 1)
    const number = nextContributionNumber(state)
    dispatch({ type: 'sendContribution', draft })
    navigate(`/contribute/sent/${number.slice(1)}`, { replace: true })
  }
  const earn = credits(reward(draft.kind))
  const heading = [['Donate or lend?', 'You can choose differently for each item.'], ['Item details', 'Fields marked “optional” can be left empty.'],
    ['Drop-off', 'Choose where and when you’ll bring it.'], ['Your contribution', 'You can still go back and change anything.']][step - 1]

  return (
    <>
      <Intro label="Contribute equipment" title={PAGES[step - 1][0]} text={PAGES[step - 1][1]} />
      <div className="wizard">
        <aside className="side">
          <Stepper current={step} steps={[{ title: 'Donate or Lend', text: 'How you want to share' }, { title: 'Your Item', text: 'Details and photos' }, { title: 'Drop-off', text: 'Where and when' }, { title: 'Review', text: 'Check and send' }]} />
          <div className="tip"><p className="row t-strong"><Icon name="gift" size={16} />Earn credits</p><p className="t-small">Donating earns 15 credits and lending earns 5. You get them once staff approve your item.</p></div>
        </aside>
        <section className="card card-raised form">
          <div className="form-body stack">
            <div><h2 className="t-section">{heading[0]}</h2><p className="muted">{heading[1]}</p></div>
            {step === 1 && (
              <div className="two" role="radiogroup" aria-label="Donate or lend">
                {([['donate', 'Donate it', 'Give it to the community for good.'], ['lend', 'Lend it', 'Share it for a while, then get it back.']] as const).map(([kind, title, text]) => (
                  <label key={kind} className="branch kind"><input type="radio" className="sr" name="kind" checked={draft.kind === kind} onChange={() => set({ kind })} />
                    <span className="grow"><b className="t-small-heading">{title}</b><span className="muted">{text}</span><b className="t-strong action">Earn {credits(reward(kind))}</b></span><span className="ring" /></label>
                ))}
              </div>
            )}
            {step === 2 && (
              <>
                <div className="two">
                  <TextField label="Item name" placeholder="For example, cordless drill" maxLength={60} value={draft.name} error={show.name} onChange={(e) => set({ name: e.target.value })} />
                  <SelectField label="Category" placeholder="Select a category" options={CATEGORIES.map((c) => ({ value: c, label: c }))} value={draft.category} error={show.category} onChange={(category) => set({ category })} />
                </div>
                <div><p className="field-label" style={{ marginBottom: 8 }}>Condition</p><Options label="Condition" name="condition" options={CONDITIONS} value={draft.condition} error={show.condition} onChange={(condition) => set({ condition })} /></div>
                <TextArea label="Description (optional)" placeholder="Size, what’s included, or anything people should know" maxLength={400} value={draft.description} onChange={(e) => set({ description: e.target.value })} />
                <div><p className="field-label" style={{ marginBottom: 8 }}>Photos</p>
                  <div className="photo-row">
                    {draft.photos.map((p, i) => <span key={p.slice(-40) + i} className="photo upload-photo"><img src={p} alt={`Photo ${i + 1}`} /><button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => set({ photos: draft.photos.filter((_, n) => n !== i) })}><Icon name="close" size={14} /></button></span>)}
                    <PhotoUpload className={draft.photos.length ? 'another' : 'first'} title={draft.photos.length ? 'Add another photo' : 'Add at least one photo'} hint="Drag here or browse files" error={!!show.photos} onAdd={(added) => dispatch({ type: 'addPhotos', photos: added.map((a) => a.url) })} />
                  </div>
                  {show.photos && <p className="error" role="alert" style={{ marginTop: 6 }}>{show.photos}</p>}</div>
              </>
            )}
            {step === 3 && (
              <>
                <BranchChoices name="drop-branch" label="Drop-off location" value={draft.branch} onChange={(branch) => set({ branch })} />
                <div className="two">
                  <DateField label="Drop-off date" value={draft.dropDate} min={state.day} max={addDays(state.day, 60)} onChange={(dropDate) => set({ dropDate, ...(draft.until && draft.until <= dropDate && { until: undefined }) })} />
                  {draft.kind === 'lend' && <DateField label="Available to borrow until" value={draft.until} min={addDays(draft.dropDate ?? state.day, 1)} max={addDays(state.day, 730)} onChange={(until) => set({ until })} />}
                </div>
                {draft.kind === 'lend' && <Message kind="note" icon="info">You can collect it from the same branch after this date.</Message>}
              </>
            )}
            {step === 4 && (
              <>
                <div className="item-row review-row"><Photo item={draft} /><div className="grow"><h3 className="t-small-heading">{draft.name}</h3><p className="muted">{draft.category} · {conditionLabel(draft.condition!)}</p><p className="muted break">{draft.description}</p></div><Link className="link" to="/contribute/2">Edit</Link></div>
                <hr className="divider" />
                <dl className="three"><div><dt className="t-caption muted">Type</dt><dd className="t-value">{kindLabel(draft.kind)}{draft.kind === 'lend' && `, until ${long(draft.until!)}`}</dd></div>
                  <div><dt className="t-caption muted">Drop-off location</dt><dd className="t-value">{draft.branch}</dd></div><div><dt className="t-caption muted">Drop-off date</dt><dd className="t-value">{long(draft.dropDate!)}</dd></div></dl>
                <Message>You’ll earn {earn} once staff check and approve your item.</Message>
              </>
            )}
          </div>
          <div className="form-actions">
            {step === 1 ? <Link className="link" to="/">Cancel</Link> : <button type="button" className="link" onClick={() => go(step - 1)}>Back</button>}
            <Button disabled={(step === 1 && !draft.kind) || (step === 3 && !dropDone)} aria-disabled={tooSoon || undefined} onClick={next}>{step === 4 ? 'Send contribution' : <>Continue<Icon name="arrow" /></>}</Button>
          </div>
        </section>
      </div>
    </>
  )
}

export function Sent() {
  const { number } = useParams()
  const c = useStore().state.contributions.find((x) => x.mine && x.number === `#${number}`)
  if (!c) return <NotFound />
  const waiting = c.status === 'toReview'
  const [tone, label] = CONTRIBUTION_STATUS[c.status]
  return (
    <>
      <div className="done-top">{c.status !== 'notAccepted' && <DoneMark />}
        <Intro label={waiting ? 'Contribution sent' : 'Contribution'} title={waiting ? 'Thanks for sharing' : c.status === 'approved' ? 'It’s in the catalog' : 'We couldn’t accept this item'}
          text={waiting ? 'Bring your item to the branch. Staff will check it when you drop it off.' : c.status === 'approved' ? 'Staff approved your item, and other people can borrow it now.' : `You can collect it from ${c.branch}.`} /></div>
      <div className="split">
        <div className="col" style={{ gap: 16 }}>
          <section className="card pad-l"><h2 className="t-section">Your Item</h2><ul className="item-rows"><li className="item-row"><Photo item={c} /><div className="grow"><h3 className="t-value">{c.name}</h3>
            <p className="row t-small muted wrap"><Tag>{conditionLabel(c.condition)}</Tag>{c.category} · {kindLabel(c.kind)}</p></div></li></ul></section>
          <section className="card pad-l"><h2 className="t-section">Drop-off</h2><dl className="period single">
            <div className="row detail"><span className="round"><Icon name="calendar" size={16} /></span><div><dt className="t-caption muted">Drop-off date</dt><dd className="t-value">{long(c.dropDate)}</dd></div></div>
            <div className="row detail"><span className="round"><Icon name="pin" size={16} /></span><div><dt className="t-caption muted">Drop-off location</dt><dd className="t-value">{c.branch}</dd></div></div></dl></section>
        </div>
        <aside className="card card-raised summary-card">
          <div className="between"><h2 className="t-section">Summary</h2><Tag tone={tone}>{label}</Tag></div>
          <dl className="lines"><div className="between"><dt className="muted">Contribution number</dt><dd className="t-strong">{c.number}</dd></div><div className="between"><dt className="muted">Type</dt><dd className="t-strong">{kindLabel(c.kind)}</dd></div>
            {c.until && <div className="between"><dt className="muted">Available until</dt><dd className="t-strong">{long(c.until)}</dd></div>}</dl>
          <hr className="divider" />
          <div className="between"><span className="t-small-heading">{waiting ? 'You’ll earn' : 'You earned'}</span><b className="t-num-m action">{credits(c.status === 'notAccepted' ? 0 : reward(c.kind))}</b></div>
          <ButtonLink size="large" block className="main-action" to="/borrowings">Go to My Borrowings</ButtonLink>
          {waiting ? <SmallNote>You get the credits once staff approve your item.</SmallNote> : c.status === 'notAccepted' ? <SmallNote error>{c.reason}.{c.message && ` “${c.message}”`}</SmallNote> : c.until ? <SmallNote>You get it back after {day(c.until)}.</SmallNote> : null}
        </aside>
      </div>
    </>
  )
}

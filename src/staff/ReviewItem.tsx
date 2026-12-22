import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { credits, day, long } from '../domain/dates'
import { firstName } from '../domain/reducer'
import { reward } from '../domain/rules'
import { CONDITIONS, type Condition, type Contribution } from '../domain/types'
import { useStore } from '../store'
import { Button, Checkbox, CONTRIBUTION_STATUS, Options, Radio, Tag } from '../ui/controls'
import { Fact, Message, Photo } from '../ui/feedback'
import { SelectField, TextArea } from '../ui/fields'
import { Modal } from '../ui/Modal'
import { ActionBar, Head, Letter, StaffNotFound } from './Layout'

const CHECKS = ['Works and is safe to use', 'Clean', 'All parts included', 'Matches the photos']
const REASONS = ['Broken or unsafe', 'Missing parts', 'We already have enough of these', 'Not suitable for the library']
const choices = (list: number[]) => list.map((n) => ({ value: String(n), label: credits(n) }))

export function ReviewItem() {
  const { number } = useParams()
  const c = useStore().state.contributions.find((x) => x.number === `#${number}`)
  return c ? <Review key={c.number} c={c} /> : <StaffNotFound />
}

function Review({ c }: { c: Contribution }) {
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const [condition, setCondition] = useState<Condition>()
  const [checks, setChecks] = useState<string[]>([])
  const [cost, setCost] = useState('')
  const [hold, setHold] = useState('')
  const [description, setDescription] = useState(c.description)
  const [asking, setAsking] = useState(false)
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState('')
  const handled = c.status !== 'toReview'
  const early = !handled && c.dropDate > state.day
  const name = firstName(c.owner)
  const [tone, label] = CONTRIBUTION_STATUS[c.status]
  const leave = () => navigate('/staff/new-items')
  const approve = () => { dispatch({ type: 'approve', number: c.number, condition: condition!, checks: checks.length, cost: Number(cost), hold: Number(hold), description }); leave() }
  const reject = () => { dispatch({ type: 'reject', number: c.number, reason, message }); leave() }
  const earned = credits(reward(c.kind))
  return (
    <>
      <Head crumbs={[{ to: '/staff/new-items', label: 'New Items' }, handled ? c.number : { to: '/staff/new-items', label: c.number }, ...(handled ? [] : ['Review'])]} title={handled ? 'New Item Details' : 'Review New Item'} tag={handled && <Tag large tone={tone}>{label}</Tag>} text={handled ? undefined : 'Check the item when it’s dropped off, then decide.'} />
      <dl className="card strip"><Fact label="Item">{c.name}</Fact><Fact label="Category">{c.category}</Fact><Fact label="Type">{c.until ? `Lending until ${day(c.until)}` : 'Donation'}</Fact><Fact label="From">{c.owner}</Fact><Fact label="Drop-off date">{long(c.dropDate)}</Fact></dl>
      <div className="check-grid">
        {handled || early ? (
          <section className="card pad decided"><h2 className="t-section gap-b">{early ? 'Not dropped off yet' : c.status === 'approved' ? 'Approved' : 'Not accepted'}</h2>
            <p className="muted">{early ? `${name} will bring it on ${day(c.dropDate)}. You can review it then.` : c.status === 'approved' ? `It joined the library, and ${earned} were given to ${c.owner}.` : `${c.reason}. No credits were given.`}</p>
            {c.message && <p className="muted break">Message: {c.message}</p>}{c.cost && <p className="muted">Costs {credits(c.cost)} to borrow, with {credits(c.hold!)} held until return.</p>}</section>
        ) : (
          <>
            <section className="card pad"><Letter letter="A">Check the Item</Letter><p className="field-label">Overall condition</p>
              <Options className="tight" label="Overall condition" name="overall" options={CONDITIONS} value={condition} onChange={setCondition} />
              <p className="field-label" style={{ marginTop: 12 }}>Tick everything that’s OK</p>
              <div className="ticks">{CHECKS.map((x) => <Checkbox key={x} className="option option-check" checked={checks.includes(x)} onChange={(on) => setChecks(on ? [...checks, x] : checks.filter((y) => y !== x))}>{x}</Checkbox>)}</div></section>
            <section className="card pad"><Letter letter="B">Credits</Letter><div className="col" style={{ gap: 12 }}>
              <SelectField label="Borrowing cost" placeholder="Select" options={choices([1, 2, 3, 4, 5])} value={cost} onChange={setCost} /><SelectField label="Held until return" placeholder="Select" options={choices([3, 5, 8, 10, 15])} value={hold} onChange={setHold} /></div></section>
          </>
        )}
        <aside className="card pad reference"><h2 className="t-section">From the Owner</h2><Photo item={c} /><dl><Fact label="Condition"><Tag>{c.condition}</Tag></Fact><Fact label="Drop-off location">{c.branch}</Fact></dl></aside>
        <section className="card pad damage"><Letter letter="C">Catalog Description</Letter>
          {handled || early ? <p className="break">{c.description || 'No description.'}</p> : <TextArea label="Written by the owner. You can edit it." maxLength={400} value={description} onChange={(e) => setDescription(e.target.value)} />}</section>
      </div>
      <div className="bottom">
        {!handled && <Message>{earned} will be given to {c.owner} when you approve.</Message>}
        <ActionBar back="/staff/new-items" backLabel="Back to New Items">{!handled && !early && <><Button look="secondary" onClick={() => setAsking(true)}>Don’t Accept</Button><Button disabled={!condition || checks.length < 4 || !cost || !hold} onClick={approve}>Approve Item</Button></>}</ActionBar>
      </div>
      {asking && (
        <Modal title="Why can’t we accept this item?" width={500} onClose={() => setAsking(false)}>
          <h2 className="t-section">Why can’t we accept this item?</h2><p className="muted" style={{ margin: '2px 0 18px' }}>{name} will see your reason and can collect the item. No credits are given.</p>
          <div className="col" style={{ gap: 8 }} role="radiogroup" aria-label="Reason">{REASONS.map((r) => <Radio key={r} name="why" className="option" checked={reason === r} onChange={() => setReason(r)}>{r}</Radio>)}</div>
          <div style={{ margin: '18px 0' }}><TextArea label={`Message to ${name} (optional)`} placeholder="Add a short explanation" maxLength={400} value={message} onChange={(e) => setMessage(e.target.value)} /></div>
          <div className="row modal-actions"><Button look="secondary" onClick={() => setAsking(false)}>Cancel</Button><Button disabled={!reason} onClick={reject}>Don’t Accept</Button></div>
        </Modal>
      )}
    </>
  )
}

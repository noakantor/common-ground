import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { credits, long } from '../domain/dates'
import { needsEmployee, suggestedStep } from '../domain/reducer'
import { itemOf } from '../domain/rules'
import { EMPLOYEES, type Inspection, type NextStep } from '../domain/types'
import { useStore } from '../store'
import { Button, Tag } from '../ui/controls'
import { Fact, Message, Photo } from '../ui/feedback'
import { Modal } from '../ui/Modal'
import { SelectField, TextArea } from '../ui/fields'
import { Icon, type IconName } from '../ui/Icon'
import { INSPECTION_CHECKS } from './Inspection'
import { ActionBar, Head, StaffNotFound } from './Layout'

const STEPS: { id: NextStep; icon: IconName; title: string; text: string }[] = [
  { id: 'repair', icon: 'wrench', title: 'Send for Repair', text: 'Item requires technical maintenance.' },
  { id: 'cleaning', icon: 'drop', title: 'Send for Cleaning', text: 'Item needs cleaning before the next loan.' },
  { id: 'inventory', icon: 'ready', title: 'Return to Available Inventory', text: 'Item is ready for another borrowing.' },
  { id: 'out', icon: 'ban', title: 'Mark as Out of Service', text: 'Item cannot currently be borrowed.' },
]
function noteFor(i: Inspection) {
  if (i.damage) return i.description
  const open = INSPECTION_CHECKS.filter((c) => !i.checks.includes(c))
  return `${open.length ? `Not ticked: ${open.map((c) => c.toLowerCase()).join('; ')}.` : 'Everything works.'} ${i.cleanliness === 'Clean' ? 'Item is clean.' : `Needs ${i.cleanliness!.toLowerCase()}.`}`
}

export function NextSteps() {
  const { loanId } = useParams()
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const [next, setNext] = useState<NextStep>()
  const [employee, setEmployee] = useState('')
  const [notes, setNotes] = useState('')
  const [tried, setTried] = useState(false)
  const [asking, setAsking] = useState(false)
  const l = state.loans.find((x) => x.id === loanId && x.inReturns && x.returnedOn)
  if (!l) return <StaffNotFound />
  const details = `/staff/returns/${l.id}`
  if (!['pendingInspection', 'damaged'].includes(l.status)) return <Navigate to={details} replace />
  if (!l.inspection) return <Navigate to={`${details}/inspect`} replace />
  const { inspection } = l
  const item = itemOf(state, l.itemId)!
  const required = needsEmployee(l)
  // The inspection decides the first choice, so a damaged item isn't sent back to the shelf by accident.
  const chosen = next ?? suggestedStep(inspection)
  const clash = chosen === 'inventory' && (inspection.damage ? `The inspection found damage: ${inspection.description.trim().replace(/\.?$/, '.')}`
    : inspection.cleanliness !== 'Clean' ? `The inspection says it needs ${inspection.cleanliness!.toLowerCase()}.` : '')
  const save = (sure = false) => {
    if (required && !employee) return setTried(true)
    if (clash && !sure) return setAsking(true)
    dispatch({ type: 'saveNext', loanId: l.id, next: chosen, employee, notes: notes.trim() })
    navigate('/staff/returns')
  }
  return (
    <>
      <Head crumbs={[{ to: '/staff/returns', label: 'Returns' }, { to: details, label: l.number }, 'Next steps']} title="Next Steps" tag={<span className="tag tag-large tone-available"><Icon name="check" size={14} />Inspection Completed</span>} />
      <div className="col staff-stack">
        <section className="card result"><Photo item={item} /><div className="grow"><p className="t-eyebrow muted">Inspection result</p>
          <dl><Fact label="Item">{item.name}</Fact><Fact label="Asset ID">{item.assetId}</Fact><Fact label="Overall condition"><Tag tone={inspection.condition === 'Damaged' ? 'damaged' : undefined}>{inspection.condition}</Tag></Fact><Fact label="Detected issue">{inspection.damage ? inspection.damageType : 'None'}</Fact>
            <div className="fact wide-fact"><dt className="t-caption muted">Additional note</dt><dd className="t-value break">{noteFor(inspection)}</dd></div><Fact label="Inspection completed by">Gali Cohen</Fact><Fact label="Date">{long(l.inspectedOn ?? l.returnedOn!)}</Fact></dl></div></section>
        <section className="card pad"><h2 className="t-section gap-b">What should happen to this item?</h2>
          <div className="next-cards" role="radiogroup" aria-label="What should happen to this item?">{STEPS.map((s) => (
            <label key={s.id} className="branch"><input type="radio" className="sr" name="next" checked={chosen === s.id} onChange={() => setNext(s.id)} /><span className="grow"><span className="round"><Icon name={s.icon} size={20} /></span><b className="t-value">{s.title}</b><span className="t-small muted">{s.text}</span></span><span className="ring" /></label>
          ))}</div></section>
        <section className="card pad"><h2 className="t-section gap-b">Responsibility and coordination</h2>
          <div className="coordination"><div className="col" style={{ gap: 10 }}>
            <div className="field"><span className="field-label">Assigned branch</span><p className="control readonly"><Icon name="pin" size={16} />{l.dropoff}</p></div>
            <SelectField label={required ? 'Assigned employee' : 'Assigned employee (optional)'} placeholder="Select employee" options={EMPLOYEES.map((e) => ({ value: e, label: e }))} value={employee} error={tried && required && !employee ? 'Please select an employee.' : undefined} onChange={setEmployee} /></div>
            <TextArea label="Internal notes" placeholder="Add instructions or additional information..." maxLength={400} value={notes} onChange={(e) => setNotes(e.target.value)} /></div></section>
      </div>
      <div className="bottom">
        <Message>{credits(l.hold).replace(' ', ' held ')} will be released to {l.borrower} when you save.</Message>
        <ActionBar back={l.status === 'damaged' ? '/staff/returns' : `${details}/inspect`} backLabel={l.status === 'damaged' ? 'Back to Returns' : 'Back to Inspection'}><Button onClick={() => save()}><Icon name="check" />Save and Update Status</Button></ActionBar>
      </div>
      {asking && (
        <Modal title="Return to available inventory?" width={480} onClose={() => setAsking(false)}>
          <h2 className="t-section">Return to available inventory?</h2>
          <p className="muted" style={{ margin: '4px 0 24px' }}>{clash} Borrowers will be able to reserve the {item.noun} right away.</p>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button look="secondary" onClick={() => setAsking(false)}>Go Back</Button>
            <Button onClick={() => save(true)}>Return to Inventory</Button>
          </div>
        </Modal>
      )}
    </>
  )
}

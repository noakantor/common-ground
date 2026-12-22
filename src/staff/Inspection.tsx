import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { long } from '../domain/dates'
import { inspectionReady } from '../domain/reducer'
import { itemOf } from '../domain/rules'
import type { Inspection, Loan } from '../domain/types'
import { useStore } from '../store'
import { Button, Checkbox, Options, Tag } from '../ui/controls'
import { Fact, Photo } from '../ui/feedback'
import { SelectField, TextArea } from '../ui/fields'
import { Icon } from '../ui/Icon'
import { PhotoUpload } from '../ui/PhotoUpload'
import { ActionBar, Head, Letter, StaffNotFound } from './Layout'

export const INSPECTION_CHECKS = ['Body and structure intact', 'All parts working', 'All accessories included', 'No tears, cracks or dents']
const DAMAGE = ['Broken part', 'Missing part', 'Tear, crack or dent', 'Doesn’t work', 'Stain', 'Other']
const EMPTY: Inspection = { checks: [], damage: false, damageType: '', description: '', photos: [] }

export function InspectionPage() {
  const { loanId } = useParams()
  const { state } = useStore()
  const l = state.loans.find((x) => x.id === loanId && x.inReturns && x.returnedOn)
  if (!l) return <StaffNotFound />
  if (l.status !== 'pendingInspection') return <Navigate to={`/staff/returns/${l.id}`} replace />
  return <Form key={l.id} loan={l} />
}

function Form({ loan }: { loan: Loan }) {
  const { state, dispatch, toast } = useStore()
  const navigate = useNavigate()
  const item = itemOf(state, loan.itemId)!
  const [form, setForm] = useState<Inspection>(loan.draft ?? EMPTY)
  const [tried, setTried] = useState(false)
  const set = (f: Partial<Inspection>) => setForm((old) => ({ ...old, ...f }))
  const complete = () => {
    if (!inspectionReady(form)) return setTried(true)
    dispatch({ type: 'completeInspection', loanId: loan.id, inspection: form })
    navigate(`/staff/returns/${loan.id}/next`)
  }
  const add = (photos: Inspection['photos']) => setForm((old) => ({ ...old, photos: [...old.photos, ...photos] }))
  return (
    <>
      <Head crumbs={[{ to: '/staff/returns', label: 'Returns' }, { to: `/staff/returns/${loan.id}`, label: loan.number }, 'Inspection']} title="Equipment Inspection" text="Document the physical condition of the returned item." />
      <dl className="card strip"><Fact label="Item">{item.name}</Fact><Fact label="Asset ID">{item.assetId}</Fact><Fact label="Reservation">{loan.number}</Fact><Fact label="Borrower">{loan.borrower}</Fact><Fact label="Return date">{long(loan.returnedOn!)}</Fact></dl>
      <div className="check-grid">
        <section className="card pad"><Letter letter="A">Physical Condition</Letter>
          <p className="field-label">Overall condition</p>
          <Options className="tight" label="Overall condition" name="overall" options={['Like New', 'Good', 'Fair', 'Damaged'] as const} value={form.condition} onChange={(condition) => set({ condition, ...(condition === 'Damaged' && { damage: true }) })} />
          <p className="field-label" style={{ marginTop: 12 }}>Tick everything that’s OK</p>
          <div className="ticks">{INSPECTION_CHECKS.map((c) => <Checkbox key={c} className="option option-check" checked={form.checks.includes(c)} onChange={(on) => set({ checks: on ? [...form.checks, c] : form.checks.filter((x) => x !== c) })}>{c}</Checkbox>)}</div></section>
        <section className="card pad"><Letter letter="B">Cleanliness</Letter><Options className="down" label="Cleanliness" name="cleanliness" options={['Clean', 'Light cleaning', 'Deep cleaning'] as const} value={form.cleanliness} onChange={(cleanliness) => set({ cleanliness })} /></section>
        <aside className="card pad reference"><h2 className="t-section">Inspection Reference</h2><Photo item={item} />
          <dl><Fact label="Previous condition"><Tag>{item.condition}</Tag></Fact><Fact label="Last inspection">{long(item.lastInspected)}</Fact></dl><div className="old-note"><p className="t-caption muted">Previous note</p><p>{item.note}</p></div></aside>
        <section className="card pad damage"><Letter letter="C">Damage Documentation</Letter>
          <Checkbox className="t-strong" checked={form.damage} disabled={form.condition === 'Damaged'} onChange={(damage) => set({ damage })}>Damage detected</Checkbox>
          {form.damage && (
            <div className="damage-grid">
              <div className="col" style={{ gap: 12 }}>
                <div className="up"><SelectField label="Damage type" placeholder="Select a damage type" options={DAMAGE.map((d) => ({ value: d, label: d }))} value={form.damageType} error={tried && !form.damageType ? 'Please select a damage type.' : undefined} onChange={(damageType) => set({ damageType })} /></div>
                <TextArea label="Description" placeholder="Describe the issue in detail..." maxLength={400} value={form.description} error={tried && !form.description.trim() ? 'Please describe the damage.' : undefined} onChange={(e) => set({ description: e.target.value })} />
              </div>
              {form.photos.length ? (
                <div className="card damage-photos">
                  {form.photos.map((p, i) => <div key={i}><img src={p.url} alt={p.name} /><p className="between t-small"><span className="grow break">{p.name}</span><button type="button" className="link" aria-label={`Remove ${p.name}`} onClick={() => set({ photos: form.photos.filter((_, n) => n !== i) })}>Remove</button></p></div>)}
                  <PhotoUpload className="as-link" title="Add another photo" hint="" onAdd={add} />
                </div>
              ) : <PhotoUpload big title="Upload photos of the damage" hint="Drag and drop, or browse files" onAdd={add} />}
            </div>
          )}
        </section>
      </div>
      <ActionBar back={`/staff/returns/${loan.id}`} backLabel="Back to Details">
        <Button look="secondary" onClick={() => { dispatch({ type: 'saveDraft', loanId: loan.id, inspection: form }); toast('Draft saved') }}>Save Draft</Button>
        <Button disabled={!form.condition || !form.cleanliness} onClick={complete}><Icon name="check" />Complete Inspection</Button>
      </ActionBar>
    </>
  )
}

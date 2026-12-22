import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Item } from '../domain/types'
import { Icon, type IconName } from './Icon'

export const PHONE = '03-555-0142'
export const Message = ({ kind = '', icon = 'coin', children }: { kind?: '' | 'note' | 'error-box' | 'warn'; icon?: IconName; children: ReactNode }) =>
  <div className={`message ${kind}`}><Icon name={icon} /><span>{children}</span></div>
export const SmallNote = ({ error, children }: { error?: boolean; children: ReactNode }) => (
  <div className={`message small ${error ? 'error-box' : 'note'}`}><span className="info-dot"><b className="t-caption-strong">i</b></span><span>{children}</span></div>
)
export const EmptyState = ({ icon, title, text, children }: { icon: IconName; title: string; text: string; children?: ReactNode }) => (
  <div className="card empty">
    <span className="round"><Icon name={icon} size={20} /></span>
    <h2 className="t-section">{title}</h2>
    <p className="muted">{text}</p>
    {children}
  </div>
)
export const ContactBox = ({ title = 'Prefer to talk to someone?' }: { title?: string }) => (
  <div className="card contact">
    <span className="round"><Icon name="phone" /></span>
    <div className="grow"><h2 className="t-value">{title}</h2><p className="t-small muted">Call Central Library. Open today until 19:00.</p></div>
    <a href={`tel:${PHONE}`}>{PHONE}</a>
  </div>
)
export function Stepper({ steps, current }: { steps: { title: string; text: string; change?: string }[]; current: number }) {
  return (
    <div className="steps">
      <p className="t-eyebrow muted">Step {current} of {steps.length}</p>
      <ol className="steps">
        {steps.map((s, i) => {
          const state = i + 1 === current ? 'current' : i + 1 < current ? 'done' : ''
          return (
            <li key={s.title} className={`step ${state}`} aria-current={state === 'current' ? 'step' : undefined}>
              <span className="n">{state === 'done' ? <Icon name="check" size={14} /> : i + 1}</span>
              <span className="grow"><strong>{s.title}</strong><small>{s.text}</small></span>
              {state === 'done' && s.change && <Link className="link t-caption-strong" to={s.change}>Change</Link>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
export const Photo = ({ item, className = '', index = 0 }: { item?: Pick<Item, 'name' | 'photos'>; className?: string; index?: number }) =>
  item?.photos[index]
    ? <span className={`photo ${className}`}><img src={item.photos[index]} alt={item.name} /></span>
    : <span className={`photo none ${className}`} role="img" aria-label={`${item?.name ?? 'Item'}, no photo`}><Icon name="box" size={28} /></span>
export const Fact = ({ label, children }: { label: string; children: ReactNode }) =>
  <div className="fact"><dt className="t-caption muted">{label}</dt><dd className="t-value">{children}</dd></div>
export const DoneMark = () => <span className="round dark done-mark"><Icon name="check" size={24} /></span>

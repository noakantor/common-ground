import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import type { LoanStatus, ContributionStatus, Item } from '../domain/types'
import { Icon } from './Icon'

type Look = { look?: 'primary' | 'secondary' | 'quiet'; size?: 'large' | 'small'; block?: boolean }
const classes = ({ look = 'primary', size, block }: Look, extra = '') =>
  ['btn', `btn-${look}`, size && `btn-${size}`, block && 'btn-block', extra].filter(Boolean).join(' ')

export const Button = ({ look, size, block, className, ...rest }: Look & ButtonHTMLAttributes<HTMLButtonElement>) =>
  <button type="button" className={classes({ look, size, block }, className)} {...rest} />
export const ButtonLink = ({ look, size, block, className, ...rest }: Look & LinkProps) =>
  <Link className={classes({ look, size, block }, className)} {...rest} />

export type Tone = 'available' | 'pending' | 'damaged' | 'cleaning' | 'repair'
export function Tag({ tone, dot = !!tone, large, children }: { tone?: Tone; dot?: boolean; large?: boolean; children: ReactNode }) {
  return <span className={`tag${tone ? ` tone-${tone}` : ''}${large ? ' tag-large' : ''}`}>{dot && <i />}{children}</span>
}
export const conditionLabel = (c: Item['condition']) => (c === 'Like New' ? 'Like new' : `${c} condition`)

export const LOAN_STATUS: Record<LoanStatus, [Tone, string]> = {
  upcoming: ['repair', 'Upcoming'], onLoan: ['available', 'Picked Up'], pendingInspection: ['pending', 'Pending Inspection'],
  awaitingCleaning: ['cleaning', 'Awaiting Cleaning'], inRepair: ['repair', 'In Repair'], damaged: ['damaged', 'Damaged'],
  completed: ['available', 'Completed'], cancelled: ['damaged', 'Cancelled'],
}
export const CONTRIBUTION_STATUS: Record<ContributionStatus, [Tone, string]> = {
  toReview: ['pending', 'To review'], approved: ['available', 'Approved'], notAccepted: ['damaged', 'Not accepted'],
}

type ChoiceProps = { checked: boolean; onChange: (on: boolean) => void; children: ReactNode; disabled?: boolean; className?: string }
export const Checkbox = ({ checked, onChange, children, disabled, className = '' }: ChoiceProps) => (
  <label className={`choice ${className}`}>
    <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    <span className="box"><Icon name="check" size={13} /></span>
    <span>{children}</span>
  </label>
)
export const Radio = ({ name, checked, onChange, children, disabled, className = '' }: Omit<ChoiceProps, 'onChange'> & { name: string; onChange: () => void }) => (
  <label className={`choice ${className}`}>
    <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onChange} />
    <span className="ring" />
    <span>{children}</span>
  </label>
)
export const Switch = ({ checked, onChange, children }: ChoiceProps) => (
  <label className="switch">
    <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span />
    {children}
  </label>
)

/** A row of boxed radio choices. */
export function Options<T extends string>({ label, name, options, value, onChange, error, className = '', disabled }: {
  label: string; name: string; options: readonly T[]; value?: T; onChange: (v: T) => void; error?: string; className?: string; disabled?: boolean
}) {
  return (
    <fieldset className={className} aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="sr">{label}</legend>
      <div className="options">
        {options.map((o) => (
          <Radio key={o} name={name} className="option" checked={value === o} disabled={disabled} onChange={() => onChange(o)}>{o}</Radio>
        ))}
      </div>
      {error && <p className="error" id={`${name}-error`}>{error}</p>}
    </fieldset>
  )
}

export function Tabs<T extends string>({ label, tabs, value, onChange }: { label: string; tabs: readonly { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {tabs.map((t) => <button key={t.id} type="button" aria-pressed={t.id === value} onClick={() => onChange(t.id)}>{t.label}</button>)}
    </div>
  )
}

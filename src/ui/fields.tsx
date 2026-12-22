import { useId, useState, type InputHTMLAttributes, type KeyboardEvent, type TextareaHTMLAttributes } from 'react'
import { long } from '../domain/dates'
import { Calendar } from './Calendar'
import { Icon } from './Icon'
import { usePopover } from './usePopover'

type Base = { label: string; error?: string; hideLabel?: boolean }

export function TextField({ label, error, hideLabel, ...rest }: Base & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <div className={`field${error ? ' invalid' : ''}`}>
      <label htmlFor={id} className={hideLabel ? 'sr' : undefined}>{label}</label>
      <div className="control"><input id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} {...rest} /></div>
      {error && <p className="error" id={`${id}-e`}>{error}</p>}
    </div>
  )
}

export function TextArea({ label, error, hideLabel, ...rest }: Base & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <div className={`field${error ? ' invalid' : ''}`}>
      <label htmlFor={id} className={hideLabel ? 'sr' : undefined}>{label}</label>
      <textarea id={id} className="control" aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} {...rest} />
      {error && <p className="error" id={`${id}-e`}>{error}</p>}
    </div>
  )
}

export function SelectField<T extends string>({ label, error, placeholder, options, value, onChange }: Base & {
  placeholder?: string; options: readonly { value: T; label: string }[]; value?: T; onChange: (v: T) => void
}) {
  const id = useId()
  const { open, setOpen, ref } = usePopover<HTMLDivElement>()
  const [active, setActive] = useState(0)
  const chosen = options.find((o) => o.value === value)
  const show = () => { setActive(Math.max(0, options.findIndex((o) => o.value === value))); setOpen(true) }
  const pick = (i: number) => { onChange(options[i].value); setOpen(false) }
  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (step) { e.preventDefault(); if (open) setActive((active + step + options.length) % options.length); else show() }
    else if (open && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(active) }
    else if (e.key === 'Tab') setOpen(false)
  }
  return (
    <div className={`field${error ? ' invalid' : ''}`} ref={ref}>
      <span className="field-label" id={`${id}-l`}>{label}</span>
      <button
        type="button" className="control" role="combobox" aria-expanded={open} aria-haspopup="listbox" aria-controls={`${id}-list`} aria-labelledby={`${id}-l ${id}-v`}
        aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKeyDown}
      >
        <span id={`${id}-v`} className={`grow${chosen ? '' : ' placeholder'}`}>{chosen?.label ?? placeholder}</span>
        <Icon name="chevron" size={16} />
      </button>
      {open && (
        <ul className="listbox" role="listbox" id={`${id}-list`} aria-labelledby={`${id}-l`}>
          {options.map((o, i) => (
            <li key={o.value} id={`${id}-${i}`} role="option" aria-selected={o.value === value} className={i === active ? 'active' : ''}
              onPointerMove={() => setActive(i)} onClick={() => pick(i)}>{o.label}</li>
          ))}
        </ul>
      )}
      {error && <p className="error" id={`${id}-e`}>{error}</p>}
    </div>
  )
}

export function DateField({ label, error, value, onChange, min, max }: Base & { value?: string; onChange: (d: string) => void; min: string; max: string }) {
  const id = useId()
  const { open, setOpen, close, ref } = usePopover<HTMLDivElement>()
  return (
    <div className={`field${error ? ' invalid' : ''}`} ref={ref}>
      <span className="field-label" id={`${id}-l`}>{label}</span>
      <button type="button" className="control" aria-expanded={open} aria-haspopup="dialog" aria-labelledby={`${id}-l ${id}-v`} onClick={() => setOpen(!open)}>
        <Icon name="calendar" size={16} />
        <span id={`${id}-v`} className={value ? '' : 'placeholder'}>{value ? long(value) : 'Select a date'}</span>
      </button>
      {open && <Calendar className="calendar-pop" label={label} from={value} min={min} max={max} onPick={(d) => { onChange(d); close() }} />}
      {error && <p className="error">{error}</p>}
    </div>
  )
}

export function SearchField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="control search">
      <Icon name="search" />
      <input type="search" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} />
      {value && <button type="button" aria-label="Clear search" onClick={() => onChange('')}><Icon name="close" size={16} /></button>}
    </div>
  )
}

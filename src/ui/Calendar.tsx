import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { addDays, addMonths, daysInMonth, long, monthLabel, monthOf, weekday } from '../domain/dates'
import { Icon } from './Icon'

/** One month at a time. Shows a single day, or a range when `to` is given. Arrow keys move between days. */
export function Calendar({ label, from, to, min, max, onPick, footer, className = '' }: {
  label: string; from?: string; to?: string; min: string; max: string; onPick: (day: string) => void; footer?: ReactNode; className?: string
}) {
  const inRange = (d: string) => d >= min && d <= max
  const [focus, setFocus] = useState(to ?? from ?? min)
  const [month, setMonth] = useState(monthOf(from ?? min))
  const grid = useRef<HTMLDivElement>(null)
  const moved = useRef(false)
  useEffect(() => {
    if (moved.current) grid.current?.querySelector<HTMLElement>(`[data-day="${focus}"]`)?.focus()
    moved.current = false
  }, [focus, month])

  const days = Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]
    if (!step) return
    e.preventDefault()
    const next = addDays(focus, step)
    if (!inRange(next)) return
    moved.current = true
    setFocus(next)
    setMonth(monthOf(next))
  }
  const tabStop = days.includes(focus) && inRange(focus) ? focus : days.find(inRange)
  return (
    <div className={`calendar ${className}`} role="group" aria-label={label}>
      <header>
        <button type="button" aria-label="Previous month" disabled={month <= monthOf(min)} onClick={() => setMonth(addMonths(month, -1))}><Icon name="back" size={16} /></button>
        <span aria-live="polite">{monthLabel(month)}</span>
        <button type="button" aria-label="Next month" disabled={month >= monthOf(max)} onClick={() => setMonth(addMonths(month, 1))}><Icon name="arrow" size={16} /></button>
      </header>
      <div className="week" ref={grid} onKeyDown={onKeyDown}>
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <span key={d} aria-hidden="true">{d}</span>)}
        {days.map((d, i) => {
          const end = d === from || d === to
          const between = !!from && !!to && d > from && d < to
          return (
            <button key={d} type="button" data-day={d} disabled={!inRange(d)} aria-label={long(d)} aria-pressed={end}
              tabIndex={d === tabStop ? 0 : -1} className={end ? 'end' : between ? 'between-days' : ''}
              style={i === 0 ? { gridColumnStart: weekday(d) + 1 } : undefined}
              onFocus={() => setFocus(d)} onClick={() => onPick(d)}>{i + 1}</button>
          )
        })}
      </div>
      {footer && <footer>{footer}</footer>}
    </div>
  )
}

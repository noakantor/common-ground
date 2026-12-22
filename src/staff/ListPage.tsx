import { useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { addDays, short, shortDay } from '../domain/dates'
import type { Flash } from '../domain/types'
import { useStore } from '../store'
import { Calendar } from '../ui/Calendar'
import { Button, Tabs, type Tone } from '../ui/controls'
import { SearchField } from '../ui/fields'
import { Icon } from '../ui/Icon'
import { usePopover } from '../ui/usePopover'

export interface Kpi { tone?: Tone; label: string; value: number; text: string; alert?: boolean; action?: ReactNode }
export interface Row { id: string; tab: string; date: string; mine: boolean; search: string; cells: ReactNode[]; action: ReactNode }
const PAGE = 8

function DateRange({ from, to, onChange }: { from?: string; to?: string; onChange: (from?: string, to?: string) => void }) {
  const { state } = useStore()
  const { open, setOpen, ref } = usePopover<HTMLDivElement>()
  const [start, setStart] = useState<string>()
  const pick = (d: string) => {
    if (start && d >= start) { onChange(start, d); setStart(undefined); setOpen(false) } else setStart(d)
  }
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button type="button" className="date-range t-small-strong" aria-expanded={open} aria-haspopup="dialog" onClick={() => { setStart(undefined); setOpen(!open) }}>
        <Icon name="calendar" size={16} />{from && to ? `${shortDay(from)} – ${short(to)}` : 'All dates'}<Icon name="chevron" size={14} /></button>
      {open && <Calendar className="calendar-pop right" label="Date range" from={start ?? from} to={start ? undefined : to} min="2026-06-01" max={addDays(state.day, 90)} onPick={pick}
        footer={<><span>{start ? 'Now choose the last day' : 'Choose the first day'}</span><button type="button" className="link" onClick={() => { onChange(); setOpen(false) }}>Show all dates</button></>} />}
    </div>
  )
}

export function ListPage({ title, text, searchLabel, flashOn, kpis, table, noun, tabs, columns, widths, rows, week, paged }: {
  title: string; text: string; searchLabel: string; flashOn: Flash['on']; kpis: Kpi[]; table: string; noun: string
  tabs: { id: string; label: string; found?: string }[]; columns: string[]; widths: number[]; rows: Row[]; week: [string, string]; paged?: boolean
}) {
  const { state, dispatch, toast } = useStore()
  const [params, setParams] = useSearchParams()
  const set = (next: Record<string, string | undefined>) => {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries({ page: undefined, ...next })) { if (v) p.set(k, v); else p.delete(k) }
    setParams(p, { replace: true })
  }
  const q = params.get('q') ?? ''
  const tab = tabs.find((t) => t.id === params.get('tab')) ?? tabs[0]
  // The drawn week, made wider when Matan's own rows fall outside it. July shows everything.
  // Before the drawn week starts (June 10), the window reaches back to the earliest row.
  const mine = rows.filter((r) => r.mine || state.day < week[0]).map((r) => r.date)
  const usual = state.day < '2026-07-01' ? [[week[0], ...mine].sort()[0], [week[1], ...mine].sort().at(-1)!] : []
  const chosen = params.get('from') && params.get('to')
  const [from, to] = params.get('dates') === 'all' ? [] : chosen ? [params.get('from')!, params.get('to')!] : usual
  const words = q.trim().toLowerCase()
  const dated = rows.filter((r) => !from || (r.date >= from && r.date <= to!))
  const found = dated.filter((r) => (tab === tabs[0] || r.tab === tab.id) && r.search.toLowerCase().includes(words)).sort((a, b) => Number(b.mine) - Number(a.mine))
  const pages = Math.max(1, Math.ceil(found.length / PAGE))
  const page = Math.min(pages, Math.max(1, Number(params.get('page')) || 1))
  const shown = found.slice((page - 1) * PAGE, page * PAGE)
  const first = (page - 1) * PAGE + 1
  const total = found.length === 1 && dated.length === 1 ? noun.replace(/s$/, '') : noun
  const summary = !found.length ? `No ${noun} to show` : !paged ? `Showing ${found.length} of ${dated.length} ${total}`
    : tab !== tabs[0] && pages === 1 ? `Showing ${found.length} ${found.length === 1 ? tab.found!.replace(noun, noun.slice(0, -1)) : tab.found}` : `Showing ${first}–${first + shown.length - 1} of ${found.length} ${total}`
  const flash = state.flash?.on === flashOn ? state.flash : undefined
  return (
    <>
      <header className="list-head"><div><h1 className="t-staff">{title}</h1><p className="muted">{text}</p></div>
        <div className="row" style={{ gap: 12 }}><SearchField label={searchLabel} value={q} onChange={(v) => set({ q: v })} />
          <span className="bell" role="img" aria-label="Notifications aren’t part of this demo"><Icon name="bell" /><i /></span></div></header>
      <div role="status">{flash && <div className="flash"><span className="round dark"><Icon name="check" size={16} /></span><p><b>{flash.title}</b>{flash.text}</p>
        {flash.undo && <button type="button" className="link t-small-strong" style={{ marginLeft: 'auto' }} onClick={() => { dispatch({ type: 'undo' }); toast('Undone. Everything is back as it was.') }}>Undo</button>}</div>}</div>
      <section className="kpis" aria-label="Counts" style={{ gridTemplateColumns: `repeat(${kpis.length}, 1fr)` }}>
        {kpis.map((k) => <div key={k.label} className="card kpi"><p className={`row t-small-strong muted ${k.tone ? `tone-${k.tone}` : 'plain'}`}><i className="dot" />{k.label}</p>
          <b className={`t-num-l${k.alert && k.value ? ' bad' : ''}`}>{k.value}</b><p className="t-caption muted">{k.text}</p>{k.action}</div>)}
      </section>
      <section className="card table-card">
        <div className="toolbar"><h2 className="t-section">{table}</h2><div className="row" style={{ gap: 12 }}>
          <Tabs label="Status" tabs={tabs} value={tab.id} onChange={(id) => set({ tab: id === tabs[0].id ? undefined : id })} />
          <DateRange from={from} to={to} onChange={(a, b) => set(a ? { from: a, to: b, dates: undefined } : { from: undefined, to: undefined, dates: 'all' })} /></div></div>
        {found.length > 0 ? (
          <div className="table-wrap"><table>
            <colgroup>{widths.map((w, i) => <col key={i} style={{ width: w }} />)}<col /></colgroup>
            <thead><tr>{columns.map((c) => <th key={c} scope="col">{c}</th>)}<th><span className="sr">Action</span></th></tr></thead>
            <tbody>{shown.map((r) => <tr key={r.id}>{r.cells.map((c, i) => <td key={i}>{c}</td>)}<td>{r.action}</td></tr>)}</tbody>
          </table></div>
        ) : (
          <div className="empty"><span className="round"><Icon name="search" size={20} /></span>
            <h3 className="t-section">{words ? `No ${noun} match “${q.trim()}”` : `No ${noun} here`}</h3>
            <p className="muted">{words ? 'Check the spelling or try another word.' : 'Try another status or other dates.'}</p>
            <Button look="secondary" onClick={() => (words ? set({ q: undefined }) : setParams({ dates: 'all' }, { replace: true }))}>{words ? 'Clear search' : 'Show everything'}</Button></div>
        )}
        <footer><span>{summary}</span>{paged && (tab === tabs[0] || pages > 1) && found.length > 0 && (
          <div className="row">Page {page} of {pages}
            <button type="button" className="page-button" aria-label="Previous page" disabled={page === 1} onClick={() => set({ page: String(page - 1) })}><Icon name="chevron" size={16} /></button>
            <button type="button" className="page-button next" aria-label="Next page" disabled={page === pages} onClick={() => set({ page: String(page + 1) })}><Icon name="chevron" size={16} /></button></div>)}</footer>
      </section>
    </>
  )
}

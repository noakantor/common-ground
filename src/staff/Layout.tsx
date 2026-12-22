import { useEffect, type ReactNode } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Brand } from '../borrower/Layout'
import type { Flash } from '../domain/types'
import { useStore } from '../store'
import { AccountMenu } from '../ui/AccountMenu'
import { Icon, type IconName } from '../ui/Icon'
import { usePopover } from '../ui/usePopover'

const PAGES: { label: string; icon: IconName; to?: string }[] = [
  { label: 'Dashboard', icon: 'grid' }, { label: 'Reservations', icon: 'calendar', to: '/staff/reservations' }, { label: 'Inventory', icon: 'box' },
  { label: 'Returns', icon: 'undo', to: '/staff/returns' }, { label: 'New Items', icon: 'gift', to: '/staff/new-items' }, { label: 'Requests & Issues', icon: 'warning' },
]
const FLASH_PAGE: Record<Flash['on'], string> = { reservations: '/staff/reservations', returns: '/staff/returns', newItems: '/staff/new-items' }

export function StaffLayout() {
  const { state: { flash }, dispatch } = useStore()
  const { pathname } = useLocation()
  const account = usePopover<HTMLDivElement>()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  // A saved message belongs to one list and goes away with it.
  useEffect(() => { if (flash && pathname !== FLASH_PAGE[flash.on]) dispatch({ type: 'clearFlash' }) }, [pathname, flash, dispatch])
  return (
    <div className="staff">
      <a className="skip" href="#main">Skip to content</a>
      <aside className="sidebar">
        <Link to="/staff/reservations" aria-label="Common Ground, staff home"><Brand /></Link>
        <nav aria-label="Staff">
          {PAGES.map(({ label, icon, to }) => to
            ? <Link key={label} to={to} title={label} className={pathname.startsWith(to) ? 'on' : ''} aria-current={pathname.startsWith(to) ? 'page' : undefined}><Icon name={icon} /><span>{label}</span></Link>
            : <span key={label} className="off" title={label} aria-disabled="true"><Icon name={icon} /><span>{label}</span></span>)}
        </nav>
        <div className="staff-account" ref={account.ref}>
          <button type="button" aria-label="Account and demo settings" aria-expanded={account.open} onClick={() => account.setOpen(!account.open)}>
            <span className="avatar">GC</span><span className="who"><b className="t-strong">Gali Cohen</b><small className="t-caption">Center Staff</small></span></button>
          {account.open && <AccountMenu onClose={() => account.setOpen(false)} />}
        </div>
      </aside>
      <main id="main" className="staff-main"><Outlet /></main>
      <p className="small-screen">Staff pages need a tablet or computer screen. <Link className="link" to="/">Go to the borrower side</Link></p>
    </div>
  )
}

export function Head({ crumbs, title, tag, text }: { crumbs: ({ to: string; label: string } | string)[]; title: string; tag?: ReactNode; text?: string }) {
  return (
    <header className="staff-head">
      <nav className="t-small muted row" aria-label="Breadcrumb">
        {crumbs.map((c, i) => <span key={i} className="row">{i > 0 && <span aria-hidden="true">/</span>}{typeof c === 'string' ? <b aria-current="page">{c}</b> : <Link to={c.to}>{c.label}</Link>}</span>)}
      </nav>
      <div className="row" style={{ gap: 15 }}><h1 className="t-staff">{title}</h1>{tag}</div>
      {text && <p className="muted">{text}</p>}
    </header>
  )
}
export const ActionBar = ({ back, backLabel, children }: { back: string; backLabel: string; children?: ReactNode }) => (
  <div className="card action-bar"><Link className="btn btn-secondary" to={back}><Icon name="back" size={16} />{backLabel}</Link><div className="row" style={{ gap: 12 }}>{children}</div></div>
)
export const StaffNotFound = () => (
  <><Head crumbs={['Staff']} title="Page not found" text="This address doesn’t match anything in the staff area." /><p><Link className="btn btn-primary" to="/staff/reservations">Go to Reservations</Link></p></>
)
export const Letter = ({ letter, children }: { letter: string; children: string }) => <h2 className="t-section letter"><span aria-hidden="true">{letter}</span>{children}</h2>

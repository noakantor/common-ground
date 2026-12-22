import { useEffect, type ReactNode } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { credits, plural } from '../domain/dates'
import { useStore } from '../store'
import { AccountMenu } from '../ui/AccountMenu'
import { Icon } from '../ui/Icon'
import { usePopover } from '../ui/usePopover'

export const Brand = () => (
  <span className="brand"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span>Common Ground</span>
)

export function BorrowerLayout() {
  const { state } = useStore()
  const { pathname } = useLocation()
  const account = usePopover<HTMLDivElement>()
  const menu = usePopover<HTMLDivElement>()
  const { setOpen } = menu
  useEffect(() => { window.scrollTo(0, 0); setOpen(false) }, [pathname, setOpen])

  const borrowings = pathname.startsWith('/borrowings') || pathname.startsWith('/extend')
  const contributing = /^\/contribute\/\d/.test(pathname)
  const explore = !borrowings && !pathname.startsWith('/contribute')
  const count = state.cart.length
  const links = (
    <>
      <Link to="/" className={explore ? 'on' : ''} aria-current={explore ? 'page' : undefined}>Explore Equipment</Link>
      <span className="off" aria-disabled="true">How It Works</span>
      <Link to="/borrowings" className={borrowings ? 'on' : ''} aria-current={borrowings ? 'page' : undefined}>
        <Icon name="bag" />My Borrowings{count > 0 && <span className="badge"><span className="sr">, </span>{count}<span className="sr"> not confirmed</span></span>}
      </Link>
    </>
  )
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <div className="top-in">
          <Link to="/" aria-label="Common Ground, home"><Brand /></Link>
          <nav className="top-nav wide" aria-label="Main">{links}</nav>
          <div className="row wide" style={{ gap: 12 }}>
            <Link to="/contribute/1" className={`contribute${contributing ? ' on' : ''}`}><Icon name="plus" size={16} />Contribute Equipment</Link>
            <div className="account" ref={account.ref}>
              <Icon name="coin" /><span className="t-small-strong">{credits(state.credits)}</span>
              <button type="button" className="profile" aria-label="Account and demo settings" aria-expanded={account.open} onClick={() => account.setOpen(!account.open)}><Icon name="person" size={20} /></button>
              {account.open && <AccountMenu onClose={() => account.setOpen(false)} />}
            </div>
          </div>
          <div className="row narrow" ref={menu.ref} style={{ gap: 14 }}>
            <span className="pill t-strong" aria-label={plural(state.credits, 'credit')}><Icon name="coin" />{state.credits}</span>
            <button type="button" aria-label="Menu" aria-expanded={menu.open} onClick={() => setOpen(!menu.open)}><Icon name="menu" size={24} /></button>
            {menu.open && (
              <div className="phone-menu">
                <nav aria-label="Main">{links}<Link to="/contribute/1" className={contributing ? 'on' : ''}><Icon name="plus" size={16} />Contribute Equipment</Link></nav>
                <AccountMenu onClose={() => setOpen(false)} />
              </div>
            )}
          </div>
        </div>
      </header>
      <main id="main" className="page"><Outlet /></main>
    </>
  )
}

export const Intro = ({ label, title, text }: { label: string; title: string; text: string }) => (
  <div className="intro">
    <Eyebrow>{label}</Eyebrow>
    <h1 className="t-page">{title}</h1>
    <p className="t-lead muted">{text}</p>
  </div>
)
export const Eyebrow = ({ children }: { children: ReactNode }) =>
  <p className="t-eyebrow eyebrow"><i className="dot" />{children}</p>
export function Crumbs({ back, backLabel, trail }: { back: string; backLabel: string; trail: ReactNode[] }) {
  return (
    <nav className="crumbs t-small muted" aria-label="Breadcrumb">
      <Link to={back} className="row action"><Icon name="back" size={16} /><span className="link">{backLabel}</span></Link>
      <span className="wide row">
        <i className="bar" />
        {trail.map((t, i) => <span key={i} className="row">{i > 0 && <span aria-hidden="true">/</span>}{i === trail.length - 1 ? <b className="t-small-strong" aria-current="page">{t}</b> : t}</span>)}
      </span>
    </nav>
  )
}
export const NotFound = () => (
  <div className="intro" style={{ marginTop: 42 }}>
    <Eyebrow>Nothing here</Eyebrow>
    <h1 className="t-page">Page not found</h1>
    <p className="t-lead muted">This address doesn’t match anything in the library.</p>
    <Link to="/" className="btn btn-primary" style={{ marginTop: 20, alignSelf: 'flex-start' }}>Explore equipment</Link>
  </div>
)

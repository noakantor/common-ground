import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { DEMO_DAYS } from '../domain/days'
import { useStore } from '../store'
import { Button, Switch } from './controls'
import { Modal } from './Modal'

export function AccountMenu({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const staff = useLocation().pathname.startsWith('/staff')
  const [asking, setAsking] = useState(false)
  const go = (to: string) => { navigate(to); onClose() }
  return (
    <div className="menu" role="group" aria-label="Demo settings">
      <div className="people">
        <button type="button" className="person" aria-current={!staff} onClick={() => go('/')}>
          <span className="avatar s">ML</span><span><b className="t-strong">Matan Levi</b><br /><span className="t-caption muted">Borrower</span></span>
        </button>
        <button type="button" className="person" aria-current={staff} onClick={() => go('/staff/reservations')}>
          <span className="avatar s">GC</span><span><b className="t-strong">Gali Cohen</b><br /><span className="t-caption muted">Center Staff</span></span>
        </button>
      </div>
      <hr className="divider" />
      <div>
        <p className="t-small-strong">Demo day</p>
        <p className="t-caption muted" style={{ marginBottom: 6 }}>Moving forward fills in steps you skipped.</p>
        <div className="days">
          {DEMO_DAYS.map((d) => (
            <button key={d.day} type="button" aria-pressed={d.day === state.day} disabled={d.day < state.day} onClick={() => dispatch({ type: 'setDay', day: d.day })}>
              {d.label}<span>{d.hint}</span>
            </button>
          ))}
        </div>
      </div>
      {state.day === '2026-07-06' && (
        <Switch checked={state.bagBookedFromJuly12} onChange={() => dispatch({ type: 'toggleBag' })}><span className="t-small">Sleeping bag booked by someone else from July 12</span></Switch>
      )}
      <hr className="divider" />
      <button type="button" className="link t-small-strong" onClick={() => setAsking(true)}>Reset demo</button>
      {asking && (
        <Modal title="Reset the demo?" width={440} onClose={() => setAsking(false)}>
          <h2 className="t-section">Reset the demo?</h2>
          <p className="muted" style={{ margin: '4px 0 24px' }}>Everything goes back to June 10 with 20 credits. Reservations, contributions and photos you added are removed.</p>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button look="secondary" onClick={() => setAsking(false)}>Cancel</Button>
            <Button onClick={() => { dispatch({ type: 'reset' }); go('/') }}>Reset demo</Button>
          </div>
        </Modal>
      )}
    </div>
  )
}

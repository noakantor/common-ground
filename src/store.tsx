import { createContext, use, useEffect, useReducer, useRef, useState, type Dispatch, type ReactNode } from 'react'
import { reducer, type Action } from './domain/reducer'
import { KEY, load, save } from './domain/storage'
import type { State } from './domain/types'

const Store = createContext<{ state: State; dispatch: Dispatch<Action>; toast: (text: string) => void } | null>(null)
export const useStore = () => use(Store)!

type Sync = { type: 'sync'; state: State }
const synced = (s: State, a: Action | Sync) => (a.type === 'sync' ? a.state : reducer(s, a))

const read = () => { try { return localStorage.getItem(KEY) } catch { return null } }
const MESSAGES = {
  photosDropped: 'Your browser’s storage is full. Photos you added won’t be kept after a refresh.',
  failed: 'Your browser isn’t saving this demo. Changes will be lost after a refresh.',
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [first] = useState(() => load(read()))
  const [state, dispatch] = useReducer(synced, first.state)
  const [notice, setNotice] = useState(first.wasReset ? 'The saved demo couldn’t be read, so it started again from June 10.' : '')

  const fromOtherTab = useRef<State>(undefined)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY || !e.newValue) return
      const other = load(e.newValue)
      if (other.wasReset) return
      fromOtherTab.current = other.state
      dispatch({ type: 'sync', state: other.state })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    if (state === fromOtherTab.current) return // already saved by the tab it came from
    let result: ReturnType<typeof save> = 'failed'
    try { result = save(localStorage, state) } catch { /* storage is turned off */ }
    if (result !== 'saved') setNotice(MESSAGES[result])
  }, [state])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 6000)
    return () => clearTimeout(timer)
  }, [notice])

  return (
    <Store value={{ state, dispatch, toast: setNotice }}>
      {children}
      <div role="status">{notice && <div className="notice t-medium">{notice}</div>}</div>
    </Store>
  )
}

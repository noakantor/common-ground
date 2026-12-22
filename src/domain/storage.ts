import { initialState, VERSION } from './seed'
import type { State } from './types'

export const KEY = 'common-ground'

export function load(raw: string | null): { state: State; wasReset: boolean } {
  if (!raw) return { state: initialState(), wasReset: false }
  try {
    const state = JSON.parse(raw) as State
    const whole = state?.version === VERSION && typeof state.credits === 'number' && typeof state.day === 'string'
      && [state.items, state.loans, state.contributions, state.cart, state.notify].every(Array.isArray) && !!state.plan && !!state.draft && !!state.profile
    if (whole) return { state, wasReset: false }
  } catch { /* damaged data: start again below */ }
  return { state: initialState(), wasReset: true }
}

/** Uploaded photos are data URLs; the bundled ones are ordinary paths. */
const withoutUploads = (state: State) =>
  JSON.stringify(state, (_, v) => (Array.isArray(v) ? v.filter((x) => !(typeof x === 'string' ? x : x?.url)?.startsWith?.('data:')) : v))

export function save(store: Pick<Storage, 'setItem'>, state: State): 'saved' | 'photosDropped' | 'failed' {
  try { store.setItem(KEY, JSON.stringify(state)); return 'saved' } catch { /* full: try again without uploads */ }
  try { store.setItem(KEY, withoutUploads(state)); return 'photosDropped' } catch { return 'failed' }
}

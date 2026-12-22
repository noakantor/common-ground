import { useSyncExternalStore } from 'react'

const phone = window.matchMedia('(max-width: 767px)')
const listen = (done: () => void) => { phone.addEventListener('change', done); return () => phone.removeEventListener('change', done) }
export const useIsPhone = () => useSyncExternalStore(listen, () => phone.matches)

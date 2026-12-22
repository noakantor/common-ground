import { useEffect, useRef, useState } from 'react'

/** Open/close state for menus, lists and calendars: closes on Escape and on a click or focus elsewhere. */
export function usePopover<T extends HTMLElement>() {
  const [open, setOpen] = useState(false)
  const ref = useRef<T>(null)
  /** Close and put focus back on the control that opened it. */
  const close = () => {
    ref.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus()
    setOpen(false)
  }
  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => {
      // A window opened from inside the menu is drawn elsewhere on the page, but still belongs to it.
      const target = e.target as Element
      if (!ref.current?.contains(target) && !target.closest?.('.overlay')) setOpen(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setOpen(false)
      ref.current?.querySelector<HTMLElement>('[aria-expanded]')?.focus()
    }
    const node = ref.current
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    node?.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      node?.removeEventListener('keydown', escape)
    }
  }, [open])
  return { open, setOpen, close, ref }
}

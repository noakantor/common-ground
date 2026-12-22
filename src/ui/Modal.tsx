import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export function Modal({ title, width, onClose, children }: { title: string; width: number; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    box.current?.focus()
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = ''; before?.focus?.() }
  }, [])
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
    if (e.key !== 'Tab') return
    const all = [...box.current!.querySelectorAll<HTMLElement>('button:not(:disabled), input, textarea, a[href]')].filter((x) => x.tabIndex >= 0)
    const [first, last] = [all[0], all[all.length - 1]]
    const at = document.activeElement
    if (e.shiftKey && (at === first || at === box.current)) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus() }
  }
  return createPortal(
    <div className="overlay" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box} style={{ maxWidth: width }} onKeyDown={onKeyDown}>{children}</div>
    </div>, document.body)
}

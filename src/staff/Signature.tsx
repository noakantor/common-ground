import { useRef, useState, type PointerEvent } from 'react'

/** Draw with a mouse, pen or finger. Typing the name is there for people who can't draw. */
export function Signature({ name, signed, onChange }: { name: string; signed: boolean; onChange: (picture?: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  /** How far the pen has moved; a click or a tiny mark isn't a signature. */
  const ink = useRef(0)
  const last = useRef<readonly [number, number]>([0, 0])
  const [empty, setEmpty] = useState(true)
  const pen = () => {
    const c = canvas.current!.getContext('2d')!
    Object.assign(c, { lineWidth: 4, lineCap: 'round', lineJoin: 'round', strokeStyle: '#263c30', fillStyle: '#263c30' })
    return c
  }
  const at = (e: PointerEvent) => {
    const box = canvas.current!.getBoundingClientRect()
    return [(e.clientX - box.left) * (708 / box.width), (e.clientY - box.top) * (216 / box.height)] as const
  }
  const down = (e: PointerEvent) => {
    canvas.current!.setPointerCapture(e.pointerId)
    drawing.current = true
    const c = pen(), [x, y] = at(e)
    c.beginPath(); c.moveTo(x, y)
    last.current = [x, y]
  }
  const move = (e: PointerEvent) => {
    if (!drawing.current) return
    const c = pen(), to = at(e)
    ink.current += Math.hypot(to[0] - last.current[0], to[1] - last.current[1])
    last.current = to
    c.lineTo(...to); c.stroke()
    if (empty) setEmpty(false)
  }
  const up = () => { if (drawing.current) { drawing.current = false; if (ink.current > 100) onChange(canvas.current!.toDataURL()) } }
  const clear = () => { ink.current = 0; pen().clearRect(0, 0, 708, 216); setEmpty(true); onChange() }
  const type = () => {
    clear()
    const c = pen()
    c.font = 'italic 84px "Snell Roundhand", "Segoe Script", cursive'
    c.textAlign = 'center'
    c.fillText(name, 354, 134, 640)
    setEmpty(false)
    onChange(canvas.current!.toDataURL())
  }
  return (
    <>
      <canvas ref={canvas} width={708} height={216} className="signature" role="img" aria-label={signed ? `Signed by ${name}` : 'Empty signature box'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <div className="between signature-tools">{empty ? <button type="button" className="link t-caption-strong" onClick={type}>Type the name instead</button> : <button type="button" className="link t-caption-strong" onClick={clear}>Clear signature</button>}</div>
    </>
  )
}

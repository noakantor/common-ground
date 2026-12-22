import { useState } from 'react'
import { useStore } from '../store'
import { Icon } from './Icon'

/** Shrinks a photo so it fits in the browser's storage. */
async function shrink(file: File): Promise<string> {
  const picture = await createImageBitmap(file)
  const scale = Math.min(1, 1000 / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)
  canvas.getContext('2d')!.drawImage(picture, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.75)
}

export function PhotoUpload({ title, hint, error, onAdd, className = '', big }: {
  title: string; hint: string; error?: boolean; onAdd: (photos: { name: string; url: string }[]) => void; className?: string; big?: boolean
}) {
  const { toast } = useStore()
  const [over, setOver] = useState(false)
  const take = async (files: FileList | null) => {
    const done = await Promise.allSettled([...(files ?? [])].map(async (f) => ({ name: f.name, url: await shrink(f) })))
    const good = done.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
    if (good.length < done.length) toast('One of the files isn’t a photo we can open. Try a JPG or PNG.')
    if (good.length) onAdd(good)
  }
  return (
    <label className={`upload ${over ? 'over' : ''} ${error ? 'bad' : ''} ${className}`} onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files) }}>
      <input type="file" accept="image/*" multiple aria-label={title} onChange={(e) => { void take(e.target.files); e.target.value = '' }} />
      {big ? <span className="round"><Icon name="upload" /></span> : <span className="action"><Icon name="upload" /></span>}
      <span className="t-strong">{title}</span>
      <span className="t-caption muted">{hint}</span>
    </label>
  )
}

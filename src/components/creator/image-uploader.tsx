'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/components/ui/utils'
import { getUploadSignature } from '@/lib/actions/creator'

const MAX_BYTES = 8 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/avif']

async function uploadOne(file: File, kind: 'products' | 'shops') {
  const sig = await getUploadSignature(kind)
  if (!sig.ok) throw new Error(sig.error)
  const { cloudName, apiKey, signature, timestamp, folder, allowed_formats } = sig.data
  const body = new FormData()
  body.append('file', file)
  body.append('api_key', apiKey)
  body.append('timestamp', timestamp)
  body.append('signature', signature)
  body.append('folder', folder)
  body.append('allowed_formats', allowed_formats)
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body })
  const json = (await res.json().catch(() => null)) as { secure_url?: string; error?: { message?: string } } | null
  if (!res.ok || !json?.secure_url) throw new Error(json?.error?.message ?? 'Upload failed.')
  return json.secure_url
}

function check(file: File) {
  if (!TYPES.includes(file.type)) return `${file.name}: use JPG, PNG, WEBP or HEIC.`
  if (file.size > MAX_BYTES) return `${file.name}: must be under 8 MB.`
  return null
}

export function ImageUploader({
  value,
  onChange,
  max = 8,
  error,
  alts,
  onAltChange,
}: {
  value: string[]
  onChange: (urls: string[]) => void
  max?: number
  error?: string
  /** Optional per-photo descriptions (alt text), keyed by URL. */
  alts?: Record<string, string>
  onAltChange?: (url: string, text: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(0)

  const onFiles = async (files: FileList | null) => {
    const list = Array.from(files ?? [])
    if (input.current) input.current.value = ''
    if (!list.length) return
    const room = max - value.length
    if (list.length > room) toast.warning(`You can add ${room} more photo${room === 1 ? '' : 's'}.`)
    const accepted = list.slice(0, room).filter((f) => {
      const problem = check(f)
      if (problem) toast.error(problem)
      return !problem
    })
    setUploading(accepted.length)
    let current = value
    for (const file of accepted) {
      try {
        const url = await uploadOne(file, 'products')
        current = [...current, url]
        onChange(current)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Upload failed.')
      } finally {
        setUploading((n) => n - 1)
      }
    }
  }

  const move = (from: number, to: number) => {
    const next = [...value]
    const [item] = next.splice(from, 1)
    if (item) next.splice(to, 0, item)
    onChange(next)
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {value.map((url, i) => (
          <div key={url} className="space-y-1.5">
            <div key={url} className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-paper">
              <Image src={url} alt={alts?.[url] || `Photo ${i + 1}`} fill sizes="160px" className="object-cover" />
              {i === 0 && (
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-ink/80 px-2 py-0.5 text-[10px] font-medium text-cream">
                  Cover
                </span>
              )}
              <div className="absolute inset-x-1.5 top-1.5 flex justify-between opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                <div className="flex gap-1">
                  <IconBtn label="Move left" disabled={i === 0} onClick={() => move(i, i - 1)}>
                    <ArrowLeft className="size-3.5" />
                  </IconBtn>
                  <IconBtn label="Move right" disabled={i === value.length - 1} onClick={() => move(i, i + 1)}>
                    <ArrowRight className="size-3.5" />
                  </IconBtn>
                </div>
                <IconBtn label="Remove photo" onClick={() => onChange(value.filter((_, j) => j !== i))}>
                  <X className="size-3.5" />
                </IconBtn>
              </div>
            </div>
            {onAltChange && (
              <input
                value={alts?.[url] ?? ''}
                onChange={(e) => onAltChange(url, e.target.value)}
                maxLength={200}
                placeholder="Describe this photo"
                aria-label={`Description for photo ${i + 1}`}
                className="h-8 w-full rounded-lg border border-line bg-white px-2 text-xs outline-none focus:border-accent"
              />
            )}
          </div>
        ))}
        {Array.from({ length: uploading }).map((_, i) => (
          <div key={`up-${i}`} className="flex aspect-square items-center justify-center rounded-xl border border-line bg-paper">
            <Loader2 className="size-5 animate-spin text-muted" aria-label="Uploading" />
          </div>
        ))}
        {value.length + uploading < max && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className={cn(
              'flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed text-sm text-muted transition hover:border-accent hover:text-accent',
              error ? 'border-danger' : 'border-line',
            )}
          >
            <ImagePlus className="size-6" aria-hidden />
            Add photos
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={TYPES.join(',')}
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => onFiles(e.target.files)}
      />
      <p className={cn('mt-2 text-xs', error ? 'text-danger' : 'text-muted')}>
        {error ?? `Up to ${max} photos, 8 MB each. The first photo is the cover. Natural light works best.`}
      </p>
    </div>
  )
}

function IconBtn({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex size-7 items-center justify-center rounded-full bg-white/90 text-ink shadow disabled:opacity-30"
    >
      {children}
    </button>
  )
}

export { uploadOne }

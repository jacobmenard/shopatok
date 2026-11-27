import { useMutation } from '@tanstack/react-query'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { XIcon } from '../../components/icons'
import { Button } from '../../components/ui'
import { api, ApiError, toFormData } from '../../lib/api'
import type { OrderItem } from '../../types/api'

const TAGS = ['Good quality', 'True to size', 'Looks like the photos', 'Well packed', 'Worth the price']
const WORDS = ['', 'Poor', 'Fair', 'Okay', 'Good', 'Love it']

export function WriteReview({ item, onClose, onDone }: { item: OrderItem; onClose: () => void; onDone: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [rating, setRating] = useState(0)
  const [tags, setTags] = useState<string[]>([])
  const [body, setBody] = useState('')
  const [photos, setPhotos] = useState<File[]>([])
  const [anonymous, setAnonymous] = useState(false)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  const submit = useMutation({
    mutationFn: () =>
      api(`/order-items/${item.id}/review`, {
        method: 'POST',
        body: toFormData({ rating, body: body.trim() || undefined, tags, is_anonymous: anonymous, photos }),
      }),
    onSuccess: onDone,
  })

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (rating > 0) submit.mutate()
  }

  const error = submit.error instanceof ApiError ? submit.error : null

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="review-title" className="m-auto w-[min(480px,calc(100%-2rem))] rounded-2xl p-0 backdrop:bg-black/40">
      <form onSubmit={onSubmit} className="flex flex-col gap-5 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="review-title" className="text-lg font-extrabold">Review your item</h2>
            <p className="text-sm text-muted">{item.product_name} · {item.variant_name}</p>
          </div>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="rounded-full p-2 hover:bg-surface"><XIcon size={18} /></button>
        </div>

        <fieldset className="flex flex-col items-center gap-1">
          <legend className="mb-2 w-full text-center font-bold">How would you rate it?</legend>
          <div role="radiogroup" aria-label="Rating" className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)} className="p-1">
                <svg aria-hidden="true" width="36" height="36" viewBox="0 0 24 24" fill={n <= rating ? 'var(--color-star)' : 'none'} stroke={n <= rating ? 'var(--color-star)' : '#a8a29e'} strokeWidth="1.5" strokeLinejoin="round">
                  <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9Z" />
                </svg>
              </button>
            ))}
          </div>
          <span className="h-5 text-sm font-bold text-brand-dark">{WORDS[rating]}</span>
        </fieldset>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold">What stood out?</span>
          <div className="flex flex-wrap gap-2">
            {TAGS.map((tag) => {
              const on = tags.includes(tag)
              return (
                <button key={tag} type="button" aria-pressed={on} onClick={() => setTags((t) => (on ? t.filter((x) => x !== tag) : [...t, tag]))}
                  className={`h-9 rounded-full border-[1.5px] px-3.5 text-[13px] font-bold ${on ? 'border-brand bg-brand-tint text-brand-dark' : 'border-line'}`}>
                  {tag}
                </button>
              )
            })}
          </div>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">Your review</span>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={2000} placeholder="How was the fit, quality and packing?"
            className="rounded-xl border-[1.5px] border-stone-300 p-3 text-[15px] outline-none focus:border-brand" />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">Photos <span className="font-medium text-muted">(up to 3)</span></span>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setPhotos(Array.from(e.target.files ?? []).slice(0, 3))} className="text-sm" />
        </label>

        <label className="flex items-center gap-2.5 text-sm">
          <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="size-5 accent-brand" />
          Post without my name
        </label>

        {error && <p role="alert" className="text-sm font-semibold text-danger">{error.field('rating') ?? error.field('photos.0') ?? error.message}</p>}

        <Button type="submit" size="lg" disabled={rating === 0} loading={submit.isPending}>Submit review</Button>
      </form>
    </dialog>
  )
}

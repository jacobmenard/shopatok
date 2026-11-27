import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button, Card, Chip, EmptyState, ErrorState, PageLoader, Photo, Pill, Stars } from '../../components/ui'
import { api, ApiError } from '../../lib/api'
import { formatDate } from '../../lib/format'
import type { Paginated, Review, ReviewSummary } from '../../types/api'

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'needs_reply', label: 'Needs reply' },
  { value: 'low', label: '1–3 stars' },
]

export function SellerReviewsPage() {
  const [productId, setProductId] = useState<number | null>(null)
  const [filter, setFilter] = useState('')

  const summary = useQuery({ queryKey: ['seller', 'reviews', 'summary'], queryFn: () => api<ReviewSummary>('/seller/reviews/summary') })
  const reviews = useQuery({
    queryKey: ['seller', 'reviews', productId, filter],
    queryFn: () => api<Paginated<Review>>('/seller/reviews', { query: { product_id: productId ?? undefined, filter } }),
  })

  if (summary.isPending) return <PageLoader />
  if (summary.isError) return <ErrorState message={summary.error.message} onRetry={() => summary.refetch()} />

  const s = summary.data
  const selectedName = s.products.find((p) => p.id === productId)?.name ?? 'All products'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Reviews</h1>
          <p className="text-sm text-muted">Only customers with a delivered order can review. Your reply shows publicly under the review.</p>
        </div>
        <div className="flex gap-2.5">
          <Card className="flex items-center gap-2 px-4 py-2.5">
            <Stars value={s.shop_rating.average} />
            <span className="flex flex-col"><strong>{s.shop_rating.average.toFixed(1)} shop rating</strong><span className="text-xs text-muted">from {s.shop_rating.count} reviews</span></span>
          </Card>
          <div className="flex flex-col justify-center rounded-2xl bg-brand-soft px-4 py-2.5 text-brand-dark">
            <strong>{s.needs_reply_total} need a reply</strong>
            <span className="text-xs">across all products</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <Card className="w-full max-w-md flex-1 basis-72 overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 text-[15px] font-extrabold">By product</h2>
          <button onClick={() => setProductId(null)} aria-pressed={productId === null}
            className={`flex w-full px-4 py-3 text-left text-sm font-bold ${productId === null ? 'bg-brand-tint shadow-[inset_4px_0_0_var(--color-brand)]' : 'hover:bg-surface'}`}>
            All products
          </button>
          {s.products.map((p) => (
            <button key={p.id} onClick={() => setProductId(p.id)} aria-pressed={productId === p.id}
              className={`flex w-full items-center gap-3 border-t border-surface px-4 py-3 text-left ${productId === p.id ? 'bg-brand-tint shadow-[inset_4px_0_0_var(--color-brand)]' : 'hover:bg-surface'}`}>
              <Photo url={p.image_url} alt="" className="size-11 shrink-0 rounded-lg" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-bold">{p.name}</span>
                <span className="text-xs text-muted"><span className="text-star">★</span> <strong className="text-ink">{p.rating.average.toFixed(1)}</strong> · {p.rating.count} reviews</span>
              </span>
              {p.needs_reply_count > 0 && <Pill tone="brand">{p.needs_reply_count} to reply</Pill>}
            </button>
          ))}
        </Card>

        <Card className="flex min-w-0 flex-[999_1_420px] flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-extrabold">{selectedName}</h2>
            <div className="flex gap-1.5">{FILTERS.map((f) => <Chip key={f.value} active={filter === f.value} onClick={() => setFilter(f.value)}>{f.label}</Chip>)}</div>
          </div>
          {reviews.isPending && <PageLoader />}
          {reviews.isError && <ErrorState message={reviews.error.message} onRetry={() => reviews.refetch()} />}
          {reviews.data?.data.length === 0 && <EmptyState title="Nothing here">You're all caught up.</EmptyState>}
          {reviews.data?.data.map((review) => <SellerReview key={review.id} review={review} />)}
        </Card>
      </div>
    </div>
  )
}

function SellerReview({ review }: { review: Review }) {
  const queryClient = useQueryClient()
  const [replying, setReplying] = useState(false)
  const [draft, setDraft] = useState('')
  const [reported, setReported] = useState(false)

  const reply = useMutation({
    mutationFn: () => api(`/seller/reviews/${review.id}/reply`, { method: 'POST', body: { body: draft.trim() } }),
    onSuccess: () => { setReplying(false); queryClient.invalidateQueries({ queryKey: ['seller'] }) },
  })
  const report = useMutation({
    mutationFn: (reason: string) => api(`/seller/reviews/${review.id}/report`, { method: 'POST', body: { reason } }),
    onSuccess: () => setReported(true),
  })

  const askReport = () => {
    const reason = window.prompt('Why should Shopatok check this review? (e.g. fake, abusive, wrong product)')
    if (reason?.trim()) report.mutate(reason.trim())
  }

  return (
    <article className="flex flex-col gap-2 rounded-xl border border-line p-4">
      <div className="flex flex-wrap items-center gap-2">
        <strong className="text-sm">{review.author_name}</strong>
        <span className="text-xs text-muted">· {review.product?.name} · {review.variant_name}</span>
        <Stars value={review.rating} size={13} />
        <span className="text-xs text-muted">{formatDate(review.created_at)}</span>
        {review.rating <= 3 && <Pill tone="danger">Low rating</Pill>}
      </div>
      {review.body && <p className="text-sm leading-relaxed">{review.body}</p>}
      {review.shop_reply && (
        <div className="rounded-lg bg-brand-tint px-3 py-2 text-[13px]"><strong className="text-brand-dark">Your reply</strong><p>{review.shop_reply}</p></div>
      )}
      {replying && (
        <form onSubmit={(e) => { e.preventDefault(); if (draft.trim()) reply.mutate() }} className="flex flex-col gap-2">
          <textarea autoFocus rows={2} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000}
            aria-label={`Reply to ${review.author_name}`} placeholder="Write a public reply"
            className="rounded-lg border-[1.5px] border-stone-300 p-2.5 text-sm" />
          {reply.error instanceof ApiError && <span className="text-xs text-danger">{reply.error.message}</span>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setReplying(false)}>Cancel</Button>
            <Button type="submit" size="sm" loading={reply.isPending}>Post reply</Button>
          </div>
        </form>
      )}
      {reported && <p role="status" className="text-xs font-bold text-muted">Reported to Shopatok. The review stays up while it's checked.</p>}
      <div className="flex gap-1">
        {!review.shop_reply && !replying && <button onClick={() => setReplying(true)} className="px-2 py-1 text-[13px] font-bold text-brand">Reply</button>}
        {!reported && <button onClick={askReport} className="px-2 py-1 text-[13px] font-bold text-muted">Report</button>}
      </div>
    </article>
  )
}

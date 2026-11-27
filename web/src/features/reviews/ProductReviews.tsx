import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Chip, EmptyState, ErrorState, Photo, Spinner, Stars } from '../../components/ui'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/useAuth'
import { formatDate } from '../../lib/format'
import type { Review, ReviewPage } from '../../types/api'

const FILTERS = [
  { key: 'all', label: 'All', query: {} },
  { key: 'photos', label: 'With photos', query: { filter: 'with_photos' } },
  { key: '5', label: '5 stars', query: { rating: 5 } },
  { key: 'low', label: '1–3 stars', query: { filter: 'low' } },
] as const

export function ProductReviews({ shopSlug, productSlug }: { shopSlug: string; productSlug: string }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>('all')
  const active = FILTERS.find((f) => f.key === filter)!
  const path = `/shops/${shopSlug}/products/${productSlug}/reviews`

  const reviews = useInfiniteQuery({
    queryKey: ['reviews', shopSlug, productSlug, filter],
    queryFn: ({ pageParam }) => api<ReviewPage>(path, { query: { ...active.query, page: pageParam } }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  })

  const summary = reviews.data?.pages[0]?.summary
  const items = reviews.data?.pages.flatMap((p) => p.data) ?? []
  const max = summary ? Math.max(1, ...Object.values(summary.distribution)) : 1

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
      <h2 id="reviews-title" className="text-lg font-extrabold">Reviews</h2>

      {summary && (
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex w-28 flex-col items-center gap-1">
            <span className="text-4xl font-extrabold">{summary.average.toFixed(1)}</span>
            <Stars value={summary.average} />
            <span className="text-xs text-muted">{summary.count} reviews</span>
          </div>
          <dl className="flex min-w-60 flex-1 flex-col gap-1.5">
            {(['5', '4', '3', '2', '1'] as const).map((stars) => (
              <div key={stars} className="flex items-center gap-2 text-xs text-muted">
                <dt className="w-3 text-right font-bold">{stars}</dt>
                <dd className="h-2 flex-1 overflow-hidden rounded bg-surface">
                  <span className="block h-full rounded bg-star" style={{ width: `${(summary.distribution[stars] / max) * 100}%` }} />
                </dd>
                <dd className="w-7 text-right">{summary.distribution[stars]}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div role="group" aria-label="Filter reviews" className="flex gap-2 overflow-x-auto">
        {FILTERS.map((f) => <Chip key={f.key} active={filter === f.key} onClick={() => setFilter(f.key)}>{f.label}</Chip>)}
      </div>

      {reviews.isPending && <span className="text-brand"><Spinner /></span>}
      {reviews.isError && <ErrorState message={reviews.error.message} onRetry={() => reviews.refetch()} />}
      {reviews.isSuccess && items.length === 0 && <EmptyState title="No reviews here yet">Reviews come from customers who received this item.</EmptyState>}

      <ul className="flex flex-col">
        {items.map((review) => <ReviewItem key={review.id} review={review} />)}
      </ul>
      {reviews.hasNextPage && (
        <button onClick={() => reviews.fetchNextPage()} className="self-start text-sm font-bold text-brand">More reviews</button>
      )}
    </section>
  )
}

function ReviewItem({ review }: { review: Review }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [voted, setVoted] = useState(review.voted_helpful)
  const [count, setCount] = useState(review.helpful_count)

  const helpful = useMutation({
    mutationFn: (vote: boolean) =>
      api<{ voted_helpful: boolean; helpful_count: number }>(`/reviews/${review.id}/helpful`, { method: vote ? 'POST' : 'DELETE' }),
    onSuccess: (r) => {
      setVoted(r.voted_helpful)
      setCount(r.helpful_count)
      queryClient.invalidateQueries({ queryKey: ['reviews'], refetchType: 'none' })
    },
  })

  return (
    <li className="flex flex-col gap-2 border-b border-line py-4 last:border-b-0">
      <div className="flex items-center gap-2">
        <span className="text-sm font-bold">{review.author_name}</span>
        <Stars value={review.rating} size={13} />
        <time className="text-xs text-muted" dateTime={review.created_at}>{formatDate(review.created_at)}</time>
      </div>
      <span className="text-xs text-muted"><strong className="text-success">Verified purchase</strong> · {review.variant_name}</span>
      {review.tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {review.tags.map((tag) => <li key={tag} className="rounded-full bg-brand-tint px-2.5 py-1 text-xs font-semibold text-brand-dark">{tag}</li>)}
        </ul>
      )}
      {review.body && <p className="text-sm leading-relaxed">{review.body}</p>}
      {!!review.photos?.length && (
        <div className="flex gap-2">
          {review.photos.map((photo) => <Photo key={photo.id} url={photo.url} alt="Customer photo" className="size-20 rounded-lg" />)}
        </div>
      )}
      {review.shop_reply && (
        <div className="rounded-xl bg-brand-tint px-3 py-2 text-sm leading-relaxed">
          <strong className="text-brand-dark">Reply from the shop</strong>
          <p>{review.shop_reply}</p>
        </div>
      )}
      <button
        onClick={() => (user ? helpful.mutate(!voted) : navigate('/login'))}
        aria-pressed={voted}
        disabled={helpful.isPending}
        className={`w-fit rounded-full border px-3 py-1.5 text-xs font-bold ${voted ? 'border-brand bg-brand-tint text-brand' : 'border-line text-body'}`}
      >
        Helpful ({count})
      </button>
    </li>
  )
}

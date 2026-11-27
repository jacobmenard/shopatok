import { useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { SearchIcon, TagIcon } from '../../components/icons'
import { Avatar, Chip, EmptyState, ErrorState, LoadMore, PageLoader, Photo } from '../../components/ui'
import { useInfiniteList } from '../../hooks/useInfiniteList'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/useAuth'
import { formatCount } from '../../lib/format'
import type { Category, Shop } from '../../types/api'
import { useFollow } from './useFollow'

const SORTS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'top_rated', label: 'Top rated' },
  { value: 'most_followed', label: 'Most followed' },
] as const

export function ShopsPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const sort = params.get('sort') ?? 'relevance'
  const [draft, setDraft] = useState(q)
  const [syncedQ, setSyncedQ] = useState(q)

  // When the URL query changes from outside (e.g. the header search), show it in the box.
  if (q !== syncedQ) {
    setSyncedQ(q)
    setDraft(q)
  }

  const update = useCallback(
    (patch: Record<string, string>) =>
      setParams((current) => {
        const next = new URLSearchParams(current)
        Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
        return next
      }, { replace: true }),
    [setParams],
  )

  // Debounce typing into the URL so every keystroke isn't a request.
  useEffect(() => {
    if (draft === q) return
    const timer = window.setTimeout(() => update({ q: draft.trim() }), 300)
    return () => window.clearTimeout(timer)
  }, [draft, q, update])

  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => api<{ data: Category[] }>('/categories').then((r) => r.data),
    staleTime: 60 * 60_000,
  })
  const shops = useInfiniteList<Shop>(['shops', q, category, sort], '/shops', { q: q || undefined, category: category || undefined, sort })
  const total = shops.data?.pages[0]?.meta.total

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-extrabold">Find a shop</h1>

      <label className="flex h-12 items-center gap-2.5 rounded-full bg-white px-4 text-muted ring-1 ring-line focus-within:ring-2 focus-within:ring-brand">
        <SearchIcon size={20} />
        <span className="sr-only">Search shops</span>
        <input
          type="search"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Shop name, category or city"
          className="flex-1 bg-transparent text-[15px] text-ink outline-none"
        />
      </label>

      <div role="group" aria-label="Category" className="flex gap-2 overflow-x-auto pb-1">
        <Chip active={!category} onClick={() => update({ category: '' })}>All</Chip>
        {categories.data?.map((c) => (
          <Chip key={c.id} active={category === c.slug} onClick={() => update({ category: c.slug })}>{c.name}</Chip>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p aria-live="polite" className="text-sm text-muted">
          {total !== undefined && <><strong className="text-ink">{total}</strong> {total === 1 ? 'shop' : 'shops'}</>}
        </p>
        <div role="group" aria-label="Sort" className="flex gap-1">
          {SORTS.map((s) => (
            <button
              key={s.value}
              aria-pressed={sort === s.value}
              onClick={() => update({ sort: s.value === 'relevance' ? '' : s.value })}
              className={`h-8 rounded-full px-3 text-xs font-bold ${sort === s.value ? 'bg-brand-soft text-brand-dark' : 'text-muted hover:bg-white'}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {shops.isPending && <PageLoader />}
      {shops.isError && <ErrorState message={shops.error.message} onRetry={() => shops.refetch()} />}
      {shops.isSuccess && shops.items.length === 0 && (
        <EmptyState title="No shops found">Try another name, or browse a category.</EmptyState>
      )}

      <ul className="flex flex-col gap-3">
        {shops.items.map((shop) => <ShopResult key={shop.id} shop={shop} />)}
      </ul>
      <LoadMore setSentinel={shops.setSentinel} loading={shops.isFetchingNextPage} />
    </div>
  )
}

function ShopResult({ shop }: { shop: Shop }) {
  const { user } = useAuth()
  const follow = useFollow(shop.slug)
  const following = !!shop.is_following
  const isOwn = user?.shop?.id === shop.id

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-3.5">
      <div className="flex items-center gap-3">
        <Avatar name={shop.name} url={shop.logo_url} size={52} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Link to={`/shops/${shop.slug}`} className="truncate text-[15px] font-extrabold hover:underline">{shop.name}</Link>
          <span className="text-xs text-muted">{[shop.category?.name, shop.city].filter(Boolean).join(' · ')}</span>
          <span className="flex items-center gap-1 text-xs text-muted">
            <span aria-hidden="true" className="text-star">★</span>
            <strong className="text-ink">{shop.rating.average.toFixed(1)}</strong> ({shop.rating.count}) · {formatCount(shop.followers_count)} followers
          </span>
        </div>
        {!isOwn && (
          <button
            onClick={() => follow.toggle(following)}
            disabled={follow.isPending}
            aria-pressed={following}
            className={`h-9 shrink-0 rounded-full border-[1.5px] border-brand px-3.5 text-[13px] font-bold ${following ? 'bg-white text-brand' : 'bg-brand text-white'}`}
          >
            {following ? 'Following' : 'Follow'}
          </button>
        )}
      </div>
      <Link to={`/shops/${shop.slug}`} className="grid grid-cols-4 gap-1.5" aria-label={`Open ${shop.name}`}>
        {(shop.preview_products ?? []).slice(0, 3).map((p) => (
          <Photo key={p.id} url={p.image_url} alt={p.name} className="aspect-square rounded-lg" />
        ))}
        <span className="flex aspect-square flex-col items-center justify-center rounded-lg bg-surface text-xs font-extrabold">
          <TagIcon size={16} className="text-brand" />
          {shop.products_count ?? 0}
          <span className="text-[11px] font-semibold text-muted">products</span>
        </span>
      </Link>
    </li>
  )
}

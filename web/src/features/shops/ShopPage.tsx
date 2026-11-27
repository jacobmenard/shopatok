import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { PinIcon } from '../../components/icons'
import { Avatar, Button, EmptyState, ErrorState, LoadMore, PageLoader, Photo } from '../../components/ui'
import { useInfiniteList } from '../../hooks/useInfiniteList'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/useAuth'
import { formatCount, formatPeso } from '../../lib/format'
import type { Post, ProductSummary, Shop } from '../../types/api'
import { PostCard } from '../posts/PostCard'
import { useFollow } from './useFollow'

export function ShopPage() {
  const { slug = '' } = useParams()
  const { user } = useAuth()
  const [tab, setTab] = useState<'products' | 'posts'>('products')
  const shop = useQuery({ queryKey: ['shop', slug], queryFn: () => api<{ data: Shop }>(`/shops/${slug}`).then((r) => r.data) })
  const follow = useFollow(slug)

  if (shop.isPending) return <PageLoader />
  if (shop.isError) return <ErrorState message={shop.error.message} onRetry={() => shop.refetch()} />

  const s = shop.data
  const following = !!s.is_following
  const isOwn = user?.shop?.id === s.id

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <section className="overflow-hidden rounded-2xl border border-line bg-white">
        <Photo url={s.banner_url} alt="" className="h-40 w-full md:h-56" />
        <div className="flex flex-col gap-4 px-5 pb-5">
          <div className="-mt-10 w-fit rounded-full border-4 border-white"><Avatar name={s.name} url={s.logo_url} size={80} /></div>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-extrabold">{s.name}</h1>
              <span className="flex items-center gap-1.5 text-sm text-muted"><PinIcon size={15} />{[s.category?.name, s.city].filter(Boolean).join(' · ')}</span>
              {s.description && <p className="mt-1 max-w-xl text-sm leading-relaxed">{s.description}</p>}
            </div>
            {!isOwn && (
              <Button variant={following ? 'secondary' : 'primary'} onClick={() => follow.toggle(following)} loading={follow.isPending} aria-pressed={following}>
                {following ? 'Following' : 'Follow'}
              </Button>
            )}
          </div>
          <dl className="flex flex-wrap gap-6 text-sm text-muted">
            <div><dt className="sr-only">Followers</dt><dd><strong className="text-[15px] text-ink">{formatCount(s.followers_count)}</strong> followers</dd></div>
            <div><dt className="sr-only">Products</dt><dd><strong className="text-[15px] text-ink">{s.products_count ?? 0}</strong> products</dd></div>
            <div><dt className="sr-only">Rating</dt><dd><span aria-hidden="true" className="text-star">★ </span><strong className="text-[15px] text-ink">{s.rating.average.toFixed(1)}</strong> ({s.rating.count} reviews)</dd></div>
          </dl>
        </div>
      </section>

      <div role="tablist" aria-label="Shop sections" className="grid grid-cols-2 border-b border-line">
        {(['products', 'posts'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`h-12 border-b-[3px] text-sm font-bold capitalize ${tab === t ? 'border-brand text-brand' : 'border-transparent text-muted'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'products' ? <ShopProducts slug={slug} /> : <ShopPosts slug={slug} />}
    </div>
  )
}

function ShopProducts({ slug }: { slug: string }) {
  const products = useInfiniteList<ProductSummary>(['shop-products', slug], `/shops/${slug}/products`)

  if (products.isPending) return <PageLoader />
  if (products.isError) return <ErrorState message={products.error.message} onRetry={() => products.refetch()} />
  if (products.items.length === 0) return <EmptyState title="No products yet" />

  return (
    <>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {products.items.map((p) => (
          <li key={p.id}>
            <Link to={`/shops/${slug}/products/${p.slug}`} className="flex flex-col gap-1.5">
              <Photo url={p.image_url} alt={p.name} className="aspect-square rounded-xl" />
              <span className="text-sm font-semibold leading-snug">{p.name}</span>
              <span className="text-[15px] font-extrabold text-brand">{formatPeso(p.price_cents)}</span>
              {p.rating.count > 0 && (
                <span className="text-xs text-muted"><span aria-hidden="true" className="text-star">★ </span>{p.rating.average.toFixed(1)} ({p.rating.count})</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
      <LoadMore setSentinel={products.setSentinel} loading={products.isFetchingNextPage} />
    </>
  )
}

function ShopPosts({ slug }: { slug: string }) {
  const posts = useInfiniteList<Post>(['posts', 'shop', slug], `/shops/${slug}/posts`)

  if (posts.isPending) return <PageLoader />
  if (posts.isError) return <ErrorState message={posts.error.message} onRetry={() => posts.refetch()} />
  if (posts.items.length === 0) return <EmptyState title="No posts yet" />

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      {posts.items.map((post) => <PostCard key={post.id} post={post} />)}
      <LoadMore setSentinel={posts.setSentinel} loading={posts.isFetchingNextPage} />
    </div>
  )
}

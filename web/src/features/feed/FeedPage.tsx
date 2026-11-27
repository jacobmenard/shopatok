import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Chip, EmptyState, ErrorState, LoadMore, PageLoader } from '../../components/ui'
import { useInfiniteList } from '../../hooks/useInfiniteList'
import { api } from '../../lib/api'
import type { Category, Post } from '../../types/api'
import { PostCard } from '../posts/PostCard'

export function FeedPage() {
  const [category, setCategory] = useState<string>('')
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => api<{ data: Category[] }>('/categories').then((r) => r.data),
    staleTime: 60 * 60_000,
  })
  const feed = useInfiniteList<Post>(['posts', 'feed', category], '/feed', { category: category || undefined })

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <h1 className="sr-only">Feed</h1>
      <div role="group" aria-label="Filter by category" className="flex gap-2 overflow-x-auto pb-1">
        <Chip active={category === ''} onClick={() => setCategory('')}>All</Chip>
        {categories.data?.map((c) => (
          <Chip key={c.id} active={category === c.slug} onClick={() => setCategory(c.slug)}>{c.name}</Chip>
        ))}
      </div>

      {feed.isPending && <PageLoader />}
      {feed.isError && <ErrorState message={feed.error.message} onRetry={() => feed.refetch()} />}
      {feed.isSuccess && feed.items.length === 0 && (
        <EmptyState title="Nothing patok here yet">Check back soon, or browse shops in the meantime.</EmptyState>
      )}

      {feed.items.map((post) => <PostCard key={post.id} post={post} />)}

      <LoadMore setSentinel={feed.setSentinel} loading={feed.isFetchingNextPage} />
    </div>
  )
}

import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Paginated } from '../types/api'

/**
 * Paginated Laravel resource list. Attach `setSentinel` to an element at the
 * end of the list and the next page loads as it nears the viewport.
 */
export function useInfiniteList<T>(queryKey: QueryKey, path: string, query: Record<string, string | number | undefined> = {}) {
  const result = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam, signal }) => api<Paginated<T>>(path, { query: { ...query, page: pageParam }, signal }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  })

  const [sentinel, setSentinel] = useState<HTMLElement | null>(null)
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = result

  useEffect(() => {
    if (!sentinel || !hasNextPage) return

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !isFetchingNextPage) fetchNextPage()
    }, { rootMargin: '400px' })

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [sentinel, hasNextPage, isFetchingNextPage, fetchNextPage])

  return { ...result, items: result.data?.pages.flatMap((page) => page.data) ?? [], setSentinel }
}

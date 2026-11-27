import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { Paginated } from '../types/api'

/**
 * Laravel paginated resource list for FlatList: pass `items` as data,
 * `loadMore` to onEndReached, and `refresh` to RefreshControl.
 */
export function usePagedList<T>(queryKey: QueryKey, path: string, query: Record<string, string | number | undefined> = {}, enabled = true) {
  const result = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam, signal }) => api<Paginated<T>>(path, { query: { ...query, page: pageParam }, signal }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
    enabled,
  })

  return {
    ...result,
    items: result.data?.pages.flatMap((page) => page.data) ?? [],
    total: result.data?.pages[0]?.meta.total,
    loadMore: () => {
      if (result.hasNextPage && !result.isFetchingNextPage) result.fetchNextPage()
    },
    refresh: () => {
      result.refetch()
    },
  }
}

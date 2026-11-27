import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Chip, Empty, ErrorView, Loading, Photo, Stars } from '../../../../../components/ui'
import { api } from '../../../../../lib/api'
import { formatDate } from '../../../../../lib/format'
import { useAuth } from '../../../../../lib/useAuth'
import { colors, radius } from '../../../../../theme'
import type { Review, ReviewPage } from '../../../../../types/api'

const FILTERS = [
  { key: 'all', label: 'All', query: {} },
  { key: 'photos', label: 'With photos', query: { filter: 'with_photos' } },
  { key: '5', label: '5 stars', query: { rating: 5 } },
  { key: 'low', label: '1–3 stars', query: { filter: 'low' } },
] as const

export default function ReviewsScreen() {
  const { slug, productSlug } = useLocalSearchParams<{ slug: string; productSlug: string }>()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>('all')
  const active = FILTERS.find((f) => f.key === filter)!

  const reviews = useInfiniteQuery({
    queryKey: ['reviews', slug, productSlug, filter],
    queryFn: ({ pageParam }) => api<ReviewPage>(`/shops/${slug}/products/${productSlug}/reviews`, { query: { ...active.query, page: pageParam } }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  })

  if (reviews.isPending) return <Loading />
  if (reviews.isError) return <ErrorView message={reviews.error.message} onRetry={() => reviews.refetch()} />

  const summary = reviews.data.pages[0].summary
  const items = reviews.data.pages.flatMap((p) => p.data)
  const max = Math.max(1, ...Object.values(summary.distribution))

  const header = (
    <View style={{ gap: 12, paddingBottom: 8 }}>
      <View style={styles.summary}>
        <View style={styles.average}>
          <Text style={styles.big}>{summary.average.toFixed(1)}</Text>
          <Stars value={summary.average} />
          <Text style={styles.muted}>{summary.count} reviews</Text>
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          {(['5', '4', '3', '2', '1'] as const).map((stars) => (
            <View key={stars} style={styles.barRow} accessible accessibilityLabel={`${stars} stars: ${summary.distribution[stars]}`}>
              <Text style={styles.barLabel}>{stars}</Text>
              <View style={styles.barTrack}><View style={[styles.barFill, { width: `${(summary.distribution[stars] / max) * 100}%` }]} /></View>
              <Text style={styles.barCount}>{summary.distribution[stars]}</Text>
            </View>
          ))}
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {FILTERS.map((f) => <Chip key={f.key} label={f.label} active={filter === f.key} onPress={() => setFilter(f.key)} />)}
      </ScrollView>
    </View>
  )

  return (
    <FlatList
      data={items}
      keyExtractor={(r) => String(r.id)}
      ListHeaderComponent={header}
      contentContainerStyle={{ padding: 16, backgroundColor: colors.white, flexGrow: 1 }}
      renderItem={({ item }) => <ReviewRow review={item} />}
      onEndReached={() => reviews.hasNextPage && !reviews.isFetchingNextPage && reviews.fetchNextPage()}
      ListEmptyComponent={<Empty title="No reviews here yet">Reviews come from customers who received this item.</Empty>}
      ListFooterComponent={reviews.isFetchingNextPage ? <ActivityIndicator color={colors.brand} /> : undefined}
    />
  )
}

function ReviewRow({ review }: { review: Review }) {
  const { user } = useAuth()
  const [voted, setVoted] = useState(review.voted_helpful)
  const [count, setCount] = useState(review.helpful_count)

  const helpful = useMutation({
    mutationFn: (vote: boolean) => api<{ voted_helpful: boolean; helpful_count: number }>(`/reviews/${review.id}/helpful`, { method: vote ? 'POST' : 'DELETE' }),
    onSuccess: (r) => { setVoted(r.voted_helpful); setCount(r.helpful_count) },
  })

  return (
    <View style={styles.review}>
      <View style={styles.reviewHead}>
        <Text style={styles.author}>{review.author_name}</Text>
        <Stars value={review.rating} size={12} />
        <Text style={styles.muted}>{formatDate(review.created_at)}</Text>
      </View>
      <Text style={styles.muted}><Text style={{ color: colors.success, fontWeight: '700' }}>Verified purchase</Text> · {review.variant_name}</Text>
      {review.tags.length > 0 && (
        <View style={styles.tags}>
          {review.tags.map((tag) => <Text key={tag} style={styles.tag}>{tag}</Text>)}
        </View>
      )}
      {review.body && <Text style={styles.body}>{review.body}</Text>}
      {!!review.photos?.length && (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {review.photos.map((photo) => <Photo key={photo.id} url={photo.url} label="Customer photo" style={styles.photo} />)}
        </View>
      )}
      {review.shop_reply && (
        <View style={styles.reply}>
          <Text style={{ fontWeight: '700', color: colors.brandDark, fontSize: 13 }}>Reply from the shop</Text>
          <Text style={styles.body}>{review.shop_reply}</Text>
        </View>
      )}
      <Pressable
        onPress={() => (user ? helpful.mutate(!voted) : router.push('/login'))}
        disabled={helpful.isPending}
        accessibilityRole="button"
        accessibilityState={{ selected: voted }}
        style={[styles.helpful, voted && { borderColor: colors.brand, backgroundColor: colors.brandTint }]}
      >
        <Text style={[styles.helpfulText, voted && { color: colors.brand }]}>Helpful ({count})</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  average: { width: 96, alignItems: 'center', gap: 4 },
  big: { fontSize: 40, fontWeight: '800', color: colors.ink },
  muted: { fontSize: 12, color: colors.muted },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barLabel: { width: 10, fontSize: 12, fontWeight: '700', color: colors.muted, textAlign: 'right' },
  barTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.surface, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: colors.star },
  barCount: { width: 26, fontSize: 12, color: colors.muted, textAlign: 'right' },
  review: { gap: 8, paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.line },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  author: { fontSize: 14, fontWeight: '700', color: colors.ink },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { fontSize: 12, fontWeight: '600', color: colors.brandDark, backgroundColor: colors.brandTint, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, overflow: 'hidden' },
  body: { fontSize: 14, lineHeight: 21, color: colors.ink },
  photo: { width: 64, height: 64, borderRadius: radius.sm },
  reply: { padding: 10, borderRadius: 10, backgroundColor: colors.brandTint, gap: 2 },
  helpful: { alignSelf: 'flex-start', minHeight: 34, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, justifyContent: 'center' },
  helpfulText: { fontSize: 12, fontWeight: '700', color: colors.body },
})

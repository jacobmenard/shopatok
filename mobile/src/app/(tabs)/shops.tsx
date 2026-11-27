import Ionicons from '@expo/vector-icons/Ionicons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { Avatar, Chip, Empty, ErrorView, Loading, Photo } from '../../components/ui'
import { usePagedList } from '../../hooks/usePagedList'
import { api } from '../../lib/api'
import { formatCount } from '../../lib/format'
import { useAuth } from '../../lib/useAuth'
import { colors, radius } from '../../theme'
import type { Category, Shop } from '../../types/api'

const SORTS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'top_rated', label: 'Top rated' },
  { value: 'most_followed', label: 'Most followed' },
] as const

export default function ShopsScreen() {
  const params = useLocalSearchParams<{ q?: string }>()
  const [draft, setDraft] = useState(params.q ?? '')
  const [q, setQ] = useState(params.q ?? '')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState<(typeof SORTS)[number]['value']>('relevance')

  useEffect(() => {
    const timer = setTimeout(() => setQ(draft.trim()), 300)
    return () => clearTimeout(timer)
  }, [draft])

  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => api<{ data: Category[] }>('/categories').then((r) => r.data),
    staleTime: 60 * 60_000,
  })
  const shops = usePagedList<Shop>(['shops', q, category, sort], '/shops', { q: q || undefined, category: category || undefined, sort })

  return (
    <View style={styles.screen}>
      <View style={styles.top}>
        <View style={styles.search}>
          <Ionicons name="search" size={20} color={colors.muted} />
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Search shop name, category or city"
            placeholderTextColor="#78716C"
            accessibilityLabel="Search shops"
            returnKeyType="search"
            autoCorrect={false}
            style={styles.searchInput}
          />
          {draft.length > 0 && (
            <Pressable onPress={() => setDraft('')} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={8}>
              <Ionicons name="close-circle" size={20} color={colors.muted} />
            </Pressable>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Chip label="All" active={!category} onPress={() => setCategory('')} />
          {categories.data?.map((c) => <Chip key={c.id} label={c.name} active={category === c.slug} onPress={() => setCategory(c.slug)} />)}
        </ScrollView>
        <View style={styles.sortRow}>
          <Text style={styles.count} accessibilityLiveRegion="polite">
            {shops.total !== undefined ? `${shops.total} ${shops.total === 1 ? 'shop' : 'shops'}` : ' '}
          </Text>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {SORTS.map((s) => (
              <Pressable key={s.value} onPress={() => setSort(s.value)} accessibilityRole="button" accessibilityState={{ selected: sort === s.value }}
                style={[styles.sort, sort === s.value && { backgroundColor: colors.brandSoft }]}>
                <Text style={[styles.sortText, sort === s.value && { color: colors.brandDark }]}>{s.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      {shops.isPending ? (
        <Loading />
      ) : shops.isError ? (
        <ErrorView message={shops.error.message} onRetry={shops.refresh} />
      ) : (
        <FlatList
          data={shops.items}
          keyExtractor={(shop) => String(shop.id)}
          renderItem={({ item }) => <ShopRow shop={item} />}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          onEndReached={shops.loadMore}
          onEndReachedThreshold={0.6}
          refreshControl={<RefreshControl refreshing={shops.isRefetching && !shops.isFetchingNextPage} onRefresh={shops.refresh} tintColor={colors.brand} />}
          ListEmptyComponent={<Empty title="No shops found">Try another name, or browse a category.</Empty>}
          ListFooterComponent={shops.isFetchingNextPage ? <ActivityIndicator color={colors.brand} /> : undefined}
        />
      )}
    </View>
  )
}

function ShopRow({ shop }: { shop: Shop }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const following = !!shop.is_following
  const isOwn = user?.shop?.id === shop.id

  const follow = useMutation({
    mutationFn: () => api(`/shops/${shop.slug}/follow`, { method: following ? 'DELETE' : 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shops'] }),
  })

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Avatar name={shop.name} url={shop.logo_url} size={52} />
        <View style={{ flex: 1, gap: 2 }}>
          <Link href={{ pathname: '/shops/[slug]', params: { slug: shop.slug } }} style={styles.shopName}>{shop.name}</Link>
          <Text style={styles.meta}>{[shop.category?.name, shop.city].filter(Boolean).join(' · ')}</Text>
          <Text style={styles.meta}>
            <Text style={{ color: colors.star }}>★ </Text>
            <Text style={{ color: colors.ink, fontWeight: '700' }}>{shop.rating.average.toFixed(1)}</Text> ({shop.rating.count}) · {formatCount(shop.followers_count)} followers
          </Text>
        </View>
        {!isOwn && (
          <Pressable
            onPress={() => (user ? follow.mutate() : router.push('/login'))}
            disabled={follow.isPending}
            accessibilityRole="button"
            accessibilityState={{ selected: following }}
            style={[styles.follow, !following && { backgroundColor: colors.brand }]}
          >
            <Text style={[styles.followText, !following && { color: colors.white }]}>{following ? 'Following' : 'Follow'}</Text>
          </Pressable>
        )}
      </View>
      <Link href={{ pathname: '/shops/[slug]', params: { slug: shop.slug } }} asChild>
        <Pressable style={styles.previews} accessibilityLabel={`Open ${shop.name}`}>
          {(shop.preview_products ?? []).slice(0, 3).map((p) => <Photo key={p.id} url={p.image_url} label={p.name} style={styles.preview} />)}
          <View style={[styles.preview, styles.previewCount]}>
            <Text style={{ fontWeight: '800', color: colors.ink }}>{shop.products_count ?? 0}</Text>
            <Text style={{ fontSize: 11, color: colors.muted }}>products</Text>
          </View>
        </Pressable>
      </Link>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  top: { backgroundColor: colors.white, paddingHorizontal: 16, paddingTop: 12, gap: 12, borderBottomWidth: 1, borderColor: colors.line },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, borderRadius: radius.pill, backgroundColor: colors.surface, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontSize: 15, color: colors.ink },
  sortRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 8 },
  count: { fontSize: 13, color: colors.muted },
  sort: { height: 32, paddingHorizontal: 10, borderRadius: radius.pill, justifyContent: 'center' },
  sortText: { fontSize: 12, fontWeight: '700', color: colors.muted },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 12, gap: 10 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  shopName: { fontSize: 15, fontWeight: '800', color: colors.ink },
  meta: { fontSize: 12, color: colors.muted },
  follow: { height: 36, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.brand, justifyContent: 'center' },
  followText: { fontSize: 13, fontWeight: '700', color: colors.brand },
  previews: { flexDirection: 'row', gap: 6 },
  preview: { flex: 1, aspectRatio: 1, borderRadius: radius.sm },
  previewCount: { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
})

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, router, Stack, useLocalSearchParams } from 'expo-router'
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { Avatar, Button, Empty, ErrorView, Loading, Photo } from '../../../components/ui'
import { usePagedList } from '../../../hooks/usePagedList'
import { api } from '../../../lib/api'
import { formatCount, formatPeso } from '../../../lib/format'
import { useAuth } from '../../../lib/useAuth'
import { colors, radius } from '../../../theme'
import type { ProductSummary, Shop } from '../../../types/api'

export default function ShopScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const shop = useQuery({ queryKey: ['shop', slug], queryFn: () => api<{ data: Shop }>(`/shops/${slug}`).then((r) => r.data) })
  const products = usePagedList<ProductSummary>(['shop-products', slug], `/shops/${slug}/products`)

  const follow = useMutation({
    mutationFn: (follow: boolean) => api(`/shops/${slug}/follow`, { method: follow ? 'POST' : 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shop', slug] })
      queryClient.invalidateQueries({ queryKey: ['shops'] })
    },
  })

  if (shop.isPending) return <Loading />
  if (shop.isError) return <ErrorView message={shop.error.message} onRetry={() => shop.refetch()} />

  const s = shop.data
  const following = !!s.is_following

  const header = (
    <View style={{ gap: 14, marginBottom: 12 }}>
      <Photo url={s.banner_url} label={`${s.name} banner`} style={styles.banner} />
      <View style={{ paddingHorizontal: 16, gap: 10 }}>
        <View style={styles.avatarRing}><Avatar name={s.name} url={s.logo_url} size={76} /></View>
        <Text style={styles.name} accessibilityRole="header">{s.name}</Text>
        <Text style={styles.meta}>{[s.category?.name, s.city].filter(Boolean).join(' · ')}</Text>
        {s.description && <Text style={styles.description}>{s.description}</Text>}
        <View style={styles.stats}>
          <Text style={styles.meta}><Text style={styles.stat}>{formatCount(s.followers_count)}</Text> followers</Text>
          <Text style={styles.meta}><Text style={styles.stat}>{s.products_count ?? 0}</Text> products</Text>
          <Text style={styles.meta}><Text style={{ color: colors.star }}>★ </Text><Text style={styles.stat}>{s.rating.average.toFixed(1)}</Text> ({s.rating.count} reviews)</Text>
        </View>
        {user?.shop?.id !== s.id && (
          <Button
            title={following ? 'Following' : 'Follow'}
            variant={following ? 'secondary' : 'primary'}
            loading={follow.isPending}
            onPress={() => (user ? follow.mutate(!following) : router.push('/login'))}
          />
        )}
        <Text style={styles.section}>Products</Text>
      </View>
    </View>
  )

  return (
    <>
      <Stack.Screen options={{ title: s.name }} />
      <FlatList
        data={products.items}
        keyExtractor={(p) => String(p.id)}
        numColumns={2}
        ListHeaderComponent={header}
        columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
        contentContainerStyle={{ gap: 16, paddingBottom: 32 }}
        onEndReached={products.loadMore}
        ListEmptyComponent={products.isPending ? <ActivityIndicator color={colors.brand} /> : <Empty title="No products yet" />}
        ListFooterComponent={products.isFetchingNextPage ? <ActivityIndicator color={colors.brand} /> : undefined}
        renderItem={({ item }) => (
          <Link href={{ pathname: '/shops/[slug]/products/[productSlug]', params: { slug: s.slug, productSlug: item.slug } }} asChild>
            <Pressable style={styles.product} accessibilityRole="link" accessibilityLabel={`${item.name}, ${formatPeso(item.price_cents)}`}>
              <Photo url={item.image_url} label={item.name} style={styles.productImage} />
              <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
              <Text style={styles.price}>{formatPeso(item.price_cents)}</Text>
              {item.rating.count > 0 && <Text style={styles.meta}><Text style={{ color: colors.star }}>★ </Text>{item.rating.average.toFixed(1)} ({item.rating.count})</Text>}
            </Pressable>
          </Link>
        )}
      />
    </>
  )
}

const styles = StyleSheet.create({
  banner: { width: '100%', height: 150 },
  avatarRing: { marginTop: -54, alignSelf: 'flex-start', borderRadius: 50, borderWidth: 4, borderColor: colors.surface },
  name: { fontSize: 22, fontWeight: '800', color: colors.ink },
  meta: { fontSize: 13, color: colors.muted },
  description: { fontSize: 14, lineHeight: 21, color: colors.ink },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  stat: { fontSize: 15, fontWeight: '800', color: colors.ink },
  section: { fontSize: 17, fontWeight: '800', color: colors.ink, marginTop: 8 },
  product: { flex: 1, gap: 4 },
  productImage: { width: '100%', aspectRatio: 1, borderRadius: radius.md },
  productName: { fontSize: 14, fontWeight: '600', color: colors.ink },
  price: { fontSize: 15, fontWeight: '800', color: colors.brand },
})

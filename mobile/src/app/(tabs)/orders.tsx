import { Link, router } from 'expo-router'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { OrderStatusPill } from '../../components/OrderStatusPill'
import { Button, Empty, ErrorView, Loading } from '../../components/ui'
import { usePagedList } from '../../hooks/usePagedList'
import { formatDateTime, formatPeso } from '../../lib/format'
import { useAuth } from '../../lib/useAuth'
import { colors, radius } from '../../theme'
import type { Order } from '../../types/api'

export default function OrdersScreen() {
  const { user, ready } = useAuth()
  const orders = usePagedList<Order>(['orders'], '/orders', {}, !!user)

  if (!ready) return <Loading />
  if (!user) return <Empty title="Sign in to see your orders"><Button title="Sign in" onPress={() => router.push('/login')} /></Empty>
  if (orders.isPending) return <Loading />
  if (orders.isError) return <ErrorView message={orders.error.message} onRetry={orders.refresh} />

  return (
    <FlatList
      data={orders.items}
      keyExtractor={(o) => String(o.id)}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      onEndReached={orders.loadMore}
      refreshControl={<RefreshControl refreshing={orders.isRefetching && !orders.isFetchingNextPage} onRefresh={orders.refresh} tintColor={colors.brand} />}
      ListEmptyComponent={<Empty title="No orders yet">Find something patok in the feed.</Empty>}
      ListFooterComponent={orders.isFetchingNextPage ? <ActivityIndicator color={colors.brand} /> : undefined}
      renderItem={({ item: o }) => (
        <Link href={{ pathname: '/orders/[id]', params: { id: String(o.id) } }} asChild>
          <Pressable style={styles.card} accessibilityRole="link">
            <View style={styles.row}>
              <Text style={styles.shop}>{o.shop?.name}</Text>
              <OrderStatusPill status={o.status} />
            </View>
            <Text style={styles.items} numberOfLines={2}>{o.items?.map((i) => `${i.product_name} ×${i.quantity}`).join(', ')}</Text>
            <View style={styles.row}>
              <Text style={styles.meta}>{o.order_no} · {formatDateTime(o.timeline.placed_at)}</Text>
              <Text style={styles.total}>{formatPeso(o.total_cents)}</Text>
            </View>
          </Pressable>
        </Link>
      )}
    />
  )
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 14, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  shop: { fontSize: 15, fontWeight: '800', color: colors.ink, flex: 1 },
  items: { fontSize: 13, color: colors.muted },
  meta: { fontSize: 12, color: colors.muted, flex: 1 },
  total: { fontSize: 15, fontWeight: '800', color: colors.ink },
})

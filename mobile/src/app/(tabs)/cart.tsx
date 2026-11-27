import Ionicons from '@expo/vector-icons/Ionicons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Button, Card, Empty, ErrorView, Loading, Photo } from '../../components/ui'
import { api, ApiError } from '../../lib/api'
import { formatPeso } from '../../lib/format'
import { useAuth } from '../../lib/useAuth'
import { colors, radius } from '../../theme'
import type { Cart, CartItem, Order } from '../../types/api'

export default function CartScreen() {
  const { user, ready } = useAuth()
  const queryClient = useQueryClient()
  const cart = useQuery({ queryKey: ['cart'], queryFn: () => api<Cart>('/cart'), enabled: !!user })

  const update = useMutation({
    mutationFn: ({ id, quantity }: { id: number; quantity: number }) => api<Cart>(`/cart/items/${id}`, { method: 'PATCH', body: { quantity } }),
    onSuccess: (data) => queryClient.setQueryData(['cart'], data),
  })
  const remove = useMutation({
    mutationFn: (id: number) => api(`/cart/items/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cart'] }),
  })
  const checkout = useMutation({
    mutationFn: () => api<{ data: Order[] }>('/checkout', { method: 'POST', body: { payment_method: 'cod' } }),
    onSuccess: ({ data }) => {
      queryClient.invalidateQueries({ queryKey: ['cart'] })
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      if (data.length === 1) router.push({ pathname: '/orders/[id]', params: { id: String(data[0].id) } })
      else router.push('/orders')
    },
  })

  if (!ready) return <Loading />
  if (!user) {
    return (
      <Empty title="Sign in to see your cart">
        <Button title="Sign in" onPress={() => router.push('/login')} />
      </Empty>
    )
  }
  if (cart.isPending) return <Loading />
  if (cart.isError) return <ErrorView message={cart.error.message} onRetry={() => cart.refetch()} />

  const { data: items, summary } = cart.data
  if (items.length === 0) {
    return (
      <Empty title="Your cart is empty">
        <Button title="Browse the feed" variant="secondary" onPress={() => router.push('/')} />
      </Empty>
    )
  }

  const groups = Object.values(
    items.reduce<Record<number, { name: string; items: CartItem[] }>>((acc, item) => {
      acc[item.shop.id] ??= { name: item.shop.name, items: [] }
      acc[item.shop.id].items.push(item)
      return acc
    }, {}),
  )
  const checkoutError = checkout.error instanceof ApiError ? checkout.error.messages() : []

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {summary.shops_count > 1 && <Text style={styles.note}>Items from {summary.shops_count} shops become {summary.shops_count} separate orders.</Text>}
        {groups.map((group) => (
          <Card key={group.name} style={{ gap: 12 }}>
            <Text style={styles.shop}>{group.name}</Text>
            {group.items.map((item) => (
              <View key={item.id} style={styles.row}>
                <Photo url={item.product.image_url} label={item.product.name} style={styles.thumb} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.name} numberOfLines={1}>{item.product.name}</Text>
                  <Text style={styles.meta}>{item.variant.name} · {formatPeso(item.unit_price_cents)}</Text>
                  <View style={styles.qty}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Decrease quantity" hitSlop={6}
                      onPress={() => (item.quantity > 1 ? update.mutate({ id: item.id, quantity: item.quantity - 1 }) : remove.mutate(item.id))}>
                      <Ionicons name={item.quantity > 1 ? 'remove-circle-outline' : 'trash-outline'} size={24} color={colors.muted} />
                    </Pressable>
                    <Text style={styles.qtyText} accessibilityLabel={`Quantity ${item.quantity}`}>{item.quantity}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Increase quantity" hitSlop={6} disabled={item.quantity >= item.variant.stock}
                      onPress={() => update.mutate({ id: item.id, quantity: item.quantity + 1 })}>
                      <Ionicons name="add-circle-outline" size={24} color={item.quantity >= item.variant.stock ? colors.disabled : colors.ink} />
                    </Pressable>
                  </View>
                </View>
                <Text style={styles.total}>{formatPeso(item.line_total_cents)}</Text>
              </View>
            ))}
          </Card>
        ))}

        <Card style={{ gap: 10 }}>
          <Text style={styles.shop}>Payment</Text>
          <View style={styles.method}>
            <Ionicons name="radio-button-on" size={22} color={colors.brand} />
            <View>
              <Text style={styles.name}>Cash on Delivery</Text>
              <Text style={styles.meta}>Pay the rider when your order arrives</Text>
            </View>
          </View>
          <Text style={styles.meta}>GCash and card payments are coming soon.</Text>
        </Card>

        <View style={styles.notice}>
          <Ionicons name="bicycle-outline" size={20} color={colors.brandDark} />
          <Text style={styles.noticeText}>You book your own rider (Maxim or any app) once the shop marks the order ready. The delivery fee is paid to the rider.</Text>
        </View>
        {update.error instanceof ApiError && <Text style={styles.error}>{update.error.field('quantity') ?? update.error.message}</Text>}
      </ScrollView>

      <View style={styles.footer}>
        {checkoutError.map((m) => <Text key={m} style={styles.error}>{m}</Text>)}
        <View style={styles.footerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.meta}>Total ({summary.items_count} items)</Text>
            <Text style={styles.grand}>{formatPeso(summary.subtotal_cents)}</Text>
          </View>
          <Button title="Place order" onPress={() => checkout.mutate()} loading={checkout.isPending} style={{ flex: 1.3 }} />
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  note: { fontSize: 12, color: colors.muted },
  shop: { fontSize: 15, fontWeight: '800', color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 60, height: 60, borderRadius: radius.sm },
  name: { fontSize: 14, fontWeight: '600', color: colors.ink },
  meta: { fontSize: 12, color: colors.muted },
  qty: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  qtyText: { fontSize: 15, fontWeight: '700', minWidth: 18, textAlign: 'center' },
  total: { fontSize: 14, fontWeight: '800', color: colors.ink },
  method: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.brand, backgroundColor: colors.brandTint },
  notice: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: radius.md, backgroundColor: colors.brandSoft },
  noticeText: { flex: 1, fontSize: 12, lineHeight: 18, color: colors.brandDark },
  footer: { padding: 16, gap: 8, backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.line },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grand: { fontSize: 22, fontWeight: '800', color: colors.ink },
  error: { fontSize: 13, fontWeight: '600', color: colors.danger },
})

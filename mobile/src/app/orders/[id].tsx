import Ionicons from '@expo/vector-icons/Ionicons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as Clipboard from 'expo-clipboard'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { OrderStatusPill } from '../../components/OrderStatusPill'
import { Button, Card, ErrorView, Loading } from '../../components/ui'
import { api } from '../../lib/api'
import { formatDateTime, formatPeso } from '../../lib/format'
import { colors, radius } from '../../theme'
import type { Order } from '../../types/api'

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const queryClient = useQueryClient()
  const [copied, setCopied] = useState<string | null>(null)

  const order = useQuery({ queryKey: ['order', id], queryFn: () => api<{ data: Order }>(`/orders/${id}`).then((r) => r.data) })
  const cancel = useMutation({
    mutationFn: () => api<{ data: Order }>(`/orders/${id}/cancel`, { method: 'POST' }),
    onSuccess: (r) => {
      queryClient.setQueryData(['order', id], r.data)
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })

  const copy = async (key: string, text: string) => {
    await Clipboard.setStringAsync(text)
    setCopied(key)
    setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000)
  }

  if (order.isPending) return <Loading />
  if (order.isError) return <ErrorView message={order.error.message} onRetry={() => order.refetch()} />

  const o = order.data
  const showCode = (o.status === 'confirmed' || o.status === 'ready_for_pickup') && !!o.transaction_code
  const steps = [
    { label: 'Order placed', at: o.timeline.placed_at },
    { label: 'Confirmed by shop', at: o.timeline.confirmed_at },
    { label: 'Ready for pickup', at: o.timeline.ready_at, note: o.status === 'ready_for_pickup' ? 'Book your rider now' : undefined },
    { label: 'Picked up by rider', at: o.timeline.picked_up_at, note: o.status === 'ready_for_pickup' ? 'The shop checks your code' : undefined },
    { label: 'Delivered', at: o.timeline.delivered_at },
  ]
  const current = steps.findIndex((s) => !s.at)

  return (
    <>
      <Stack.Screen options={{ title: o.order_no }} />
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 12 }}
        refreshControl={<RefreshControl refreshing={order.isRefetching} onRefresh={() => {
          order.refetch()
        }} tintColor={colors.brand} />}
      >
        <View style={styles.headRow}>
          <Text style={styles.muted}>{o.shop?.name} · Cash on Delivery</Text>
          <OrderStatusPill status={o.status} />
        </View>

        {showCode && (
          <View style={styles.codeCard} accessible accessibilityLabel={`Transaction code ${o.transaction_code!.split('').join(' ')}`}>
            <Text style={styles.codeLabel}>TRANSACTION CODE</Text>
            <View style={styles.codeRow}>
              <Text style={styles.code} selectable>{o.transaction_code}</Text>
              <Pressable onPress={() => copy('code', o.transaction_code!)} accessibilityRole="button" accessibilityLabel="Copy transaction code" style={styles.copy}>
                <Ionicons name={copied === 'code' ? 'checkmark' : 'copy-outline'} size={16} color={colors.ink} />
                <Text style={styles.copyText}>{copied === 'code' ? 'Copied' : 'Copy'}</Text>
              </Pressable>
            </View>
            <Text style={styles.codeNote}>Give this code to your rider. The shop releases your items only to a rider who shows it.</Text>
          </View>
        )}

        {o.status === 'ready_for_pickup' && o.shop && (
          <Card style={{ gap: 10 }}>
            <Text style={styles.title}>Book your rider</Text>
            {['Open Maxim or any rider app and book a delivery.', 'Set the pickup to the shop address below and the drop-off to your address.', 'Send the rider your transaction code. Pay the delivery fee to the rider.'].map((step, i) => (
              <Text key={step} style={styles.body}>{i + 1}. {step}</Text>
            ))}
            <View style={styles.address}>
              <Ionicons name="location-outline" size={20} color={colors.brand} />
              <View style={{ flex: 1 }}>
                <Text style={styles.addressLabel}>PICKUP · {o.shop.name.toUpperCase()}</Text>
                <Text style={styles.body} selectable>{o.shop.pickup_address}</Text>
                {o.shop.landmark && <Text style={styles.muted}>{o.shop.landmark}</Text>}
                {o.shop.pickup_hours && <Text style={styles.muted}>Pickup hours: {o.shop.pickup_hours}</Text>}
              </View>
              <Button title={copied === 'address' ? 'Copied' : 'Copy'} variant="secondary" onPress={() => copy('address', o.shop!.pickup_address)} style={{ minHeight: 38, paddingHorizontal: 12 }} />
            </View>
          </Card>
        )}

        <Card>
          <Text style={[styles.title, { marginBottom: 10 }]}>Order status</Text>
          {o.status === 'cancelled' ? (
            <Text style={{ color: colors.danger }}>Cancelled{o.timeline.cancelled_at ? ` ${formatDateTime(o.timeline.cancelled_at)}` : ''}{o.cancel_reason ? ` · ${o.cancel_reason}` : ''}</Text>
          ) : (
            steps.map((step, index) => {
              const done = !!step.at
              const isCurrent = index === current
              return (
                <View key={step.label} style={styles.step} accessible accessibilityLabel={`${step.label}, ${done ? 'done' : isCurrent ? 'current step' : 'not yet'}`}>
                  <View style={{ alignItems: 'center', width: 22 }}>
                    <View style={[styles.dot, done && { backgroundColor: colors.success, borderColor: colors.success }, isCurrent && { borderColor: colors.brand, borderWidth: 6 }]}>
                      {done && <Ionicons name="checkmark" size={12} color={colors.white} />}
                    </View>
                    {index < steps.length - 1 && <View style={[styles.line, done && { backgroundColor: colors.success }]} />}
                  </View>
                  <View style={{ paddingBottom: 14, flex: 1 }}>
                    <Text style={[styles.stepLabel, isCurrent && { fontWeight: '800' }, !done && !isCurrent && { color: colors.muted }]}>{step.label}</Text>
                    <Text style={styles.muted}>{step.at ? formatDateTime(step.at) : step.note ?? ''}</Text>
                  </View>
                </View>
              )
            })
          )}
        </Card>

        <Card style={{ gap: 12 }}>
          <Text style={styles.title}>Items</Text>
          {o.items?.map((item) => (
            <View key={item.id} style={styles.item}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{item.product_name}</Text>
                <Text style={styles.muted}>{item.variant_name} · ×{item.quantity}</Text>
                {o.status === 'delivered' && item.product_id && (
                  item.review_id
                    ? <Text style={{ color: colors.success, fontWeight: '700', fontSize: 12, marginTop: 4 }}>Reviewed</Text>
                    : (
                      <Pressable
                        onPress={() => router.push({ pathname: '/review/[itemId]', params: { itemId: String(item.id), name: item.product_name, variant: item.variant_name, orderId: String(o.id) } })}
                        accessibilityRole="button"
                        style={styles.reviewButton}
                      >
                        <Text style={styles.reviewText}>Write a review</Text>
                      </Pressable>
                    )
                )}
              </View>
              <Text style={styles.itemTotal}>{formatPeso(item.line_total_cents)}</Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={styles.title}>{o.payment_status === 'paid' ? 'Paid' : 'Pay rider on delivery'}</Text>
            <Text style={styles.title}>{formatPeso(o.total_cents)} <Text style={styles.muted}>+ delivery fee</Text></Text>
          </View>
        </Card>

        {o.status === 'pending' && <Button title="Cancel order" variant="danger" onPress={() => cancel.mutate()} loading={cancel.isPending} />}
      </ScrollView>
    </>
  )
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  muted: { fontSize: 12, color: colors.muted },
  title: { fontSize: 15, fontWeight: '800', color: colors.ink },
  body: { fontSize: 13, lineHeight: 19, color: colors.body },
  codeCard: { backgroundColor: colors.ink, borderRadius: radius.lg, padding: 16, gap: 12 },
  codeLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5, color: '#D6D3D1' },
  codeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  code: { fontSize: 28, fontWeight: '800', color: colors.white, letterSpacing: 2, fontVariant: ['tabular-nums'] },
  copy: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.white },
  copyText: { fontSize: 13, fontWeight: '700', color: colors.ink },
  codeNote: { fontSize: 13, lineHeight: 19, color: colors.line },
  address: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md },
  addressLabel: { fontSize: 11, fontWeight: '700', color: colors.muted },
  step: { flexDirection: 'row', gap: 12 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#D6D3D1', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  line: { flex: 1, width: 2, minHeight: 14, backgroundColor: colors.line },
  stepLabel: { fontSize: 14, fontWeight: '600', color: colors.ink },
  item: { flexDirection: 'row', gap: 12 },
  itemName: { fontSize: 14, fontWeight: '600', color: colors.ink },
  itemTotal: { fontSize: 14, fontWeight: '700', color: colors.ink },
  reviewButton: { alignSelf: 'flex-start', marginTop: 6, minHeight: 34, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.brand, justifyContent: 'center' },
  reviewText: { fontSize: 12, fontWeight: '700', color: colors.brand },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderColor: colors.line, paddingTop: 12 },
})

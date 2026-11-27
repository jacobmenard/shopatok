import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button, Card, EmptyState, ErrorState, PageLoader } from '../../components/ui'
import { api, ApiError } from '../../lib/api'
import { formatDateTime, formatPeso, ORDER_STATUS_LABEL } from '../../lib/format'
import type { Order, OrderStatus, Paginated } from '../../types/api'
import { OrderStatusPill } from '../orders/OrderStatusPill'
import { VerifyPickupCard } from './VerifyPickupCard'

type OrdersResponse = Paginated<Order> & { meta: { status_counts: Record<OrderStatus, number> } }

const TABS: ('' | OrderStatus)[] = ['', 'pending', 'confirmed', 'ready_for_pickup', 'picked_up', 'delivered', 'cancelled']

export function SellerOrdersPage() {
  const [status, setStatus] = useState<'' | OrderStatus>('')
  const [q, setQ] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const orders = useQuery({
    queryKey: ['seller', 'orders', status, q],
    queryFn: () => api<OrdersResponse>('/seller/orders', { query: { status, q } }),
    placeholderData: (previous) => previous,
  })

  const counts = orders.data?.meta.status_counts
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : undefined
  const list = orders.data?.data ?? []
  const selected = list.find((o) => o.id === selectedId) ?? list[0]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Orders</h1>
        <label className="w-full max-w-xs">
          <span className="sr-only">Search orders</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order no. or customer"
            className="h-11 w-full rounded-full border border-line bg-white px-4 text-sm outline-none focus:border-brand" />
        </label>
      </div>

      <div role="tablist" aria-label="Order status" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button key={tab || 'all'} role="tab" aria-selected={status === tab} onClick={() => { setStatus(tab); setSelectedId(null) }}
            className={`flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-bold ${status === tab ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}>
            {tab ? ORDER_STATUS_LABEL[tab] : 'All'}
            <span className={status === tab ? 'text-brand-soft' : 'text-muted'}>{tab ? counts?.[tab] ?? '' : total ?? ''}</span>
          </button>
        ))}
      </div>

      {orders.isPending && <PageLoader />}
      {orders.isError && <ErrorState message={orders.error.message} onRetry={() => orders.refetch()} />}
      {orders.isSuccess && list.length === 0 && <EmptyState title="No orders here" />}

      {list.length > 0 && (
        <div className="flex flex-wrap items-start gap-4">
          <Card className="min-w-0 flex-[999_1_520px] overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="px-4 py-3 font-bold">Order</th>
                  <th className="px-2 py-3 font-bold">Customer</th>
                  <th className="px-2 py-3 font-bold">Total</th>
                  <th className="px-2 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold">Placed</th>
                </tr>
              </thead>
              <tbody>
                {list.map((o) => (
                  <tr key={o.id} className={`border-t border-line ${o.id === selected?.id ? 'bg-brand-tint' : ''}`}>
                    <td className="px-4 py-3">
                      <button onClick={() => setSelectedId(o.id)} className="font-extrabold text-brand underline">{o.order_no}</button>
                    </td>
                    <td className="px-2 py-3">{o.customer_name}</td>
                    <td className="px-2 py-3 font-bold">{formatPeso(o.total_cents)}</td>
                    <td className="px-2 py-3"><OrderStatusPill status={o.status} /></td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDateTime(o.timeline.placed_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          {selected && <OrderPanel key={selected.id} order={selected} />}
        </div>
      )}
    </div>
  )
}

function OrderPanel({ order }: { order: Order }) {
  const queryClient = useQueryClient()

  const act = useMutation({
    mutationFn: (action: 'confirm' | 'reject' | 'ready' | 'deliver') =>
      api<{ data: Order }>(`/seller/orders/${order.id}/${action}`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['seller'] }),
  })

  const actionError = act.error instanceof ApiError ? act.error.message : null

  return (
    <Card className="flex w-full max-w-md flex-1 basis-80 flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold">{order.order_no}</h2>
          <p className="text-sm text-muted">{order.customer_name}{order.customer_mobile && ` · ${order.customer_mobile}`}</p>
        </div>
        <OrderStatusPill status={order.status} />
      </div>

      <ul className="flex flex-col gap-2 text-sm">
        {order.items?.map((item) => (
          <li key={item.id} className="flex justify-between gap-3">
            <span>{item.product_name} <span className="text-muted">· {item.variant_name} ×{item.quantity}</span></span>
            <span className="font-bold">{formatPeso(item.line_total_cents)}</span>
          </li>
        ))}
      </ul>

      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 border-t border-line pt-3 text-sm">
        <dt className="text-muted">Customer pays</dt><dd className="text-right">{formatPeso(order.total_cents)}</dd>
        <dt className="text-muted">Platform fee ({order.items_count} × ₱10)</dt><dd className="text-right">−{formatPeso(order.platform_fee_cents ?? 0)}</dd>
        <dt className="font-extrabold">You earn</dt><dd className="text-right font-extrabold text-success">{formatPeso(order.earnings_cents ?? 0)}</dd>
        <dt className="text-muted">Payment</dt><dd className="text-right">Cash on Delivery · {order.payment_status}</dd>
      </dl>

      {order.status === 'pending' && (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="ghost" onClick={() => act.mutate('reject')} loading={act.isPending && act.variables === 'reject'}>Reject</Button>
          <Button onClick={() => act.mutate('confirm')} loading={act.isPending && act.variables === 'confirm'}>Confirm order</Button>
        </div>
      )}
      {order.status === 'confirmed' && (
        <>
          <Button onClick={() => act.mutate('ready')} loading={act.isPending}>Mark ready for pickup</Button>
          <p className="text-xs text-muted">The customer is told to book a rider once you mark it ready.</p>
        </>
      )}
      {order.status === 'ready_for_pickup' && <VerifyPickupCard orderId={order.id} />}
      {order.status === 'picked_up' && <Button onClick={() => act.mutate('deliver')} loading={act.isPending}>Mark delivered</Button>}
      {order.status === 'delivered' && <p className="rounded-xl bg-surface p-3 text-sm">Delivered. The customer can now review these items.</p>}
      {order.status === 'cancelled' && <p className="rounded-xl bg-surface p-3 text-sm">Cancelled{order.cancel_reason && `: ${order.cancel_reason}`}. Stock was returned.</p>}
      {actionError && <p role="alert" className="text-sm font-semibold text-danger">{actionError}</p>}
    </Card>
  )
}

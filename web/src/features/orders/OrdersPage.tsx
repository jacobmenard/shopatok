import { Link, useLocation } from 'react-router'
import { EmptyState, ErrorState, LoadMore, PageLoader } from '../../components/ui'
import { useInfiniteList } from '../../hooks/useInfiniteList'
import { formatDateTime, formatPeso } from '../../lib/format'
import type { Order } from '../../types/api'
import { OrderStatusPill } from './OrderStatusPill'

export function OrdersPage() {
  const location = useLocation()
  const placed = (location.state as { placed?: number } | null)?.placed
  const orders = useInfiniteList<Order>(['orders'], '/orders')

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-extrabold">Your orders</h1>
      {placed && <p role="status" className="rounded-xl bg-success-soft p-3 text-sm font-semibold text-green-900">Placed {placed} orders, one per shop.</p>}

      {orders.isPending && <PageLoader />}
      {orders.isError && <ErrorState message={orders.error.message} onRetry={() => orders.refetch()} />}
      {orders.isSuccess && orders.items.length === 0 && <EmptyState title="No orders yet"><Link to="/" className="font-bold text-brand">Start shopping</Link></EmptyState>}

      <ul className="flex flex-col gap-3">
        {orders.items.map((order) => (
          <li key={order.id}>
            <Link to={`/orders/${order.id}`} className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4 hover:border-stone-400">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold">{order.shop?.name}</span>
                <OrderStatusPill status={order.status} />
              </div>
              <span className="text-sm text-muted">{order.items?.map((i) => `${i.product_name} ×${i.quantity}`).join(', ')}</span>
              <div className="flex justify-between text-sm">
                <span className="text-muted">{order.order_no} · {formatDateTime(order.timeline.placed_at)}</span>
                <span className="font-extrabold">{formatPeso(order.total_cents)}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <LoadMore setSentinel={orders.setSentinel} loading={orders.isFetchingNextPage} />
    </div>
  )
}

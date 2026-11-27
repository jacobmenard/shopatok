import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { CheckIcon, CopyIcon, PinIcon } from '../../components/icons'
import { Button, Card, ErrorState, PageLoader } from '../../components/ui'
import { api } from '../../lib/api'
import { formatDateTime, formatPeso } from '../../lib/format'
import type { Order, OrderItem } from '../../types/api'
import { WriteReview } from '../reviews/WriteReview'
import { OrderStatusPill } from './OrderStatusPill'

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null)
  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000)
    } catch {
      setCopied(null)
    }
  }
  return { copied, copy }
}

export function OrderDetailPage() {
  const { id = '' } = useParams()
  const queryClient = useQueryClient()
  const { copied, copy } = useCopy()
  const [reviewing, setReviewing] = useState<OrderItem | null>(null)

  const order = useQuery({ queryKey: ['order', id], queryFn: () => api<{ data: Order }>(`/orders/${id}`).then((r) => r.data) })

  const cancel = useMutation({
    mutationFn: () => api<{ data: Order }>(`/orders/${id}/cancel`, { method: 'POST' }),
    onSuccess: (r) => {
      queryClient.setQueryData(['order', id], r.data)
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })

  if (order.isPending) return <PageLoader />
  if (order.isError) return <ErrorState message={order.error.message} onRetry={() => order.refetch()} />

  const o = order.data
  const showCode = ['confirmed', 'ready_for_pickup'].includes(o.status)

  const steps: { label: string; at: string | null; note?: string }[] = [
    { label: 'Order placed', at: o.timeline.placed_at },
    { label: 'Confirmed by shop', at: o.timeline.confirmed_at },
    { label: 'Ready for pickup', at: o.timeline.ready_at, note: o.status === 'ready_for_pickup' ? 'Book your rider now' : undefined },
    { label: 'Picked up by rider', at: o.timeline.picked_up_at, note: o.status === 'ready_for_pickup' ? 'The shop checks your code' : undefined },
    { label: 'Delivered', at: o.timeline.delivered_at },
  ]
  const currentIndex = steps.findIndex((s) => !s.at)

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link to="/orders" className="text-sm font-bold text-brand">Orders</Link>
          <h1 className="text-xl font-extrabold">Order {o.order_no}</h1>
          <p className="text-sm text-muted">{o.shop?.name} · Cash on Delivery</p>
        </div>
        <OrderStatusPill status={o.status} />
      </div>

      {showCode && o.transaction_code && (
        <section aria-labelledby="code-title" className="flex flex-col gap-3 rounded-2xl bg-ink p-5 text-white">
          <h2 id="code-title" className="text-xs font-bold tracking-wider text-stone-300">TRANSACTION CODE</h2>
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-3xl font-bold tracking-widest">{o.transaction_code}</span>
            <button onClick={() => copy('code', o.transaction_code!)} className="flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-bold text-ink">
              {copied === 'code' ? <CheckIcon size={16} /> : <CopyIcon size={16} />} {copied === 'code' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="text-sm text-stone-200">Give this code to your rider. The shop releases your items only to a rider who shows it.</p>
        </section>
      )}

      {o.status === 'ready_for_pickup' && o.shop && (
        <Card className="flex flex-col gap-3 p-5">
          <h2 className="font-extrabold">Book your rider</h2>
          <ol className="ml-5 list-decimal space-y-1.5 text-sm leading-relaxed text-body">
            <li>Open Maxim or any rider app and book a delivery.</li>
            <li>Set the pickup to the shop address below and the drop-off to your address.</li>
            <li>Send the rider your transaction code. Pay the delivery fee to the rider.</li>
          </ol>
          <div className="flex items-center gap-3 rounded-xl border border-line p-3">
            <PinIcon size={20} className="shrink-0 text-brand" />
            <div className="flex flex-1 flex-col">
              <span className="text-xs font-bold text-muted">PICKUP · {o.shop.name.toUpperCase()}</span>
              <span className="text-sm">{o.shop.pickup_address}</span>
              {o.shop.landmark && <span className="text-xs text-muted">{o.shop.landmark}</span>}
              {o.shop.pickup_hours && <span className="text-xs text-muted">Pickup hours: {o.shop.pickup_hours}</span>}
            </div>
            <Button variant="secondary" size="sm" onClick={() => copy('address', o.shop!.pickup_address)}>{copied === 'address' ? 'Copied' : 'Copy'}</Button>
          </div>
        </Card>
      )}

      <Card className="p-5">
        <h2 className="mb-3 font-extrabold">Order status</h2>
        {o.status === 'cancelled' ? (
          <p className="text-sm text-danger">Cancelled {o.timeline.cancelled_at && formatDateTime(o.timeline.cancelled_at)}{o.cancel_reason && ` · ${o.cancel_reason}`}</p>
        ) : (
          <ol className="flex flex-col">
            {steps.map((step, index) => {
              const done = !!step.at
              const current = index === currentIndex
              return (
                <li key={step.label} className="flex gap-3">
                  <div className="flex w-5 flex-col items-center">
                    <span className={`flex size-5 shrink-0 items-center justify-center rounded-full ${done ? 'bg-success text-white' : current ? 'border-[5px] border-brand' : 'border-2 border-stone-300'}`}>
                      {done && <CheckIcon size={11} strokeWidth={3} />}
                    </span>
                    {index < steps.length - 1 && <span className={`w-0.5 flex-1 ${done ? 'bg-success' : 'bg-line'}`} />}
                  </div>
                  <div className="flex flex-col pb-4">
                    <span className={`text-sm ${current ? 'font-extrabold' : 'font-semibold'} ${!done && !current ? 'text-muted' : ''}`}>{step.label}</span>
                    <span className="text-xs text-muted">{step.at ? formatDateTime(step.at) : step.note}</span>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </Card>

      <Card className="flex flex-col gap-3 p-5">
        <h2 className="font-extrabold">Items</h2>
        {o.items?.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="text-sm font-semibold">{item.product_name}</span>
              <span className="text-xs text-muted">{item.variant_name} · ×{item.quantity}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold">{formatPeso(item.line_total_cents)}</span>
              {o.status === 'delivered' && item.product_id && (
                item.review_id
                  ? <span className="text-xs font-bold text-success">Reviewed</span>
                  : <Button size="sm" variant="secondary" onClick={() => setReviewing(item)}>Write a review</Button>
              )}
            </div>
          </div>
        ))}
        <div className="flex justify-between border-t border-line pt-3 font-extrabold">
          <span>{o.payment_status === 'paid' ? 'Paid' : 'Pay rider on delivery'}</span>
          <span>{formatPeso(o.total_cents)} <span className="text-xs font-medium text-muted">+ delivery fee</span></span>
        </div>
      </Card>

      {o.status === 'pending' && (
        <Button variant="danger" onClick={() => cancel.mutate()} loading={cancel.isPending}>Cancel order</Button>
      )}

      {reviewing && (
        <WriteReview
          item={reviewing}
          onClose={() => setReviewing(null)}
          onDone={() => {
            setReviewing(null)
            order.refetch()
          }}
        />
      )}
    </div>
  )
}

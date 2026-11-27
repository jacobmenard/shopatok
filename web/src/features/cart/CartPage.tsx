import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import { TruckIcon } from '../../components/icons'
import { Button, Card, EmptyState, ErrorState, PageLoader, Photo } from '../../components/ui'
import { api, ApiError } from '../../lib/api'
import { formatPeso } from '../../lib/format'
import type { Cart, CartItem, Order } from '../../types/api'

export function CartPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const cart = useQuery({ queryKey: ['cart'], queryFn: () => api<Cart>('/cart') })

  const update = useMutation({
    mutationFn: ({ id, quantity }: { id: number; quantity: number }) =>
      api<Cart>(`/cart/items/${id}`, { method: 'PATCH', body: { quantity } }),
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
      navigate(data.length === 1 ? `/orders/${data[0].id}` : '/orders', { state: { placed: data.length } })
    },
  })

  if (cart.isPending) return <PageLoader />
  if (cart.isError) return <ErrorState message={cart.error.message} onRetry={() => cart.refetch()} />

  const { data: items, summary } = cart.data

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState title="Your cart is empty">
          <Link to="/" className="font-bold text-brand">Browse the feed</Link> to find something patok.
        </EmptyState>
      </div>
    )
  }

  const groups = Object.values(
    items.reduce<Record<number, { shop: CartItem['shop']; items: CartItem[] }>>((acc, item) => {
      acc[item.shop.id] ??= { shop: item.shop, items: [] }
      acc[item.shop.id].items.push(item)
      return acc
    }, {}),
  )

  const checkoutErrors = checkout.error instanceof ApiError ? Object.values(checkout.error.errors).flat() : []

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_340px]">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-extrabold">Cart</h1>
        {summary.shops_count > 1 && <p className="text-sm text-muted">Items from {summary.shops_count} shops become {summary.shops_count} separate orders.</p>}

        {groups.map(({ shop, items: shopItems }) => (
          <Card key={shop.id} className="flex flex-col gap-3 p-4">
            <Link to={`/shops/${shop.slug}`} className="text-sm font-bold hover:underline">{shop.name}</Link>
            {shopItems.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <Photo url={item.product.image_url} alt={item.product.name} className="size-16 shrink-0 rounded-xl" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-sm font-semibold">{item.product.name}</span>
                  <span className="text-xs text-muted">{item.variant.name} · {formatPeso(item.unit_price_cents)} each</span>
                  <div className="mt-1 flex items-center gap-3">
                    <label className="sr-only" htmlFor={`qty-${item.id}`}>Quantity for {item.product.name}</label>
                    <select
                      id={`qty-${item.id}`}
                      value={item.quantity}
                      onChange={(e) => update.mutate({ id: item.id, quantity: Number(e.target.value) })}
                      className="h-8 rounded-lg border border-line bg-white px-2 text-sm"
                    >
                      {Array.from({ length: Math.min(Math.max(item.variant.stock, item.quantity), 20) }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                    <button onClick={() => remove.mutate(item.id)} className="text-xs font-bold text-muted hover:text-danger">Remove</button>
                  </div>
                </div>
                <span className="text-sm font-extrabold">{formatPeso(item.line_total_cents)}</span>
              </div>
            ))}
          </Card>
        ))}
        {update.error instanceof ApiError && <p role="alert" className="text-sm font-semibold text-danger">{update.error.field('quantity') ?? update.error.message}</p>}
      </div>

      <Card className="flex h-fit flex-col gap-4 p-5 lg:sticky lg:top-24">
        <h2 className="font-extrabold">Payment</h2>
        <label className="flex items-center gap-3 rounded-xl border-[1.5px] border-brand bg-brand-tint p-3">
          <input type="radio" name="payment" checked readOnly className="size-5 accent-brand" />
          <span className="flex flex-col">
            <span className="text-sm font-bold">Cash on Delivery</span>
            <span className="text-xs text-muted">Pay the rider when your order arrives</span>
          </span>
        </label>
        <p className="text-xs text-muted">GCash and card payments are coming soon.</p>

        <div className="flex gap-2.5 rounded-xl bg-brand-soft p-3 text-xs leading-relaxed text-brand-dark">
          <TruckIcon size={18} className="shrink-0" />
          You book your own rider (Maxim or any app) once the shop marks the order ready. The delivery fee is paid to the rider, not included here.
        </div>

        <dl className="flex flex-col gap-1 border-t border-line pt-4 text-sm">
          <div className="flex justify-between text-muted"><dt>Subtotal ({summary.items_count} items)</dt><dd>{formatPeso(summary.subtotal_cents)}</dd></div>
          <div className="flex justify-between text-lg font-extrabold"><dt>Total</dt><dd>{formatPeso(summary.subtotal_cents)}</dd></div>
        </dl>

        {checkoutErrors.length > 0 && (
          <ul role="alert" className="flex flex-col gap-1 text-sm font-semibold text-danger">
            {checkoutErrors.map((message) => <li key={message}>{message}</li>)}
          </ul>
        )}
        {checkout.error && checkoutErrors.length === 0 && <p role="alert" className="text-sm text-danger">{checkout.error.message}</p>}

        <Button size="lg" onClick={() => checkout.mutate()} loading={checkout.isPending}>Place order</Button>
      </Card>
    </div>
  )
}

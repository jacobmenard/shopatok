import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { CheckIcon } from '../../components/icons'
import { Button, Card, SelectField } from '../../components/ui'
import { api, ApiError } from '../../lib/api'
import type { Order, Paginated } from '../../types/api'

/**
 * Pick an order waiting for pickup and type the code the rider shows.
 * The shop never sees the code itself; a mismatch keeps the items.
 */
export function VerifyPickupCard({ orderId }: { orderId?: number }) {
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState<number | ''>(orderId ?? '')
  const [code, setCode] = useState('')

  const waiting = useQuery({
    queryKey: ['seller', 'orders', 'ready_for_pickup', ''],
    queryFn: () => api<Paginated<Order>>('/seller/orders', { query: { status: 'ready_for_pickup' } }),
    enabled: orderId === undefined,
  })

  const verify = useMutation({
    mutationFn: () => api<{ data: Order }>(`/seller/orders/${orderId ?? selected}/verify-pickup`, { method: 'POST', body: { code } }),
    onSuccess: () => {
      setCode('')
      queryClient.invalidateQueries({ queryKey: ['seller'] })
    },
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if ((orderId ?? selected) && code.trim()) verify.mutate()
  }

  const error = verify.error instanceof ApiError ? verify.error.field('code') ?? verify.error.message : null
  const orders = waiting.data?.data ?? []

  return (
    <Card className="flex flex-col gap-3 p-5">
      <div>
        <h2 className="text-[17px] font-extrabold">Rider pickup</h2>
        <p className="text-sm text-muted">Ask the rider for the order's transaction code before you hand over items.</p>
      </div>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        {orderId === undefined && (
          <SelectField label="Order" className="min-w-56 flex-1" value={selected} onChange={(e) => setSelected(e.target.value ? Number(e.target.value) : '')}>
            <option value="">{orders.length ? 'Choose an order ready for pickup' : 'No orders waiting for pickup'}</option>
            {orders.map((o) => <option key={o.id} value={o.id}>{o.order_no} · {o.customer_name}</option>)}
          </SelectField>
        )}
        <label className="flex min-w-56 flex-1 flex-col gap-1.5">
          <span className="text-sm font-bold">Transaction code</span>
          <input
            value={code}
            onChange={(e) => { setCode(e.target.value.toUpperCase()); verify.reset() }}
            placeholder="PTK-XXXXXX"
            autoComplete="off"
            aria-invalid={!!error}
            className="h-12 rounded-xl border-[1.5px] border-stone-300 px-3.5 font-mono text-lg font-bold tracking-wider outline-none focus:border-brand aria-[invalid=true]:border-danger"
          />
        </label>
        <Button type="submit" variant="dark" size="lg" loading={verify.isPending} disabled={!code.trim() || !(orderId ?? selected)}>Verify code</Button>
      </form>
      {verify.isSuccess && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-success-soft p-3 text-sm font-bold text-green-900">
          <CheckIcon size={18} /> Code matches {verify.data.data.order_no}. Hand the items to the rider.
        </p>
      )}
      {error && <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm font-semibold text-danger">{error}</p>}
    </Card>
  )
}

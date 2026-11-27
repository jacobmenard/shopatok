import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Card, ErrorState, PageLoader } from '../../components/ui'
import { api, toFormData } from '../../lib/api'
import { useAuth } from '../../lib/useAuth'
import type { Shop } from '../../types/api'
import { ShopForm } from './ShopForm'
import { shopToValues, type ShopFormValues } from './shopFormValues'

export function ShopSettingsPage() {
  const queryClient = useQueryClient()
  const { refresh } = useAuth()
  const shop = useQuery({ queryKey: ['seller', 'shop'], queryFn: () => api<{ data: Shop }>('/seller/shop').then((r) => r.data) })

  const save = useMutation({
    mutationFn: (values: ShopFormValues) => api<{ data: Shop }>('/seller/shop', { method: 'PATCH', body: toFormData(values) }),
    onSuccess: ({ data }) => {
      queryClient.setQueryData(['seller', 'shop'], data)
      queryClient.invalidateQueries({ queryKey: ['shop', data.slug] })
      refresh()
    },
  })

  if (shop.isPending) return <PageLoader />
  if (shop.isError) return <ErrorState message={shop.error.message} onRetry={() => shop.refetch()} />

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <h1 className="text-2xl font-extrabold">Shop settings</h1>
      {save.isSuccess && <p role="status" className="rounded-xl bg-success-soft p-3 text-sm font-semibold text-green-900">Saved.</p>}
      <Card className="p-5 sm:p-6">
        <ShopForm key={shop.data.id} initial={shopToValues(shop.data)} submitLabel="Save changes" pending={save.isPending} error={save.error} onSubmit={(v) => save.mutate(v)} />
      </Card>
    </div>
  )
}

import { useMutation } from '@tanstack/react-query'
import { Navigate, useNavigate } from 'react-router'
import { Card } from '../../components/ui'
import { api, toFormData } from '../../lib/api'
import { useAuth } from '../../lib/useAuth'
import { ShopForm } from './ShopForm'
import { shopToValues, type ShopFormValues } from './shopFormValues'

export function OpenShopPage() {
  const { user, refresh } = useAuth()
  const navigate = useNavigate()

  const open = useMutation({
    mutationFn: (values: ShopFormValues) => api('/seller/shop', { method: 'POST', body: toFormData(values) }),
    onSuccess: async () => {
      await refresh()
      navigate('/seller')
    },
  })

  if (user?.shop) return <Navigate to="/seller" replace />

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold">Sell where people scroll</h1>
        <p className="text-body">Post your products to the Shopatok feed up to 5 times a day. You set your price; customers pay it plus a ₱10 platform fee per item. Shopatok reviews new shops before they go live.</p>
      </div>
      <Card className="p-5 sm:p-6">
        <ShopForm initial={shopToValues()} submitLabel="Submit for approval" pending={open.isPending} error={open.error} onSubmit={(v) => open.mutate(v)} />
      </Card>
    </div>
  )
}

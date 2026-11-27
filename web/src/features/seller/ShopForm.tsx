import { useQuery } from '@tanstack/react-query'
import { type ChangeEvent, type FormEvent, useState } from 'react'
import { Button, SelectField, TextArea, TextField } from '../../components/ui'
import { api, ApiError } from '../../lib/api'
import type { Category } from '../../types/api'
import type { ShopFormValues } from './shopFormValues'

export function ShopForm({ initial, submitLabel, pending, error, onSubmit }: {
  initial: ShopFormValues
  submitLabel: string
  pending: boolean
  error: unknown
  onSubmit: (values: ShopFormValues) => void
}) {
  const [values, setValues] = useState(initial)
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api<{ data: Category[] }>('/categories').then((r) => r.data) })
  const err = error instanceof ApiError ? error : null
  const set = (key: keyof ShopFormValues) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setValues({ ...values, [key]: e.target.value })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit(values)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-base font-extrabold">Shop details</legend>
        <TextField label="Shop name" required value={values.name} onChange={set('name')} error={err?.field('name')} />
        <SelectField label="Category" value={values.category_id} onChange={set('category_id')} error={err?.field('category_id')}>
          <option value="">Choose a category</option>
          {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </SelectField>
        <TextArea label="Short description" rows={3} maxLength={1000} className="sm:col-span-2" value={values.description} onChange={set('description')} error={err?.field('description')} />
        <TextField label="Logo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setValues({ ...values, logo: e.target.files?.[0] })} error={err?.field('logo')} />
        <TextField label="Banner" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setValues({ ...values, banner: e.target.files?.[0] })} error={err?.field('banner')} hint="Wide image, about 1200 × 400." />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-1 text-base font-extrabold">Pickup address</legend>
        <p className="rounded-xl bg-brand-soft p-3 text-sm text-brand-dark sm:col-span-2">Customers copy this into Maxim or another rider app, so make it exact.</p>
        <TextField label="Street and building" required className="sm:col-span-2" value={values.street} onChange={set('street')} error={err?.field('street')} />
        <TextField label="Barangay" required value={values.barangay} onChange={set('barangay')} error={err?.field('barangay')} />
        <TextField label="City" required value={values.city} onChange={set('city')} error={err?.field('city')} />
        <TextField label="Province" required value={values.province} onChange={set('province')} error={err?.field('province')} />
        <TextField label="ZIP code" value={values.zip} onChange={set('zip')} error={err?.field('zip')} />
        <TextField label="Landmark or rider instructions" className="sm:col-span-2" value={values.landmark} onChange={set('landmark')} error={err?.field('landmark')} />
        <TextField label="Pickup hours" placeholder="Mon–Sat, 9:00 AM – 7:00 PM" value={values.pickup_hours} onChange={set('pickup_hours')} error={err?.field('pickup_hours')} />
        <TextField label="Shop mobile number" type="tel" required placeholder="09171234567" value={values.contact_mobile} onChange={set('contact_mobile')} error={err?.field('contact_mobile')} />
      </fieldset>

      {err && Object.keys(err.errors).length === 0 && <p role="alert" className="text-sm text-danger">{err.message}</p>}
      <Button type="submit" size="lg" loading={pending} className="self-start">{submitLabel}</Button>
    </form>
  )
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type FormEvent, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { XIcon } from '../../components/icons'
import { Button, Card, ErrorState, PageLoader, SelectField, TextArea, TextField } from '../../components/ui'
import { api, ApiError, toFormData } from '../../lib/api'
import { formatPeso } from '../../lib/format'
import type { Category, Product } from '../../types/api'

type VariantRow = { key: string; id?: number; name: string; sku: string; stock: string }

const FEE_CENTS = 1000
const newRow = (name = ''): VariantRow => ({ key: crypto.randomUUID(), name, sku: '', stock: '0' })

export function ProductFormPage() {
  const { id } = useParams()
  const editing = id !== undefined && id !== 'new'
  const product = useQuery({
    queryKey: ['seller', 'product', id],
    queryFn: () => api<{ data: Product }>(`/seller/products/${id}`).then((r) => r.data),
    enabled: editing,
  })

  if (editing && product.isPending) return <PageLoader />
  if (editing && product.isError) return <ErrorState message={product.error.message} onRetry={() => product.refetch()} />

  return <ProductForm key={product.data?.id ?? 'new'} product={editing ? product.data : undefined} />
}

function ProductForm({ product }: { product?: Product }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api<{ data: Category[] }>('/categories').then((r) => r.data) })

  const [name, setName] = useState(product?.name ?? '')
  const [categoryId, setCategoryId] = useState(product?.category ? String(product.category.id) : '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [price, setPrice] = useState(product?.base_price_cents ? String(product.base_price_cents / 100) : '')
  const [published, setPublished] = useState(product ? product.status === 'published' : true)
  const [rows, setRows] = useState<VariantRow[]>(
    product?.variants?.length
      ? product.variants.map((v) => ({ key: String(v.id), id: v.id, name: v.name, sku: v.sku ?? '', stock: String(v.stock) }))
      : [newRow('One size')],
  )
  const [keepImageIds, setKeepImageIds] = useState<number[]>(product?.images?.map((i) => i.id) ?? [])
  const [newImages, setNewImages] = useState<File[]>([])

  const priceCents = Math.round((Number(price) || 0) * 100)
  const totalStock = useMemo(() => rows.reduce((sum, r) => sum + (Number(r.stock) || 0), 0), [rows])
  const imageSlots = 8 - keepImageIds.length

  const save = useMutation({
    mutationFn: () => {
      const payload = toFormData({
        name,
        category_id: categoryId,
        description,
        base_price_cents: priceCents,
        status: published ? 'published' : 'unpublished',
        variants: rows.map((r) => ({ id: r.id, name: r.name, sku: r.sku || undefined, stock: Number(r.stock) || 0 })),
        images: newImages,
        ...(product ? { keep_image_ids: keepImageIds.length ? keepImageIds : [''] } : {}),
      })
      return api<{ data: Product }>(product ? `/seller/products/${product.id}` : '/seller/products', {
        method: product ? 'PATCH' : 'POST',
        body: payload,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['seller'] })
      navigate('/seller/products')
    },
  })

  const remove = useMutation({
    mutationFn: () => api(`/seller/products/${product!.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['seller'] })
      navigate('/seller/products')
    },
  })

  const err = save.error instanceof ApiError ? save.error : null
  const setRow = (key: string, patch: Partial<VariantRow>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate()
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/seller/products" className="text-sm font-bold text-brand">Products</Link>
          <h1 className="text-2xl font-extrabold">{product ? product.name : 'Add product'}</h1>
        </div>
        <div className="flex gap-2">
          <Link to="/seller/products" className="flex h-11 items-center rounded-full border-[1.5px] border-stone-300 bg-white px-5 text-sm font-bold">Cancel</Link>
          <Button type="submit" loading={save.isPending}>{product ? 'Save changes' : 'Add product'}</Button>
        </div>
      </div>

      {err && Object.keys(err.errors).length > 0 && (
        <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm font-semibold text-danger">Please fix the highlighted fields.</p>
      )}

      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-4">
          <Card className="grid gap-4 p-5 sm:grid-cols-2">
            <h2 className="font-extrabold sm:col-span-2">Basic info</h2>
            <TextField label="Product name" required className="sm:col-span-2" value={name} onChange={(e) => setName(e.target.value)} error={err?.field('name')} />
            <SelectField label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} error={err?.field('category_id')}>
              <option value="">No category</option>
              {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </SelectField>
            <TextArea label="Description" rows={4} className="sm:col-span-2" value={description} onChange={(e) => setDescription(e.target.value)} error={err?.field('description')} />
          </Card>

          <Card className="flex flex-col gap-3 p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="font-extrabold">Photos</h2>
              <span className="text-xs text-muted">{keepImageIds.length + newImages.length} of 8 · first photo is the cover</span>
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2.5">
              {product?.images?.filter((i) => keepImageIds.includes(i.id)).map((image) => (
                <div key={image.id} className="relative aspect-square overflow-hidden rounded-lg">
                  <img src={image.url} alt="" className="size-full object-cover" />
                  <button type="button" aria-label="Remove photo" onClick={() => setKeepImageIds((ids) => ids.filter((x) => x !== image.id))}
                    className="absolute right-1.5 top-1.5 rounded-full bg-white p-1"><XIcon size={14} /></button>
                </div>
              ))}
              {newImages.map((file, index) => (
                <div key={`${file.name}-${index}`} className="relative aspect-square overflow-hidden rounded-lg">
                  <img src={URL.createObjectURL(file)} alt="" className="size-full object-cover" />
                  <button type="button" aria-label="Remove photo" onClick={() => setNewImages((f) => f.filter((_, i) => i !== index))}
                    className="absolute right-1.5 top-1.5 rounded-full bg-white p-1"><XIcon size={14} /></button>
                </div>
              ))}
              {imageSlots - newImages.length > 0 && (
                <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-[1.5px] border-dashed border-stone-400 text-xs font-bold text-muted hover:bg-surface">
                  + Add
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only"
                    onChange={(e) => setNewImages((f) => [...f, ...Array.from(e.target.files ?? [])].slice(0, imageSlots))} />
                </label>
              )}
            </div>
            {(err?.field('images') ?? err?.field('images.0')) && <p className="text-sm text-danger">{err?.field('images') ?? err?.field('images.0')}</p>}
          </Card>

          <Card className="flex flex-col gap-3 p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="font-extrabold">Variants and stock</h2>
              <span className="text-sm font-bold">Total stock: {totalStock}</span>
            </div>
            <p className="text-xs text-muted">One row per option customers can pick, e.g. "Sand / M".</p>
            {err?.field('variants') && <p className="text-sm text-danger">{err.field('variants')}</p>}
            <div className="flex flex-col gap-2">
              {rows.map((row, index) => (
                <div key={row.key} className="grid grid-cols-[1fr_120px_90px_auto] items-end gap-2">
                  <TextField label={index === 0 ? 'Option name' : ''} aria-label="Option name" value={row.name} onChange={(e) => setRow(row.key, { name: e.target.value })}
                    error={err?.field(`variants.${index}.name`)} />
                  <TextField label={index === 0 ? 'SKU' : ''} aria-label="SKU" value={row.sku} onChange={(e) => setRow(row.key, { sku: e.target.value })} />
                  <TextField label={index === 0 ? 'Stock' : ''} aria-label="Stock" type="number" min={0} value={row.stock} onChange={(e) => setRow(row.key, { stock: e.target.value })}
                    error={err?.field(`variants.${index}.stock`)} />
                  <button type="button" disabled={rows.length === 1} onClick={() => setRows((all) => all.filter((r) => r.key !== row.key))}
                    aria-label={`Remove ${row.name || 'option'}`} className="mb-1 rounded-full p-2.5 text-muted hover:bg-surface disabled:opacity-30">
                    <XIcon size={16} />
                  </button>
                </div>
              ))}
            </div>
            <Button type="button" variant="ghost" size="sm" className="self-start" onClick={() => setRows((all) => [...all, newRow()])}>+ Add option</Button>
          </Card>
        </div>

        <div className="flex w-full max-w-sm flex-1 basis-72 flex-col gap-4">
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="font-extrabold">Pricing</h2>
            <TextField label="Your price (₱)" type="number" min={1} step="0.01" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} error={err?.field('base_price_cents')} />
            <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 rounded-xl bg-surface p-3 text-sm">
              <dt className="text-muted">Your price</dt><dd className="text-right">{formatPeso(priceCents)}</dd>
              <dt className="text-muted">Platform fee per item</dt><dd className="text-right">+{formatPeso(FEE_CENTS)}</dd>
              <dt className="font-extrabold">Customer sees</dt><dd className="text-right font-extrabold">{formatPeso(priceCents + FEE_CENTS)}</dd>
            </dl>
          </Card>

          <Card className="flex flex-col gap-2 p-5">
            <h2 className="font-extrabold">Visibility</h2>
            {[{ value: true, label: 'Published', note: 'Shows on your shop page and can be tagged in posts' }, { value: false, label: 'Unpublished', note: 'Hidden from customers' }].map((o) => (
              <label key={o.label} className={`flex gap-3 rounded-xl border-[1.5px] p-3 ${published === o.value ? 'border-brand bg-brand-tint' : 'border-line'}`}>
                <input type="radio" name="visibility" checked={published === o.value} onChange={() => setPublished(o.value)} className="mt-0.5 size-5 accent-brand" />
                <span className="flex flex-col"><span className="text-sm font-bold">{o.label}</span><span className="text-xs text-muted">{o.note}</span></span>
              </label>
            ))}
          </Card>

          {product && (
            <Button type="button" variant="danger" loading={remove.isPending}
              onClick={() => window.confirm(`Delete ${product.name}? This can't be undone.`) && remove.mutate()}>
              Delete product
            </Button>
          )}
        </div>
      </div>
    </form>
  )
}

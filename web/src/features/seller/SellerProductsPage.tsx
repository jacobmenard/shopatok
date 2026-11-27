import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { PlusIcon } from '../../components/icons'
import { Card, Chip, EmptyState, ErrorState, PageLoader, Photo, Pill } from '../../components/ui'
import { api } from '../../lib/api'
import { formatPeso } from '../../lib/format'
import type { Paginated, Product } from '../../types/api'

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'low_stock', label: 'Low stock' },
  { value: 'out_of_stock', label: 'Out of stock' },
  { value: 'unpublished', label: 'Unpublished' },
]

export function SellerProductsPage() {
  const [filter, setFilter] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)

  const products = useQuery({
    queryKey: ['seller', 'products', filter, q, page],
    queryFn: () => api<Paginated<Product>>('/seller/products', { query: { filter, q, page } }),
    placeholderData: (previous) => previous,
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Products</h1>
          <p className="text-sm text-muted">Customers see your price + ₱10 platform fee per item.</p>
        </div>
        <Link to="/seller/products/new" className="flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-extrabold text-white hover:bg-brand-dark">
          <PlusIcon size={18} /> Add product
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="w-full max-w-xs">
          <span className="sr-only">Search products</span>
          <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Search by name or SKU"
            className="h-10 w-full rounded-full border border-line bg-white px-4 text-sm outline-none focus:border-brand" />
        </label>
        {FILTERS.map((f) => <Chip key={f.value} active={filter === f.value} onClick={() => { setFilter(f.value); setPage(1) }}>{f.label}</Chip>)}
      </div>

      {products.isPending && <PageLoader />}
      {products.isError && <ErrorState message={products.error.message} onRetry={() => products.refetch()} />}
      {products.isSuccess && products.data.data.length === 0 && (
        <EmptyState title="No products match">{filter || q ? 'Try another search or filter.' : <Link to="/seller/products/new" className="font-bold text-brand">Add your first product</Link>}</EmptyState>
      )}

      {products.data && products.data.data.length > 0 && (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="px-4 py-3 font-bold">Product</th>
                <th className="px-2 py-3 font-bold">Your price</th>
                <th className="px-2 py-3 font-bold">Customer sees</th>
                <th className="px-2 py-3 font-bold">Stock</th>
                <th className="px-2 py-3 font-bold">Rating</th>
                <th className="px-2 py-3 font-bold">Status</th>
                <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {products.data.data.map((p) => {
                const stock = p.total_stock ?? 0
                const low = stock > 0 && stock <= (p.low_stock_threshold ?? 5)
                return (
                  <tr key={p.id} className="border-t border-line">
                    <td className="px-4 py-2.5">
                      <span className="flex items-center gap-3">
                        <Photo url={p.images?.[0]?.url} alt="" className="size-11 shrink-0 rounded-lg" />
                        <span className="flex flex-col">
                          <span className="font-bold">{p.name}</span>
                          <span className="text-xs text-muted">{p.variants?.length ?? 0} variants{p.sku && ` · SKU ${p.sku}`}</span>
                        </span>
                      </span>
                    </td>
                    <td className="px-2 py-2.5">{formatPeso(p.base_price_cents ?? 0)}</td>
                    <td className="px-2 py-2.5 font-bold">{formatPeso(p.price_cents)}</td>
                    <td className={`px-2 py-2.5 font-semibold ${stock === 0 ? 'text-danger' : low ? 'text-brand-dark' : ''}`}>
                      {stock === 0 ? 'Out of stock' : `${stock}${low ? ' · low' : ''}`}
                    </td>
                    <td className="px-2 py-2.5 text-muted">{p.rating.count ? `★ ${p.rating.average.toFixed(1)} (${p.rating.count})` : '—'}</td>
                    <td className="px-2 py-2.5"><Pill tone={p.status === 'published' ? 'success' : 'neutral'}>{p.status === 'published' ? 'Published' : 'Unpublished'}</Pill></td>
                    <td className="px-4 py-2.5 text-right">
                      <Link to={`/seller/products/${p.id}`} className="rounded-full border-[1.5px] border-stone-300 px-3.5 py-1.5 text-[13px] font-bold hover:bg-surface">Edit</Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-muted">
            <span>Page {products.data.meta.current_page} of {products.data.meta.last_page} · {products.data.meta.total} products</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-line px-3 py-1.5 font-semibold disabled:opacity-50">Previous</button>
              <button disabled={page >= products.data.meta.last_page} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-line px-3 py-1.5 font-semibold disabled:opacity-50">Next</button>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}

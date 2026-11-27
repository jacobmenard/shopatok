import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Avatar, Button, ErrorState, PageLoader, Photo, Stars } from '../../components/ui'
import { api, ApiError } from '../../lib/api'
import { useAuth } from '../../lib/useAuth'
import { formatPeso } from '../../lib/format'
import type { Product } from '../../types/api'
import { ProductReviews } from '../reviews/ProductReviews'

export function ProductPage() {
  const { slug = '', productSlug = '' } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [imageIndex, setImageIndex] = useState(0)
  const [variantId, setVariantId] = useState<number | null>(null)
  const [quantity, setQuantity] = useState(1)

  const product = useQuery({
    queryKey: ['product', slug, productSlug],
    queryFn: () => api<{ data: Product }>(`/shops/${slug}/products/${productSlug}`).then((r) => r.data),
  })

  const addToCart = useMutation({
    mutationFn: (input: { variant_id: number; quantity: number }) => api('/cart/items', { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cart'] }),
  })

  if (product.isPending) return <PageLoader />
  if (product.isError) return <ErrorState message={product.error.message} onRetry={() => product.refetch()} />

  const p = product.data
  const variants = p.variants ?? []
  const selected = variants.find((v) => v.id === variantId) ?? variants.find((v) => v.in_stock) ?? variants[0]
  const images = p.images ?? []
  const isOwn = user?.shop?.id === p.shop?.id

  const add = (thenCheckout: boolean) => {
    if (!user) return navigate('/login', { state: { from: `/shops/${slug}/products/${productSlug}` } })
    if (!selected) return
    addToCart.mutate(
      { variant_id: selected.id, quantity },
      { onSuccess: () => thenCheckout && navigate('/cart') },
    )
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <Photo url={images[imageIndex]?.url} alt={p.name} className="aspect-square w-full rounded-2xl" />
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {images.map((image, index) => (
                <button key={image.id} onClick={() => setImageIndex(index)} aria-label={`Photo ${index + 1}`} aria-pressed={index === imageIndex}
                  className={`size-16 shrink-0 overflow-hidden rounded-lg border-2 ${index === imageIndex ? 'border-brand' : 'border-transparent'}`}>
                  <img src={image.url} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className="text-3xl font-extrabold text-brand">{formatPeso(selected?.price_cents ?? p.price_cents)}</span>
            <h1 className="text-xl font-bold leading-snug">{p.name}</h1>
            <a href="#reviews" className="flex w-fit items-center gap-2 text-sm text-muted hover:text-ink">
              <Stars value={p.rating.average} /> <strong className="text-ink">{p.rating.average.toFixed(1)}</strong> ({p.rating.count} reviews)
            </a>
            {p.shop && (
              <Link to={`/shops/${p.shop.slug}`} className="flex w-fit items-center gap-2 text-sm font-semibold hover:underline">
                <Avatar name={p.shop.name} url={p.shop.logo_url} size={24} /> {p.shop.name}
                <span className="font-normal text-muted">· Visit shop</span>
              </Link>
            )}
          </div>

          {variants.length > 1 && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-bold">Option: <span className="font-medium text-muted">{selected?.name}</span></legend>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    disabled={!v.in_stock}
                    aria-pressed={v.id === selected?.id}
                    onClick={() => { setVariantId(v.id); setQuantity(1) }}
                    className={`h-11 min-w-14 rounded-xl border-[1.5px] px-3 text-sm font-bold disabled:bg-surface disabled:text-stone-500 disabled:line-through ${v.id === selected?.id ? 'border-ink bg-ink text-white' : 'border-stone-300 bg-white'}`}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {selected && (
            <p className={`text-sm font-semibold ${selected.in_stock ? 'text-success' : 'text-danger'}`}>
              {selected.in_stock ? `${selected.stock} left` : 'Out of stock'}
            </p>
          )}

          {selected?.in_stock && !isOwn && (
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold">Quantity</span>
              <div className="flex items-center rounded-full border border-line">
                <button className="size-10 text-lg font-bold" aria-label="Decrease quantity" onClick={() => setQuantity((q) => Math.max(1, q - 1))}>−</button>
                <span aria-live="polite" className="w-8 text-center font-bold">{quantity}</span>
                <button className="size-10 text-lg font-bold" aria-label="Increase quantity" onClick={() => setQuantity((q) => Math.min(selected.stock, q + 1))}>+</button>
              </div>
            </div>
          )}

          {isOwn ? (
            <Link to={`/seller/products/${p.id}`} className="w-fit rounded-full bg-ink px-5 py-3 text-sm font-bold text-white">Edit in seller center</Link>
          ) : (
            <div className="flex gap-3">
              <Button variant="secondary" size="lg" className="flex-1" disabled={!selected?.in_stock} loading={addToCart.isPending} onClick={() => add(false)}>Add to cart</Button>
              <Button size="lg" className="flex-1" disabled={!selected?.in_stock} onClick={() => add(true)}>Buy now</Button>
            </div>
          )}

          {addToCart.isSuccess && <p role="status" className="text-sm font-semibold text-success">Added to your cart. <Link to="/cart" className="underline">View cart</Link></p>}
          {addToCart.error instanceof ApiError && (
            <p role="alert" className="text-sm font-semibold text-danger">{addToCart.error.field('quantity') ?? addToCart.error.field('variant_id') ?? addToCart.error.message}</p>
          )}

          {p.description && (
            <div className="flex flex-col gap-1.5 border-t border-line pt-4">
              <h2 className="text-sm font-bold">Description</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-body">{p.description}</p>
            </div>
          )}
        </div>
      </div>

      <ProductReviews shopSlug={slug} productSlug={productSlug} />
    </div>
  )
}

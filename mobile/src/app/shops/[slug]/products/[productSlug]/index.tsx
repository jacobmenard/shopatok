import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Avatar, Button, ErrorView, Loading, Photo, Stars } from '../../../../../components/ui'
import { api, ApiError } from '../../../../../lib/api'
import { formatPeso } from '../../../../../lib/format'
import { useAuth } from '../../../../../lib/useAuth'
import { colors, radius } from '../../../../../theme'
import type { Product } from '../../../../../types/api'

export default function ProductScreen() {
  const { slug, productSlug } = useLocalSearchParams<{ slug: string; productSlug: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [variantId, setVariantId] = useState<number | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [imageIndex, setImageIndex] = useState(0)

  const product = useQuery({
    queryKey: ['product', slug, productSlug],
    queryFn: () => api<{ data: Product }>(`/shops/${slug}/products/${productSlug}`).then((r) => r.data),
  })

  const addToCart = useMutation({
    mutationFn: (input: { variant_id: number; quantity: number; goToCart: boolean }) =>
      api('/cart/items', { method: 'POST', body: { variant_id: input.variant_id, quantity: input.quantity } }),
    onSuccess: (_, input) => {
      queryClient.invalidateQueries({ queryKey: ['cart'] })
      if (input.goToCart) router.navigate('/cart')
    },
  })

  if (product.isPending) return <Loading />
  if (product.isError) return <ErrorView message={product.error.message} onRetry={() => product.refetch()} />

  const p = product.data
  const variants = p.variants ?? []
  const selected = variants.find((v) => v.id === variantId) ?? variants.find((v) => v.in_stock) ?? variants[0]
  const images = p.images ?? []
  const isOwn = user?.shop?.id === p.shop?.id

  const add = (goToCart: boolean) => {
    if (!user) return router.push('/login')
    if (selected) addToCart.mutate({ variant_id: selected.id, quantity, goToCart })
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <Photo url={images[imageIndex]?.url} label={p.name} style={styles.hero} />
        {images.length > 1 && (
          <ScrollView horizontal contentContainerStyle={styles.thumbs} showsHorizontalScrollIndicator={false}>
            {images.map((image, index) => (
              <Pressable key={image.id} onPress={() => setImageIndex(index)} accessibilityLabel={`Photo ${index + 1}`} accessibilityState={{ selected: index === imageIndex }}>
                <Photo url={image.url} label="" style={[styles.thumb, index === imageIndex && { borderColor: colors.brand }]} />
              </Pressable>
            ))}
          </ScrollView>
        )}

        <View style={styles.body}>
          <Text style={styles.price}>{formatPeso(selected?.price_cents ?? p.price_cents)}</Text>
          <Text style={styles.name} accessibilityRole="header">{p.name}</Text>
          <Link href={{ pathname: '/shops/[slug]/products/[productSlug]/reviews', params: { slug, productSlug } }} asChild>
            <Pressable style={styles.rating} accessibilityRole="link" accessibilityLabel={`Rated ${p.rating.average.toFixed(1)}, ${p.rating.count} reviews. See reviews`}>
              <Stars value={p.rating.average} />
              <Text style={styles.ratingText}><Text style={{ fontWeight: '800', color: colors.ink }}>{p.rating.average.toFixed(1)}</Text> ({p.rating.count} reviews) ›</Text>
            </Pressable>
          </Link>
          {p.shop && (
            <Link href={{ pathname: '/shops/[slug]', params: { slug: p.shop.slug } }} asChild>
              <Pressable style={styles.shop} accessibilityRole="link">
                <Avatar name={p.shop.name} url={p.shop.logo_url} size={26} />
                <Text style={styles.shopName}>{p.shop.name}</Text>
                <Text style={styles.muted}>· Visit shop</Text>
              </Pressable>
            </Link>
          )}

          {variants.length > 1 && (
            <View style={{ gap: 8 }}>
              <Text style={styles.label}>Option: <Text style={styles.muted}>{selected?.name}</Text></Text>
              <View style={styles.variants}>
                {variants.map((v) => {
                  const active = v.id === selected?.id
                  return (
                    <Pressable
                      key={v.id}
                      disabled={!v.in_stock}
                      onPress={() => { setVariantId(v.id); setQuantity(1) }}
                      accessibilityRole="button"
                      accessibilityLabel={`${v.name}${v.in_stock ? '' : ', out of stock'}`}
                      accessibilityState={{ selected: active, disabled: !v.in_stock }}
                      style={[styles.variant, active && styles.variantActive, !v.in_stock && styles.variantOut]}
                    >
                      <Text style={[styles.variantText, active && { color: colors.white }, !v.in_stock && { color: '#78716C', textDecorationLine: 'line-through' }]}>{v.name}</Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>
          )}

          {selected && <Text style={[styles.stock, !selected.in_stock && { color: colors.danger }]}>{selected.in_stock ? `${selected.stock} left` : 'Out of stock'}</Text>}

          {selected?.in_stock && !isOwn && (
            <View style={styles.qtyRow}>
              <Text style={styles.label}>Quantity</Text>
              <View style={styles.stepper}>
                <Pressable onPress={() => setQuantity((q) => Math.max(1, q - 1))} accessibilityRole="button" accessibilityLabel="Decrease quantity" style={styles.step}><Text style={styles.stepText}>−</Text></Pressable>
                <Text style={styles.qty}>{quantity}</Text>
                <Pressable onPress={() => setQuantity((q) => Math.min(selected.stock, q + 1))} accessibilityRole="button" accessibilityLabel="Increase quantity" style={styles.step}><Text style={styles.stepText}>+</Text></Pressable>
              </View>
            </View>
          )}

          {p.description && (
            <View style={{ gap: 6, borderTopWidth: 1, borderColor: colors.line, paddingTop: 14 }}>
              <Text style={styles.label}>Description</Text>
              <Text style={styles.description}>{p.description}</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {!isOwn && (
        <View style={styles.footer}>
          {addToCart.isSuccess && !addToCart.variables?.goToCart && <Text style={styles.success}>Added to your cart.</Text>}
          {addToCart.error instanceof ApiError && <Text style={styles.error}>{addToCart.error.field('quantity') ?? addToCart.error.field('variant_id') ?? addToCart.error.message}</Text>}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Add to cart" variant="secondary" style={{ flex: 1 }} disabled={!selected?.in_stock}
              loading={addToCart.isPending && !addToCart.variables?.goToCart} onPress={() => add(false)} />
            <Button title="Buy now" style={{ flex: 1 }} disabled={!selected?.in_stock}
              loading={addToCart.isPending && !!addToCart.variables?.goToCart} onPress={() => add(true)} />
          </View>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  hero: { width: '100%', aspectRatio: 1 },
  thumbs: { gap: 8, padding: 12 },
  thumb: { width: 60, height: 60, borderRadius: radius.sm, borderWidth: 2, borderColor: 'transparent' },
  body: { padding: 16, gap: 12 },
  price: { fontSize: 26, fontWeight: '800', color: colors.brand },
  name: { fontSize: 19, fontWeight: '700', color: colors.ink, lineHeight: 25 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 },
  ratingText: { fontSize: 13, color: colors.muted },
  shop: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 },
  shopName: { fontSize: 13, fontWeight: '700', color: colors.ink },
  muted: { fontSize: 13, color: colors.muted, fontWeight: '500' },
  label: { fontSize: 14, fontWeight: '700', color: colors.ink },
  variants: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  variant: { minHeight: 44, minWidth: 56, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1.5, borderColor: '#D6D3D1', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  variantActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  variantOut: { backgroundColor: colors.surface },
  variantText: { fontSize: 14, fontWeight: '700', color: colors.ink },
  stock: { fontSize: 13, fontWeight: '600', color: colors.success },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: radius.pill },
  step: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 20, fontWeight: '700', color: colors.ink },
  qty: { minWidth: 24, textAlign: 'center', fontSize: 15, fontWeight: '700' },
  description: { fontSize: 14, lineHeight: 21, color: colors.body },
  footer: { padding: 16, gap: 8, backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.line },
  success: { fontSize: 13, fontWeight: '600', color: colors.success },
  error: { fontSize: 13, fontWeight: '600', color: colors.danger },
})

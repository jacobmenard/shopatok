import Ionicons from '@expo/vector-icons/Ionicons'
import { type InfiniteData, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, router } from 'expo-router'
import { memo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { api } from '../lib/api'
import { formatCount, formatPeso, timeAgo } from '../lib/format'
import { useAuth } from '../lib/useAuth'
import { colors, radius } from '../theme'
import type { Paginated, Post } from '../types/api'
import { Avatar, Photo } from './ui'

function patchPost(queryClient: ReturnType<typeof useQueryClient>, postId: number, patch: Partial<Post>) {
  queryClient.setQueriesData<InfiniteData<Paginated<Post>>>({ queryKey: ['posts'] }, (data) =>
    data && { ...data, pages: data.pages.map((p) => ({ ...p, data: p.data.map((x) => (x.id === postId ? { ...x, ...patch } : x)) })) },
  )
}

export const PostCard = memo(function PostCard({ post }: { post: Post }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const shop = post.shop
  const product = post.products?.[0]
  const media = post.media?.[0]

  const like = useMutation({
    mutationFn: (liked: boolean) =>
      api<{ liked: boolean; likes_count: number }>(`/posts/${post.id}/like`, { method: liked ? 'POST' : 'DELETE' }),
    onMutate: (liked) => patchPost(queryClient, post.id, { liked_by_me: liked, likes_count: post.likes_count + (liked ? 1 : -1) }),
    onSuccess: (r) => patchPost(queryClient, post.id, { liked_by_me: r.liked, likes_count: r.likes_count }),
    onError: () => patchPost(queryClient, post.id, { liked_by_me: post.liked_by_me, likes_count: post.likes_count }),
  })

  const toggleLike = () => (user ? like.mutate(!post.liked_by_me) : router.push('/login'))

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Avatar name={shop?.name ?? 'Shop'} url={shop?.logo_url} />
        <View style={{ flex: 1 }}>
          <Link href={{ pathname: '/shops/[slug]', params: { slug: shop?.slug ?? '' } }} style={styles.shopName}>{shop?.name}</Link>
          <Text style={styles.meta}>{timeAgo(post.published_at)} · {formatCount(post.view_count)} views</Text>
        </View>
      </View>

      <Text style={styles.caption}>{post.caption}</Text>
      <Photo url={media?.type === 'image' ? media.url : null} label={product ? product.name : 'Post photo'} style={styles.media} />

      {product && shop && (
        <Link href={{ pathname: '/shops/[slug]/products/[productSlug]', params: { slug: shop.slug, productSlug: product.slug } }} asChild>
          <Pressable style={styles.productChip} accessibilityRole="link" accessibilityLabel={`${product.name}, ${formatPeso(product.price_cents)}`}>
            <Ionicons name="pricetag-outline" size={18} color={colors.brand} />
            <View style={{ flex: 1 }}>
              <Text style={styles.productName}>{product.name}</Text>
              <Text style={styles.productPrice}>{formatPeso(product.price_cents)}</Text>
            </View>
            <Text style={styles.view}>View</Text>
          </Pressable>
        </Link>
      )}

      <View style={styles.actions}>
        <Pressable
          onPress={toggleLike}
          accessibilityRole="button"
          accessibilityLabel={post.liked_by_me ? 'Unlike' : 'Like'}
          accessibilityState={{ selected: post.liked_by_me }}
          style={styles.action}
        >
          <Ionicons name={post.liked_by_me ? 'heart' : 'heart-outline'} size={22} color={post.liked_by_me ? colors.brand : colors.ink} />
          <Text style={[styles.actionText, post.liked_by_me && { color: colors.brand }]}>{formatCount(post.likes_count)}</Text>
        </Pressable>
        <View style={styles.action} accessible accessibilityLabel={`${post.comments_count} comments`}>
          <Ionicons name="chatbubble-outline" size={21} color={colors.ink} />
          <Text style={styles.actionText}>{formatCount(post.comments_count)}</Text>
        </View>
      </View>
    </View>
  )
})

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  shopName: { fontSize: 15, fontWeight: '700', color: colors.ink },
  meta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  caption: { fontSize: 14, lineHeight: 21, color: colors.ink, paddingHorizontal: 16, paddingBottom: 12 },
  media: { width: '100%', aspectRatio: 1 },
  productChip: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
  productName: { fontSize: 14, fontWeight: '600', color: colors.ink },
  productPrice: { fontSize: 15, fontWeight: '800', color: colors.brand },
  view: { fontSize: 13, fontWeight: '700', color: colors.brand },
  actions: { flexDirection: 'row', paddingHorizontal: 8, paddingVertical: 4 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 10 },
  actionText: { fontSize: 14, fontWeight: '600', color: colors.ink },
})

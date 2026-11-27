import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, StyleSheet, Text, View, type ListViewToken } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { PostCard } from '../../components/PostCard'
import { Chip, Empty, ErrorView, IconButton, Loading } from '../../components/ui'
import { usePagedList } from '../../hooks/usePagedList'
import { api } from '../../lib/api'
import { colors } from '../../theme'
import type { Category, Post } from '../../types/api'

export default function FeedScreen() {
  const [category, setCategory] = useState('')
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => api<{ data: Category[] }>('/categories').then((r) => r.data),
    staleTime: 60 * 60_000,
  })
  const feed = usePagedList<Post>(['posts', 'feed', category], '/feed', { category: category || undefined })

  // Count a view once a post has been at least half visible; one request per post per session.
  const seen = useRef(new Set<number>())
  const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    viewableItems.forEach((token) => {
      // ListViewToken.item is untyped in React Native; the feed list only holds posts.
      const post: Post | undefined = token.item
      if (post && !seen.current.has(post.id)) {
        seen.current.add(post.id)
        api(`/posts/${post.id}/view`, { method: 'POST' }).catch(() => undefined)
      }
    })
  }, [])

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.logo} accessibilityRole="header">Sho<Text style={{ color: colors.brand }}>patok</Text></Text>
        <IconButton icon="search" label="Search shops" onPress={() => router.push('/shops')} />
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="All" active={category === ''} onPress={() => setCategory('')} />
          {categories.data?.map((c) => <Chip key={c.id} label={c.name} active={category === c.slug} onPress={() => setCategory(c.slug)} />)}
        </ScrollView>
      </View>

      {feed.isPending ? (
        <Loading />
      ) : feed.isError ? (
        <ErrorView message={feed.error.message} onRetry={feed.refresh} />
      ) : (
        <FlatList
          data={feed.items}
          keyExtractor={(post) => String(post.id)}
          renderItem={({ item }) => <PostCard post={item} />}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          onEndReached={feed.loadMore}
          onEndReachedThreshold={0.6}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 50, minimumViewTime: 1000 }}
          refreshControl={<RefreshControl refreshing={feed.isRefetching && !feed.isFetchingNextPage} onRefresh={feed.refresh} tintColor={colors.brand} />}
          ListEmptyComponent={<Empty title="Nothing patok here yet">Check back soon, or browse shops.</Empty>}
          ListFooterComponent={feed.isFetchingNextPage ? <ActivityIndicator color={colors.brand} style={{ padding: 16 }} /> : undefined}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8, backgroundColor: colors.surface },
  logo: { fontSize: 26, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  chips: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  list: { padding: 12, paddingBottom: 32 },
})

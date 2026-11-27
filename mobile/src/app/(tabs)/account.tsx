import { router } from 'expo-router'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { Avatar, Button, Card, Loading } from '../../components/ui'
import { useAuth } from '../../lib/useAuth'
import { colors } from '../../theme'

export default function AccountScreen() {
  const { user, ready, logout } = useAuth()

  if (!ready) return <Loading />

  if (!user) {
    return (
      <View style={styles.signedOut}>
        <Text style={styles.title}>{"Shop what's patok"}</Text>
        <Text style={styles.body}>Sign in to like posts, follow shops, order and track your rider pickup code.</Text>
        <Button title="Sign in" onPress={() => router.push('/login')} />
        <Button title="Create an account" variant="secondary" onPress={() => router.push('/register')} />
      </View>
    )
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Card style={styles.profile}>
        <Avatar name={user.name} size={56} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.body}>{user.email}</Text>
          {user.mobile && <Text style={styles.body}>{user.mobile}</Text>}
        </View>
      </Card>
      {user.shop && (
        <Card style={{ gap: 6 }}>
          <Text style={styles.name}>{user.shop.name}</Text>
          <Text style={styles.body}>Manage orders, products, posts and reviews in the Shopatok seller center on the web.</Text>
        </Card>
      )}
      <Button title="Sign out" variant="ghost" onPress={() => logout()} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  signedOut: { flex: 1, justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: '800', color: colors.ink },
  body: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { fontSize: 17, fontWeight: '800', color: colors.ink },
})

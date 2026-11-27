import Ionicons from '@expo/vector-icons/Ionicons'
import { useQuery } from '@tanstack/react-query'
import { Tabs } from 'expo-router'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/useAuth'
import { colors } from '../../theme'
import type { Cart } from '../../types/api'

type IconName = keyof typeof Ionicons.glyphMap

const tabIcon = (name: IconName, focusedName: IconName) =>
  function TabIcon({ focused }: { focused: boolean }) {
    return <Ionicons name={focused ? focusedName : name} size={24} color={focused ? colors.brand : colors.muted} />
  }

export default function TabsLayout() {
  const { user } = useAuth()
  const cart = useQuery({ queryKey: ['cart'], queryFn: () => api<Cart>('/cart'), enabled: !!user })
  const cartCount = cart.data?.summary.items_count ?? 0

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        headerTitleStyle: { fontWeight: '800' },
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', headerShown: false, tabBarIcon: tabIcon('home-outline', 'home') }} />
      <Tabs.Screen name="shops" options={{ title: 'Shops', tabBarIcon: tabIcon('storefront-outline', 'storefront') }} />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Cart',
          tabBarIcon: tabIcon('cart-outline', 'cart'),
          tabBarBadge: cartCount > 0 ? cartCount : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.brand },
        }}
      />
      <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarIcon: tabIcon('receipt-outline', 'receipt') }} />
      <Tabs.Screen name="account" options={{ title: user ? 'Account' : 'Sign in', tabBarIcon: tabIcon('person-outline', 'person') }} />
    </Tabs>
  )
}

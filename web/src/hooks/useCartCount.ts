import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { useAuth } from '../lib/useAuth'
import type { Cart } from '../types/api'

export function useCartCount(): number {
  const { user } = useAuth()
  const cart = useQuery({ queryKey: ['cart'], queryFn: () => api<Cart>('/cart'), enabled: !!user })
  return cart.data?.summary.items_count ?? 0
}

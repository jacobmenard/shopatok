import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { SellerDashboard } from '../types/api'

export function useSellerDashboard() {
  return useQuery({ queryKey: ['seller', 'dashboard'], queryFn: () => api<SellerDashboard>('/seller/dashboard') })
}

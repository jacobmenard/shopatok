import { createContext, useContext } from 'react'
import type { User } from '../types/api'

export type AuthContextValue = {
  user: User | null
  loading: boolean
  login: (login: string, password: string) => Promise<User>
  register: (input: { name: string; email: string; mobile?: string; password: string; password_confirmation: string }) => Promise<User>
  logout: () => Promise<void>
  refresh: () => Promise<unknown>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}

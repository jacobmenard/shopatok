import { createContext, useContext } from 'react'
import type { User } from '../types/api'

export type RegisterInput = { name: string; email: string; mobile?: string; password: string; password_confirmation: string }

export type AuthContextValue = {
  user: User | null
  ready: boolean
  login: (login: string, password: string) => Promise<User>
  register: (input: RegisterInput) => Promise<User>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}

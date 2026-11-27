import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, type ReactNode } from 'react'
import type { User } from '../types/api'
import { api, tokenStore } from './api'
import { AuthContext, type AuthContextValue } from './useAuth'

type AuthResponse = { token: string; user: User }

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()

  const me = useQuery({
    queryKey: ['me'],
    queryFn: () => api<{ data: User }>('/me').then((r) => r.data),
    enabled: tokenStore.get() !== null,
    retry: false,
    staleTime: 5 * 60_000,
  })

  useEffect(() => {
    const onSignedOut = () => {
      queryClient.setQueryData(['me'], null)
      queryClient.invalidateQueries()
    }
    window.addEventListener('shopatok:signed-out', onSignedOut)
    return () => window.removeEventListener('shopatok:signed-out', onSignedOut)
  }, [queryClient])

  const signIn = useCallback(
    (response: AuthResponse) => {
      tokenStore.set(response.token)
      queryClient.setQueryData(['me'], response.user)
      queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
      return response.user
    },
    [queryClient],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user: me.data ?? null,
      loading: tokenStore.get() !== null && me.isPending,
      login: (login, password) =>
        api<AuthResponse>('/auth/login', { method: 'POST', body: { login, password, device_name: 'web' } }).then(signIn),
      register: (input) =>
        api<AuthResponse>('/auth/register', { method: 'POST', body: { ...input, device_name: 'web' } }).then(signIn),
      logout: async () => {
        await api('/auth/logout', { method: 'POST' }).catch(() => undefined)
        tokenStore.clear()
        queryClient.clear()
      },
      refresh: () => me.refetch(),
    }),
    [me, signIn, queryClient],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

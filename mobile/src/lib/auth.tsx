import { useQuery, useQueryClient } from '@tanstack/react-query'
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import type { User } from '../types/api'
import { api, setUnauthorizedHandler, tokenStore } from './api'
import { AuthContext, type AuthContextValue } from './useAuth'

type AuthResponse = { token: string; user: User }

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [hasToken, setHasToken] = useState<boolean | null>(null)

  useEffect(() => {
    tokenStore.get().then((token) => setHasToken(token !== null)).catch(() => setHasToken(false))
    setUnauthorizedHandler(() => {
      setHasToken(false)
      queryClient.clear()
    })
    return () => setUnauthorizedHandler(null)
  }, [queryClient])

  const me = useQuery({
    queryKey: ['me'],
    queryFn: () => api<{ data: User }>('/me').then((r) => r.data),
    enabled: hasToken === true,
    retry: false,
    staleTime: 5 * 60_000,
  })

  const signIn = useCallback(
    async (response: AuthResponse) => {
      await tokenStore.set(response.token)
      queryClient.setQueryData(['me'], response.user)
      setHasToken(true)
      await queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
      return response.user
    },
    [queryClient],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user: hasToken ? me.data ?? null : null,
      ready: hasToken === false || (hasToken === true && !me.isPending),
      login: (login, password) =>
        api<AuthResponse>('/auth/login', { method: 'POST', body: { login, password, device_name: 'mobile' } }).then(signIn),
      register: (input) =>
        api<AuthResponse>('/auth/register', { method: 'POST', body: { ...input, device_name: 'mobile' } }).then(signIn),
      logout: async () => {
        await api('/auth/logout', { method: 'POST' }).catch(() => undefined)
        await tokenStore.clear()
        setHasToken(false)
        queryClient.clear()
      },
    }),
    [hasToken, me.data, me.isPending, signIn, queryClient],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

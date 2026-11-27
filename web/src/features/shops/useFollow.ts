import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/useAuth'

export function useFollow(slug: string) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (follow: boolean) =>
      api<{ following: boolean; followers_count: number }>(`/shops/${slug}/follow`, { method: follow ? 'POST' : 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shops'] })
      queryClient.invalidateQueries({ queryKey: ['shop', slug] })
    },
  })

  return {
    ...mutation,
    toggle: (currentlyFollowing: boolean) => (user ? mutation.mutate(!currentlyFollowing) : navigate('/login')),
  }
}

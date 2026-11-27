import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../../../lib/api'
import { useAuth } from '../../../lib/useAuth'
import type { User } from '../../../types/api'

/**
 * Opens the seller walkthrough automatically until the seller finishes or skips it once
 * (saved on their account, so it doesn't reappear on other devices), and lets them replay it.
 *
 * @param ready true once the page the tour points at has rendered.
 */
export function useSellerTour(ready: boolean) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [dismissed, setDismissed] = useState(false)
  const [replaying, setReplaying] = useState(false)

  const firstVisit = !!user?.shop && !user.seller_tour_completed_at

  const complete = useMutation({
    mutationFn: () => api<{ data: User }>('/seller/tour/complete', { method: 'POST' }),
    onSuccess: (response) => queryClient.setQueryData(['me'], response.data),
  })

  return {
    open: ready && (replaying || (firstVisit && !dismissed)),
    start: () => setReplaying(true),
    close: () => {
      setReplaying(false)
      setDismissed(true)
      if (firstVisit && !complete.isPending) complete.mutate()
    },
  }
}

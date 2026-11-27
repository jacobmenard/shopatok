import { ORDER_STATUS_LABEL } from '../lib/format'
import type { OrderStatus } from '../types/api'
import { Pill } from './ui'

const TONE = {
  pending: 'warning',
  confirmed: 'neutral',
  ready_for_pickup: 'brand',
  picked_up: 'info',
  delivered: 'success',
  cancelled: 'danger',
} as const

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  return <Pill label={ORDER_STATUS_LABEL[status]} tone={TONE[status]} />
}

import type { Shop } from '../../types/api'

export type ShopFormValues = {
  name: string
  category_id: string
  description: string
  street: string
  barangay: string
  city: string
  province: string
  zip: string
  landmark: string
  pickup_hours: string
  contact_mobile: string
  logo?: File
  banner?: File
}

export function shopToValues(shop?: Shop): ShopFormValues {
  return {
    name: shop?.name ?? '',
    category_id: shop?.category ? String(shop.category.id) : '',
    description: shop?.description ?? '',
    street: shop?.pickup.street ?? '',
    barangay: shop?.pickup.barangay ?? '',
    city: shop?.pickup.city ?? '',
    province: shop?.pickup.province ?? 'Metro Manila',
    zip: shop?.pickup.zip ?? '',
    landmark: shop?.pickup.landmark ?? '',
    pickup_hours: shop?.pickup.hours ?? '',
    contact_mobile: shop?.contact_mobile ?? '',
  }
}

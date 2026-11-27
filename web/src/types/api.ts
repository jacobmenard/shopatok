export type Paginated<T> = {
  data: T[]
  links: { next: string | null; prev: string | null }
  meta: { current_page: number; last_page: number; total: number; per_page: number }
}

export type Rating = { average: number; count: number }

export type User = {
  id: number
  name: string
  email: string
  mobile: string | null
  role: 'customer' | 'seller' | 'admin'
  seller_tour_completed_at: string | null
  shop?: { id: number; slug: string; name: string; status: ShopStatus } | null
}

export type ShopStatus = 'pending' | 'approved' | 'suspended'

export type Category = { id: number; name: string; slug: string; parent_id: number | null }

export type ProductSummary = {
  id: number
  slug: string
  name: string
  price_cents: number
  image_url: string | null
  rating: Rating
}

export type Shop = {
  id: number
  slug: string
  name: string
  description: string | null
  category: { id: number; name: string } | null
  logo_url: string | null
  banner_url: string | null
  city: string
  province: string
  pickup: {
    street: string
    barangay: string
    city: string
    province: string
    zip: string | null
    landmark: string | null
    hours: string | null
    full_address: string
  }
  contact_mobile: string
  status: ShopStatus
  rating: Rating
  followers_count: number
  products_count?: number
  posts_count?: number
  is_following?: boolean
  preview_products?: ProductSummary[]
}

export type Variant = {
  id: number
  name: string
  price_cents: number
  stock: number
  in_stock: boolean
  shop_price_cents?: number
  price_override_cents?: number
  sku?: string
}

export type ProductStatus = 'published' | 'unpublished'

export type Product = {
  id: number
  slug: string
  name: string
  description: string | null
  status: ProductStatus
  category: { id: number; name: string } | null
  shop?: { id: number; slug: string; name: string; logo_url: string | null }
  price_cents: number
  platform_fee_cents: number
  images?: { id: number; url: string }[]
  variants?: Variant[]
  total_stock?: number
  rating: Rating
  base_price_cents?: number
  sku?: string | null
  low_stock_threshold?: number
}

export type Post = {
  id: number
  caption: string
  published_at: string
  view_count: number
  likes_count: number
  comments_count: number
  liked_by_me: boolean
  unanswered_comments_count?: number
  shop?: { id: number; slug: string; name: string; logo_url: string | null }
  media?: { id: number; type: 'image' | 'video'; url: string }[]
  products?: ProductSummary[]
}

export type Comment = {
  id: number
  body: string
  status: 'visible' | 'hidden'
  author?: { id: number; name: string; is_shop: boolean }
  replies?: Comment[]
  created_at: string
}

export type CartItem = {
  id: number
  quantity: number
  unit_price_cents: number
  line_total_cents: number
  variant: { id: number; name: string; stock: number }
  product: { id: number; slug: string; name: string; image_url: string | null }
  shop: { id: number; slug: string; name: string }
}

export type Cart = {
  data: CartItem[]
  summary: { items_count: number; shops_count: number; subtotal_cents: number }
}

export type OrderStatus = 'pending' | 'confirmed' | 'ready_for_pickup' | 'picked_up' | 'delivered' | 'cancelled'

export type OrderItem = {
  id: number
  product_id: number | null
  product_name: string
  variant_name: string
  unit_price_cents: number
  quantity: number
  line_total_cents: number
  review_id?: number | null
}

export type Order = {
  id: number
  order_no: string
  status: OrderStatus
  payment_method: 'cod'
  payment_status: 'unpaid' | 'paid'
  customer_name: string
  customer_mobile?: string | null
  subtotal_cents: number
  discount_cents: number
  total_cents: number
  items_count?: number
  items?: OrderItem[]
  transaction_code?: string
  platform_fee_cents?: number
  earnings_cents?: number
  shop?: {
    id: number
    slug: string
    name: string
    pickup_address: string
    landmark: string | null
    pickup_hours: string | null
    contact_mobile: string
  }
  timeline: {
    placed_at: string
    confirmed_at: string | null
    ready_at: string | null
    picked_up_at: string | null
    delivered_at: string | null
    cancelled_at: string | null
  }
  cancel_reason: string | null
}

export type Review = {
  id: number
  rating: number
  body: string | null
  tags: string[]
  author_name: string
  is_anonymous: boolean
  variant_name: string
  verified_purchase: boolean
  helpful_count: number
  voted_helpful: boolean
  photos?: { id: number; url: string }[]
  shop_reply: string | null
  shop_replied_at: string | null
  product?: { id: number; slug: string; name: string }
  created_at: string
}

export type ReviewPage = Paginated<Review> & {
  summary: { average: number; count: number; distribution: Record<'1' | '2' | '3' | '4' | '5', number> }
}

export type PostQuota = { limit: number; remaining_today: number; resets_at: string }

export type SellerDashboard = {
  shop: { id: number; name: string; status: ShopStatus }
  today: { orders: number; items_sold: number; sales_cents: number; platform_fees_cents: number; earnings_cents: number }
  orders_needing_action: number
  reviews_needing_reply: number
  posts: PostQuota
  rating: Rating
}

export type ReviewSummary = {
  shop_rating: Rating
  needs_reply_total: number
  products: { id: number; slug: string; name: string; image_url: string | null; rating: Rating; needs_reply_count: number }[]
}

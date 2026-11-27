export type TourTarget =
  | 'stats'
  | 'new-post'
  | 'verify-pickup'
  | 'nav-products'
  | 'nav-orders'
  | 'nav-reviews'
  | 'nav-settings'

export type TourStep = {
  /** Element to highlight. Steps without one (or whose element isn't on screen) show centered. */
  target?: TourTarget
  title: string
  body: string
}

/** Marks an element as a walkthrough anchor: `<div {...tourAnchor('stats')}>`. */
export function tourAnchor(target: TourTarget) {
  return { 'data-tour': target }
}

export function findTourTarget(target: TourTarget | undefined): HTMLElement | null {
  return target ? document.querySelector<HTMLElement>(`[data-tour="${target}"]`) : null
}

export function sellerTourSteps({ shopName, approved, dailyPostLimit }: { shopName: string; approved: boolean; dailyPostLimit: number }): TourStep[] {
  return [
    {
      title: `Welcome to ${shopName}'s seller center`,
      body: approved
        ? 'Here’s a quick look at where everything is. It takes about a minute.'
        : 'Here’s a quick look at where everything is. Your shop is waiting for approval, so set up your products now and you’ll be ready to sell once it’s approved.',
    },
    {
      target: 'stats',
      title: 'Your day at a glance',
      body: 'See today’s orders, sales and earnings. Earnings are what you keep after Shopatok’s platform fee.',
    },
    {
      target: 'nav-products',
      title: 'Start with your products',
      body: 'Add photos, prices and variants like sizes and colors. Keep stock up to date so buyers only order what you have.',
    },
    {
      target: 'new-post',
      title: 'Post to the feed',
      body: approved
        ? `Posts show your products to shoppers in the feed. You get ${dailyPostLimit} posts a day, and the count resets at midnight.`
        : `Once your shop is approved, posts show your products to shoppers in the feed. You’ll get ${dailyPostLimit} posts a day.`,
    },
    {
      target: 'nav-orders',
      title: 'Handle new orders',
      body: 'Confirm each new order, then mark it ready when it’s packed. The number here shows orders waiting for you.',
    },
    {
      target: 'verify-pickup',
      title: 'Hand orders to the rider',
      body: 'When a rider arrives, type the pickup code they show you. Only hand over the items once the code matches.',
    },
    {
      target: 'nav-reviews',
      title: 'Reply to reviews',
      body: 'Answering buyers’ reviews builds trust with future shoppers. The number shows reviews still waiting for a reply.',
    },
    {
      target: 'nav-settings',
      title: 'Keep your shop details current',
      body: 'Your pickup address, hours and contact number tell riders where and when to collect orders.',
    },
    {
      title: 'You’re all set',
      body: 'You can replay this walkthrough anytime with “Take the tour” on your dashboard.',
    },
  ]
}

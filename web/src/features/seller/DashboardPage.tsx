import { Link } from 'react-router'
import { PlusIcon } from '../../components/icons'
import { Button, Card, ErrorState, PageLoader } from '../../components/ui'
import { useSellerDashboard } from '../../hooks/useSellerDashboard'
import { formatPeso } from '../../lib/format'
import { SellerTour } from './tour/SellerTour'
import { sellerTourSteps, tourAnchor } from './tour/sellerTourSteps'
import { useSellerTour } from './tour/useSellerTour'
import { VerifyPickupCard } from './VerifyPickupCard'

export function DashboardPage() {
  const dashboard = useSellerDashboard()
  const tour = useSellerTour(dashboard.isSuccess)

  if (dashboard.isPending) return <PageLoader />
  if (dashboard.isError) return <ErrorState message={dashboard.error.message} onRetry={() => dashboard.refetch()} />

  const d = dashboard.data
  const stats = [
    { label: 'Orders today', value: d.today.orders, note: `${d.orders_needing_action} waiting for you` },
    { label: 'Sales today', value: formatPeso(d.today.sales_cents), note: `${d.today.items_sold} items sold` },
    { label: 'Your earnings today', value: formatPeso(d.today.earnings_cents), note: `After ${formatPeso(d.today.platform_fees_cents)} platform fees`, accent: true },
    { label: 'Posts left today', value: `${d.posts.remaining_today} of ${d.posts.limit}`, note: 'Resets at 12:00 midnight' },
  ]

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{d.shop.name}</h1>
          <p className="text-sm text-muted"><span aria-hidden="true" className="text-star">★ </span>{d.rating.average.toFixed(1)} from {d.rating.count} reviews</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={tour.start}>Take the tour</Button>
          <Link to="/seller/posts" {...tourAnchor('new-post')} className="flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-extrabold text-white hover:bg-brand-dark">
            <PlusIcon size={18} /> New post · {d.posts.remaining_today} left today
          </Link>
        </div>
      </div>

      <div {...tourAnchor('stats')} className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
        {stats.map((s) => (
          <Card key={s.label} className="flex flex-col gap-1.5 p-4">
            <span className="text-[13px] font-semibold text-muted">{s.label}</span>
            <span className={`text-2xl font-extrabold ${s.accent ? 'text-success' : ''}`}>{s.value}</span>
            <span className="text-xs text-muted">{s.note}</span>
          </Card>
        ))}
      </div>

      <div {...tourAnchor('verify-pickup')}>
        <VerifyPickupCard />
      </div>

      {d.reviews_needing_reply > 0 && (
        <Link to="/seller/reviews" className="rounded-2xl bg-brand-soft p-4 text-sm font-bold text-brand-dark hover:bg-brand-soft-hover">
          {d.reviews_needing_reply} reviews are waiting for your reply →
        </Link>
      )}

      {tour.open && (
        <SellerTour
          steps={sellerTourSteps({ shopName: d.shop.name, approved: d.shop.status === 'approved', dailyPostLimit: d.posts.limit })}
          onClose={tour.close}
        />
      )}
    </div>
  )
}

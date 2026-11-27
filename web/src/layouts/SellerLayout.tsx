import { Link, NavLink, Outlet } from 'react-router'
import { Avatar, Pill } from '../components/ui'
import { Logo } from '../components/Logo'
import { type TourTarget, tourAnchor } from '../features/seller/tour/sellerTourSteps'
import { useSellerDashboard } from '../hooks/useSellerDashboard'
import { useAuth } from '../lib/useAuth'

export function SellerLayout() {
  const { user } = useAuth()
  const dashboard = useSellerDashboard()
  const shop = user?.shop

  const links: { to: string; label: string; end?: boolean; badge?: number; tour?: TourTarget }[] = [
    { to: '/seller', label: 'Dashboard', end: true },
    { to: '/seller/orders', label: 'Orders', badge: dashboard.data?.orders_needing_action, tour: 'nav-orders' },
    { to: '/seller/products', label: 'Products', tour: 'nav-products' },
    { to: '/seller/reviews', label: 'Reviews', badge: dashboard.data?.reviews_needing_reply, tour: 'nav-reviews' },
    { to: '/seller/posts', label: 'Posts' },
    { to: '/seller/settings', label: 'Shop settings', tour: 'nav-settings' },
  ]

  return (
    <div className="flex min-h-dvh flex-wrap bg-surface">
      <aside className="flex w-full flex-col gap-5 border-b border-line bg-white p-4 md:min-h-dvh md:w-60 md:border-b-0 md:border-r">
        <Link to="/seller" className="px-2"><Logo suffix="Seller" /></Link>
        <nav aria-label="Seller" className="flex flex-wrap gap-1 md:flex-col">
          {links.map(({ to, label, end, badge, tour }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              {...(tour && tourAnchor(tour))}
              className={({ isActive }) =>
                `flex h-11 items-center justify-between gap-3 rounded-xl px-3 text-sm ${isActive ? 'bg-brand-soft font-extrabold text-brand-dark' : 'font-semibold text-ink hover:bg-surface'}`
              }
            >
              {label}
              {!!badge && <span className="min-w-5 rounded-full bg-brand px-1.5 text-center text-[11px] font-extrabold text-white">{badge}</span>}
            </NavLink>
          ))}
        </nav>
        {shop && (
          <div className="mt-auto hidden flex-col gap-2 md:flex">
            {shop.status !== 'approved' && (
              <p className="rounded-xl bg-yellow-100 p-3 text-xs font-semibold leading-relaxed text-yellow-900">
                Your shop is {shop.status}. You can add products now; posting and selling start once Shopatok approves it.
              </p>
            )}
            <Link to={`/shops/${shop.slug}`} className="flex items-center gap-2.5 rounded-xl bg-surface p-2.5 hover:bg-line">
              <Avatar name={shop.name} size={36} />
              <span className="flex flex-col">
                <span className="text-sm font-bold">{shop.name}</span>
                <span className="text-xs text-muted">View shop page</span>
              </span>
            </Link>
            <Link to="/" className="px-2 text-xs font-bold text-muted hover:text-ink">← Back to shopping</Link>
          </div>
        )}
      </aside>
      <main id="main" className="min-w-0 flex-[999_1_560px] p-4 md:p-6">
        {shop && shop.status !== 'approved' && (
          <div className="mb-4 md:hidden"><Pill tone="warning">Shop {shop.status}</Pill></div>
        )}
        <Outlet />
      </main>
    </div>
  )
}

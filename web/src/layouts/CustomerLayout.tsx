import { type FormEvent, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { CartIcon, HomeIcon, ReceiptIcon, SearchIcon, StoreIcon, UserIcon } from '../components/icons'
import { Logo } from '../components/Logo'
import { useCartCount } from '../hooks/useCartCount'
import { useAuth } from '../lib/useAuth'

export function CustomerLayout() {
  const { user, logout } = useAuth()
  const cartCount = useCartCount()
  const navigate = useNavigate()
  const [term, setTerm] = useState('')

  const search = (event: FormEvent) => {
    event.preventDefault()
    navigate(`/shops?q=${encodeURIComponent(term.trim())}`)
  }

  const desktopLink = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-3.5 py-2 text-sm font-bold ${isActive ? 'bg-brand-soft text-brand-dark' : 'text-ink hover:bg-surface'}`

  return (
    <div className="min-h-dvh pb-20 md:pb-0">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <Link to="/" aria-label="Shopatok home"><Logo /></Link>

          <form role="search" onSubmit={search} className="hidden flex-1 md:block">
            <label className="flex h-11 items-center gap-2.5 rounded-full bg-surface px-4 text-muted">
              <SearchIcon size={18} />
              <span className="sr-only">Search shops</span>
              <input
                type="search"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Search shops by name, category or city"
                className="flex-1 bg-transparent text-[15px] text-ink outline-none"
              />
            </label>
          </form>

          <nav aria-label="Main" className="ml-auto hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={desktopLink}>Feed</NavLink>
            <NavLink to="/shops" className={desktopLink}>Shops</NavLink>
            {user && <NavLink to="/orders" className={desktopLink}>Orders</NavLink>}
            <NavLink to="/cart" className={desktopLink} aria-label={`Cart, ${cartCount} items`}>
              <span className="inline-flex items-center gap-1.5">
                <CartIcon size={18} /> Cart
                {cartCount > 0 && <span className="rounded-full bg-brand px-1.5 text-xs text-white">{cartCount}</span>}
              </span>
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-2 md:ml-2">
            {user ? (
              <>
                <Link to={user.shop ? '/seller' : '/sell'} className="hidden rounded-full border border-line px-3.5 py-2 text-sm font-bold hover:bg-surface sm:inline-block">
                  {user.shop ? 'Seller center' : 'Sell on Shopatok'}
                </Link>
                <button onClick={() => logout().then(() => navigate('/'))} className="rounded-full px-3 py-2 text-sm font-semibold text-muted hover:bg-surface">
                  Sign out
                </button>
              </>
            ) : (
              <Link to="/login" className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-white hover:bg-brand-dark">Sign in</Link>
            )}
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid h-[68px] grid-cols-5 border-t border-line bg-white md:hidden">
        {[
          { to: '/', label: 'Home', icon: HomeIcon, end: true },
          { to: '/shops', label: 'Shops', icon: StoreIcon },
          { to: '/cart', label: 'Cart', icon: CartIcon, badge: cartCount },
          { to: '/orders', label: 'Orders', icon: ReceiptIcon },
          { to: user ? (user.shop ? '/seller' : '/sell') : '/login', label: user ? 'Account' : 'Sign in', icon: UserIcon },
        ].map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink
            key={label}
            to={to}
            end={end}
            className={({ isActive }) => `relative flex flex-col items-center justify-center gap-1 text-[11px] font-bold ${isActive ? 'text-brand' : 'text-muted'}`}
          >
            <Icon size={24} />
            {label}
            {!!badge && <span className="absolute left-1/2 top-2 ml-1.5 min-w-[18px] rounded-full bg-brand px-1 text-center text-[11px] text-white">{badge}</span>}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

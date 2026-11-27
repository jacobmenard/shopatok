import { createBrowserRouter, Link, RouterProvider } from 'react-router'
import { EmptyState } from './components/ui'
import { LoginPage, RegisterPage } from './features/auth/AuthPages'
import { CartPage } from './features/cart/CartPage'
import { FeedPage } from './features/feed/FeedPage'
import { OrderDetailPage } from './features/orders/OrderDetailPage'
import { OrdersPage } from './features/orders/OrdersPage'
import { ProductPage } from './features/products/ProductPage'
import { DashboardPage } from './features/seller/DashboardPage'
import { OpenShopPage } from './features/seller/OpenShopPage'
import { ProductFormPage } from './features/seller/ProductFormPage'
import { SellerOrdersPage } from './features/seller/SellerOrdersPage'
import { SellerPostsPage } from './features/seller/SellerPostsPage'
import { SellerProductsPage } from './features/seller/SellerProductsPage'
import { SellerReviewsPage } from './features/seller/SellerReviewsPage'
import { ShopSettingsPage } from './features/seller/ShopSettingsPage'
import { ShopPage } from './features/shops/ShopPage'
import { ShopsPage } from './features/shops/ShopsPage'
import { CustomerLayout } from './layouts/CustomerLayout'
import { SellerLayout } from './layouts/SellerLayout'
import { RequireAuth, RequireShop } from './routes/guards'

function NotFound() {
  return (
    <EmptyState title="Page not found">
      <Link to="/" className="font-bold text-brand">Go to the feed</Link>
    </EmptyState>
  )
}

const router = createBrowserRouter([
  {
    element: <CustomerLayout />,
    children: [
      { index: true, element: <FeedPage /> },
      { path: 'shops', element: <ShopsPage /> },
      { path: 'shops/:slug', element: <ShopPage /> },
      { path: 'shops/:slug/products/:productSlug', element: <ProductPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'cart', element: <RequireAuth><CartPage /></RequireAuth> },
      { path: 'orders', element: <RequireAuth><OrdersPage /></RequireAuth> },
      { path: 'orders/:id', element: <RequireAuth><OrderDetailPage /></RequireAuth> },
      { path: 'sell', element: <RequireAuth><OpenShopPage /></RequireAuth> },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    path: 'seller',
    element: <RequireShop><SellerLayout /></RequireShop>,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'orders', element: <SellerOrdersPage /> },
      { path: 'products', element: <SellerProductsPage /> },
      { path: 'products/:id', element: <ProductFormPage /> },
      { path: 'posts', element: <SellerPostsPage /> },
      { path: 'reviews', element: <SellerReviewsPage /> },
      { path: 'settings', element: <ShopSettingsPage /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}

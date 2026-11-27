import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router'

import { Join, Login } from '../saas/Join'
import { PublicLanding, PublicStore } from '../saas/PublicStore'
import { SaasProvider } from '../saas/context'
import { AdminDashboard } from '../saas/dashboard/admin'
import { CustomerDashboard } from '../saas/dashboard/customer'
import { ResellerDashboard } from '../saas/dashboard/reseller'
import { SellerDashboard } from '../saas/dashboard/seller'
import { CartDrawer } from './components/CartDrawer'
import { Footer } from './components/Footer'
import { Nav } from './components/Nav'
import { LanguageProvider } from './lib/i18n'
import { StoreProvider } from './lib/store'
import { About } from './pages/About'
import { Checkout } from './pages/Checkout'
import { Home } from './pages/Home'
import { Product } from './pages/Product'
import { Reseller } from './pages/Reseller'
import { Sell } from './pages/Sell'
import { Sellers } from './pages/Sellers'
import { Shop } from './pages/Shop'
import { StorePage } from './pages/StorePage'
import { Wishlist } from './pages/Wishlist'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])
  return null
}

function Pages() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.main
        key={location.pathname}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="min-h-[60vh]"
      >
        <Routes location={location}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="product/:slug" element={<Product />} />
          <Route path="store/:sellerId" element={<StorePage />} />
          <Route path="sellers" element={<Sellers />} />
          <Route path="reseller" element={<Reseller />} />
          <Route path="sell" element={<Sell />} />
          <Route path="wishlist" element={<Wishlist />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="about" element={<About />} />

          <Route path="join" element={<Join />} />
          <Route path="login" element={<Login />} />

          <Route path="admin" element={<AdminDashboard />} />
          <Route path="admin/:section" element={<AdminDashboard />} />
          <Route path="seller" element={<SellerDashboard />} />
          <Route path="seller/:section" element={<SellerDashboard />} />
          <Route path="reseller/dashboard" element={<ResellerDashboard />} />
          <Route path="reseller/dashboard/:section" element={<ResellerDashboard />} />
          <Route path="account" element={<CustomerDashboard />} />
          <Route path="account/:section" element={<CustomerDashboard />} />

          <Route path="s/:slug" element={<PublicStore />} />
          <Route path="s/:slug/p/:pageSlug" element={<PublicLanding />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.main>
    </AnimatePresence>
  )
}

function Chrome() {
  const { pathname } = useLocation()
  const bare =
    pathname === '/join' ||
    pathname === '/login' ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/seller' ||
    pathname.startsWith('/seller/') ||
    pathname === '/reseller/dashboard' ||
    pathname.startsWith('/reseller/dashboard/') ||
    pathname === '/account' ||
    pathname.startsWith('/account/') ||
    pathname.startsWith('/s/')

  if (bare) return <Pages />

  return (
    <>
      <Nav />
      <Pages />
      <Footer />
      <CartDrawer />
    </>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <StoreProvider>
          <SaasProvider>
            <ScrollToTop />
            <Chrome />
          </SaasProvider>
        </StoreProvider>
      </LanguageProvider>
    </BrowserRouter>
  )
}

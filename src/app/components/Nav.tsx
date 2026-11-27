import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  Heart,
  LayoutGrid,
  LifeBuoy,
  LogIn,
  Menu,
  Package,
  Phone,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  UserRound,
  Wallet,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'

import { categories, categoryCount, loc } from '../../data/marketplace'
import { cx } from '../lib/cx'
import { LanguageSwitch, useI18n } from '../lib/i18n'
import { useStore } from '../lib/store'
import { useSaas } from '../../saas/context'
import { CategoryIcon, Container, SearchField } from './ui'

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <Link to="/" className={cx('group inline-flex shrink-0 items-center gap-2.5', className)} aria-label="Bazario home">
      <span className="round grid size-9 place-items-center rounded-[11px] bg-accent text-white shadow-[0_8px_18px_-10px_rgb(180_87_59/0.9)] transition-transform duration-300 group-hover:scale-105">
        <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" aria-hidden>
          <path d="M7 5.5h5.6c2.4 0 3.9 1.2 3.9 3.2 0 1.4-.8 2.3-2 2.8 1.6.4 2.5 1.5 2.5 3 0 2.2-1.6 3.6-4.3 3.6H7V5.5Zm2.6 2.2v3h2.8c1 0 1.6-.5 1.6-1.5s-.6-1.5-1.6-1.5H9.6Zm0 5v3.3h3c1.1 0 1.8-.6 1.8-1.6s-.7-1.7-1.8-1.7h-3Z" fill="currentColor" />
        </svg>
      </span>
      <span className="flex flex-col">
        <span className="font-display text-[26px] leading-none tracking-[-0.02em]">Bazario</span>
        {!compact && <span className="mt-1 text-[7.5px] font-semibold uppercase tracking-[0.28em] text-muted">Marketplace</span>}
      </span>
    </Link>
  )
}

const navLinks = [
  { to: '/shop', en: 'Shop all', bn: 'সব পণ্য' },
  { to: '/shop?offers=1', en: 'Offers', bn: 'অফার' },
  { to: '/sellers', en: 'Stores', bn: 'স্টোর' },
  { to: '/reseller', en: 'Reseller', bn: 'রিসেলার' },
  { to: '/sell', en: 'Sell on Bazario', bn: 'বিক্রেতা হোন' },
  { to: '/about', en: 'Help', bn: 'সহায়তা' },
]

export function Nav() {
  const store = useStore()
  const { session } = useSaas()
  const { lang, t, money, number } = useI18n()
  const dashboardPath = session.role === 'seller' ? '/seller' : session.role === 'reseller' ? '/reseller/dashboard' : session.role === 'customer' ? '/account' : '/admin'
  const navigate = useNavigate()
  const location = useLocation()
  const [query, setQuery] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [catOpen, setCatOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)

  useEffect(() => {
    setMobileOpen(false)
    setCatOpen(false)
    setAccountOpen(false)
  }, [location])

  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMobileOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  function submitSearch() {
    const value = query.trim()
    navigate(value ? `/shop?q=${encodeURIComponent(value)}` : '/shop')
    setMobileOpen(false)
  }

  return (
    <>
      <div className="bg-ink text-[#e7dfd2]">
        <Container className="flex h-9 items-center justify-between gap-3 text-[11.5px]">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <Phone className="size-3" strokeWidth={1.8} />
              <span className="hidden sm:inline">{t('Hotline 16247 · 9am–9pm', 'হটলাইন ১৬২৪৭ · সকাল ৯টা–রাত ৯টা')}</span>
              <span className="sm:hidden">{t('Hotline 16247', 'হটলাইন ১৬২৪৭')}</span>
            </span>
            <span className="hidden items-center gap-1.5 text-[#b9b0a2] md:flex">
              <Truck className="size-3.5" strokeWidth={1.8} />
              {t('Free delivery over ৳2,500', '৳২,৫০০+ অর্ডারে ফ্রি ডেলিভারি')}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link to={dashboardPath} className="hidden text-[#cfc5b6] transition-colors hover:text-white lg:inline">
              {t('Dashboard', 'ড্যাশবোর্ড')}
            </Link>
            <Link to="/sell" className="hidden text-[#cfc5b6] transition-colors hover:text-white lg:inline">
              {t('Become a seller', 'বিক্রেতা হোন')}
            </Link>
            <Link to="/reseller" className="hidden text-[#cfc5b6] transition-colors hover:text-white sm:inline">
              {t('Become a reseller', 'রিসেলার হোন')}
            </Link>
            <span className="h-3 w-px bg-white/20" aria-hidden />
            <LanguageSwitch />
          </div>
        </Container>
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-bg/92 backdrop-blur-xl">
        <Container className="flex h-[68px] items-center gap-2 sm:gap-4">
          <button type="button" aria-label={t('Open menu', 'মেনু খুলুন')} onClick={() => setMobileOpen(true)} className="grid size-10 shrink-0 place-items-center rounded-full transition-colors hover:bg-surface-2 lg:hidden">
            <Menu className="size-5" strokeWidth={1.7} />
          </button>

          <Logo compact />

          <div className="mx-auto hidden max-w-[600px] flex-1 md:block">
            <SearchField value={query} onChange={setQuery} onSubmit={submitSearch} />
          </div>

          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setAccountOpen((value) => !value)
                  setCatOpen(false)
                }}
                aria-expanded={accountOpen}
                className="flex h-10 items-center gap-2 rounded-full px-2.5 text-[13px] transition-colors hover:bg-surface-2 xl:px-3"
              >
                <UserRound className="size-[19px]" strokeWidth={1.6} />
                <span className="hidden flex-col items-start leading-tight xl:flex">
                  <span className="text-[10px] text-muted">{t('Hello', 'হ্যালো')}</span>
                  <span className="font-medium">{t('Account', 'অ্যাকাউন্ট')}</span>
                </span>
                <ChevronDown className={cx('hidden size-3.5 text-muted transition-transform xl:block', accountOpen && 'rotate-180')} />
              </button>
              <AnimatePresence>
                {accountOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 top-[calc(100%+8px)] w-64 overflow-hidden rounded-[16px] border border-line bg-surface p-2 shadow-lift"
                  >
                    <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">{t('Your Bazario', 'আপনার Bazario')}</p>
                    <Link to="/wishlist" className="flex h-10 items-center gap-2.5 rounded-[9px] px-3 text-[13.5px] transition-colors hover:bg-surface-2">
                      <Heart className="size-4 text-muted" strokeWidth={1.7} />
                      {t('Wishlist', 'উইশলিস্ট')}
                      {store.wishlist.length > 0 && <span className="ml-auto text-[11px] text-faint">{number(store.wishlist.length)}</span>}
                    </Link>
                    <Link to={dashboardPath} className="flex h-10 items-center gap-2.5 rounded-[9px] px-3 text-[13.5px] transition-colors hover:bg-surface-2">
                      <Wallet className="size-4 text-muted" strokeWidth={1.7} />
                      {t('My dashboard', 'আমার ড্যাশবোর্ড')}
                    </Link>
                    <Link to="/reseller" className="flex h-10 items-center gap-2.5 rounded-[9px] px-3 text-[13.5px] transition-colors hover:bg-surface-2">
                      <Sparkles className="size-4 text-muted" strokeWidth={1.7} />
                      {t('Reseller programme', 'রিসেলার প্রোগ্রাম')}
                    </Link>
                    <Link to="/sell" className="flex h-10 items-center gap-2.5 rounded-[9px] px-3 text-[13.5px] transition-colors hover:bg-surface-2">
                      <Store className="size-4 text-muted" strokeWidth={1.7} />
                      {t('Seller centre', 'সেলার সেন্টার')}
                    </Link>
                    <div className="my-1.5 h-px bg-line" />
                    <Link to="/account" className="flex h-10 items-center gap-2.5 rounded-[9px] px-3 text-[13.5px] transition-colors hover:bg-surface-2">
                      <Package className="size-4 text-muted" strokeWidth={1.7} />
                      {t('My orders', 'আমার অর্ডার')}
                    </Link>
                    <Link to="/login" className="flex h-10 items-center gap-2.5 rounded-[9px] px-3 text-[13.5px] transition-colors hover:bg-surface-2">
                      <LogIn className="size-4 text-muted" strokeWidth={1.7} />
                      {t('Sign in', 'সাইন ইন')}
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link to="/wishlist" aria-label={t('Wishlist', 'উইশলিস্ট')} className="relative hidden size-10 place-items-center rounded-full transition-colors hover:bg-surface-2 sm:grid">
              <Heart className="size-[19px]" strokeWidth={1.6} />
              {store.wishlist.length > 0 && (
                <span className="round absolute right-0.5 top-0.5 grid min-w-[17px] place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-white">{number(store.wishlist.length)}</span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => store.setOpen(true)}
              aria-label={t('Cart, {count} items', 'কার্ট, {count}টি পণ্য', { count: number(store.count) })}
              className={cx('ml-0.5 flex h-10 items-center gap-2 rounded-full border border-line-strong bg-surface transition-colors hover:border-fg', store.count > 0 ? 'pl-2.5 pr-1.5' : 'px-2.5')}
            >
              <ShoppingBag className="size-[18px]" strokeWidth={1.6} />
              <span className="hidden text-left leading-tight lg:flex lg:flex-col">
                <span className="text-[9.5px] text-muted">{t('Cart', 'কার্ট')}</span>
                <span className="text-[12px] font-semibold tabular-nums">{money(store.subtotal)}</span>
              </span>
              {store.count > 0 && (
                <span className="round grid size-6 place-items-center rounded-full bg-fg text-[10.5px] font-semibold tabular-nums text-bg">{number(store.count)}</span>
              )}
            </button>
          </div>
        </Container>

        {/* Mobile search stays visible so the marketplace is searchable on phones. */}
        <div className="px-4 pb-3 md:hidden">
          <SearchField value={query} onChange={setQuery} onSubmit={submitSearch} className="h-10" />
        </div>

        <div className="hidden border-t border-line/70 lg:block">
          <Container className="flex h-11 items-center gap-1 text-[13px]">
            <button
              type="button"
              onClick={() => setCatOpen((value) => !value)}
              aria-expanded={catOpen}
              className="mr-1 flex h-8 items-center gap-2 rounded-[8px] bg-fg px-3.5 font-medium text-bg transition-colors hover:bg-[#33302a]"
            >
              <LayoutGrid className="size-3.5" strokeWidth={1.8} />
              {t('All categories', 'সব ক্যাটাগরি')}
              <ChevronDown className={cx('size-3.5 transition-transform', catOpen && 'rotate-180')} />
            </button>
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/shop'}
                className={({ isActive }) =>
                  cx('flex h-8 items-center rounded-[8px] px-3 transition-colors hover:bg-surface-2', isActive ? 'text-fg' : 'text-muted')
                }
              >
                {t(link.en, link.bn)}
              </NavLink>
            ))}
            <div className="ml-auto flex items-center gap-4">
              <Link to="/shop?offers=1" className="flex items-center gap-1.5 text-[12.5px] font-medium text-accent hover:text-accent-ink">
                <Sparkles className="size-3.5" strokeWidth={1.8} />
                {t("Today's deals", 'আজকের সেরা ডিল')}
              </Link>
              <span className="h-3 w-px bg-line" aria-hidden />
              <span className="flex items-center gap-1.5 text-[12px] text-muted">
                <Truck className="size-3.5" strokeWidth={1.7} />
                {t('Cash on delivery nationwide', 'সারা দেশে ক্যাশ অন ডেলিভারি')}
              </span>
            </div>
          </Container>
        </div>

        <AnimatePresence>
          {catOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="absolute inset-x-0 top-full hidden border-b border-line bg-surface shadow-lift lg:block"
            >
              <Container className="grid gap-8 py-7 lg:grid-cols-[1fr_320px]">
                <div>
                  <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-faint">{t('Shop by category', 'ক্যাটাগরি অনুযায়ী কিনুন')}</p>
                  <div className="grid grid-cols-2 gap-1.5 xl:grid-cols-3">
                    {categories.map((category) => (
                      <Link
                        key={category.key}
                        to={`/shop?category=${category.key}`}
                        className="group flex items-center gap-3 rounded-[12px] px-3 py-2.5 transition-colors hover:bg-surface-2"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-surface-3 text-fg transition-colors group-hover:bg-surface">
                          <CategoryIcon name={category.icon} className="size-[18px]" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13.5px] font-medium">{loc(category.name, lang)}</span>
                          <span className="text-[11px] text-faint">{t('{n} products', '{n}টি পণ্য', { n: number(categoryCount(category.key)) })}</span>
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
                <div className="relative overflow-hidden rounded-[16px] bg-ink p-6 text-bg">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#c9b9a4]">{t('Grow with Bazario', 'Bazario-র সঙ্গে বাড়ুন')}</span>
                  <p className="font-display mt-2 text-[28px] leading-[1.15] text-balance">{t('Sell once. Earn twice.', 'একবার যোগ করুন, দুইভাবে আয় করুন।')}</p>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-[#c9bfae]">
                    {t('Open a store or start reselling in minutes — no inventory needed.', 'মিনিটেই নিজের স্টোর খুলুন বা রিসেল শুরু করুন — ইনভেন্টরি লাগবে না।')}
                  </p>
                  <Link to="/reseller" className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-surface px-4 text-[12.5px] font-medium text-fg transition-colors hover:bg-surface-2">
                    {t('Become a reseller', 'রিসেলার হোন')}
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </Container>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {catOpen && <button type="button" aria-label={t('Close categories', 'ক্যাটাগরি বন্ধ করুন')} onClick={() => setCatOpen(false)} className="fixed inset-0 z-30 hidden bg-ink/20 lg:block" />}
      {accountOpen && <button type="button" aria-label={t('Close menu', 'মেনু বন্ধ করুন')} onClick={() => setAccountOpen(false)} className="fixed inset-0 z-30 hidden sm:block" />}

      <AnimatePresence>
        {mobileOpen && (
          <motion.div className="fixed inset-0 z-50 bg-ink/40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)}>
            <motion.aside
              initial={{ x: -28, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -28, opacity: 0 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 flex w-[92%] max-w-[380px] flex-col bg-bg shadow-drawer"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex h-[68px] items-center justify-between border-b border-line px-4">
                <Logo />
                <button type="button" aria-label={t('Close menu', 'মেনু বন্ধ করুন')} onClick={() => setMobileOpen(false)} className="grid size-10 place-items-center rounded-full hover:bg-surface-2">
                  <X className="size-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4">
                <SearchField value={query} onChange={setQuery} onSubmit={submitSearch} />

                <div className="mt-5 grid grid-cols-2 gap-2">
                  {categories.slice(0, 6).map((category) => (
                    <Link key={category.key} to={`/shop?category=${category.key}`} className="flex items-center gap-2 rounded-[10px] border border-line bg-surface px-2.5 py-2 text-[12px]">
                      <CategoryIcon name={category.icon} className="size-4 text-accent" />
                      <span className="truncate">{loc(category.name, lang)}</span>
                    </Link>
                  ))}
                </div>

                <nav className="mt-5 flex flex-col">
                  {navLinks.map((link) => (
                    <Link key={link.to} to={link.to} className="flex h-11 items-center justify-between border-b border-line/70 text-[14.5px]">
                      {t(link.en, link.bn)}
                      <ArrowRight className="size-4 text-faint" />
                    </Link>
                  ))}
                  <Link to="/wishlist" className="flex h-11 items-center justify-between border-b border-line/70 text-[14.5px]">
                    {t('Wishlist', 'উইশলিস্ট')}
                    <span className="flex items-center gap-1.5 text-[12px] text-faint">
                      {number(store.wishlist.length)} <Heart className="size-4" />
                    </span>
                  </Link>
                  <Link to="/about" className="flex h-11 items-center justify-between border-b border-line/70 text-[14.5px]">
                    {t('Delivery & returns', 'ডেলিভারি ও রিটার্ন')}
                    <LifeBuoy className="size-4 text-faint" />
                  </Link>
                </nav>

                <div className="mt-5">
                  <LanguageSwitch />
                </div>

                <div className="mt-5 grid gap-2">
                  <Link to="/reseller" className="flex h-11 items-center justify-center gap-2 rounded-control bg-fg text-[13.5px] font-medium text-bg">
                    <Wallet className="size-4" />
                    {t('Become a reseller', 'রিসেলার হোন')}
                  </Link>
                  <Link to="/sell" className="flex h-11 items-center justify-center gap-2 rounded-control border border-line-strong text-[13.5px] font-medium">
                    <Store className="size-4" />
                    {t('Become a seller', 'বিক্রেতা হোন')}
                  </Link>
                </div>

                <p className="mt-6 flex items-center gap-1.5 text-[11.5px] text-faint">
                  <BadgeCheck className="size-3.5 text-positive" />
                  {t('Verified sellers · Secure checkout · Easy returns', 'ভেরিফায়েড বিক্রেতা · নিরাপদ চেকআউট · সহজ রিটার্ন')}
                </p>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

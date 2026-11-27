import { motion } from 'motion/react'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  PackageCheck,
  Quote,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  Undo2,
  Wallet,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'

import {
  bestSellers,
  categories,
  categoryCount,
  featuredProducts,
  loc,
  newArrivals,
  reviews,
  sellers,
  specialOffers,
  type Product,
} from '../../data/marketplace'
import { ProductCard } from '../components/ProductCard'
import { SellerCard } from '../components/SellerCard'
import { ButtonLink, CategoryIcon, Container, Price, Rating, Reveal, SearchField, SectionHead } from '../components/ui'
import { useI18n } from '../lib/i18n'

const ease = [0.22, 1, 0.36, 1] as const

function useMidnightCountdown() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const end = new Date()
  end.setHours(23, 59, 59, 999)
  const left = Math.max(0, end.getTime() - now)
  return {
    hours: Math.floor(left / 3_600_000),
    minutes: Math.floor((left % 3_600_000) / 60_000),
    seconds: Math.floor((left % 60_000) / 1000),
  }
}

export function Home() {
  const { t, number, lang } = useI18n()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const countdown = useMidnightCountdown()

  const quickTags = [
    { label: t('Jamdani saree', 'জামদানি শাড়ি'), query: 'জামদানি' },
    { label: t('Smartwatch', 'স্মার্টওয়াচ'), query: 'স্মার্টওয়াচ' },
    { label: t('Vitamin C', 'ভিটামিন সি'), query: 'সিরাম' },
    { label: t('Miniket rice', 'মিনিকেট চাল'), query: 'চাল' },
    { label: t('Panjabi', 'পাঞ্জাবি'), query: 'পাঞ্জাবি' },
  ]

  function search(value: string) {
    navigate(`/shop?q=${encodeURIComponent(value.trim())}`)
  }

  return (
    <>
      {/* Hero */}
      <section className="pt-4 sm:pt-6">
        <Container>
          <div className="relative overflow-hidden rounded-[24px] border border-line bg-surface">
            <div className="grid items-stretch gap-0 lg:grid-cols-[1.02fr_0.98fr]">
              <div className="relative z-10 flex min-w-0 w-full flex-col justify-center px-5 py-10 sm:px-10 sm:py-14 lg:px-12">
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease }}
                  className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-bg/60 px-3 py-1.5 text-[11px] font-medium text-muted"
                >
                  <span className="round size-1.5 rounded-full bg-accent" />
                  {t("Bangladesh's multi-vendor marketplace", 'বাংলাদেশের মাল্টি-ভেন্ডর মার্কেটপ্লেস')}
                </motion.p>

                <h1 className="font-display mt-5 text-[32px] leading-[1.22] sm:text-[50px] lg:text-[56px]">
                  {t('Everything you want,', 'যা খুঁজছেন,')}{' '}
                  <span className="relative inline-block text-accent">
                    {t('in one place.', 'সব এক ঠিকানায়।')}
                    <svg className="absolute -bottom-1 left-0 h-2 w-full text-accent/25" viewBox="0 0 200 8" preserveAspectRatio="none" aria-hidden>
                      <path d="M1 5.5C40 2 90 2 199 5" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
                    </svg>
                  </span>
                </h1>

                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.12, ease }}
                  className="mt-5 max-w-md text-[14px] leading-relaxed text-muted sm:text-[15px]"
                >
                  {t(
                    'Verified sellers and thousands of everyday essentials, delivered to all 64 districts. Buy directly, or resell and earn on every order.',
                    'ভেরিফায়েড বিক্রেতা আর হাজারো প্রয়োজনীয় পণ্য, ৬৪ জেলায় ডেলিভারি। সরাসরি কিনুন, অথবা রিসেল করে প্রতিটি অর্ডারে আয় করুন।',
                  )}
                </motion.p>

                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2, ease }} className="mt-6">
                  <SearchField value={query} onChange={setQuery} onSubmit={() => query.trim() && search(query)} className="h-12 max-w-[460px]" placeholder={t('What are you looking for today?', 'আজ কী খুঁজছেন?')} />
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-faint">{t('Popular:', 'জনপ্রিয়:')}</span>
                    {quickTags.map((tag) => (
                      <button
                        key={tag.query}
                        type="button"
                        onClick={() => search(tag.query)}
                        className="rounded-full border border-line bg-bg/60 px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-line-strong hover:text-fg"
                      >
                        {tag.label}
                      </button>
                    ))}
                  </div>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.28, ease }} className="mt-7 flex flex-wrap items-center gap-2.5">
                  <ButtonLink to="/shop" size="lg">
                    {t('Shop now', 'এখনই কিনুন')}
                    <ArrowRight />
                  </ButtonLink>
                  <ButtonLink to="/reseller" size="lg" variant="secondary">
                    <Wallet />
                    {t('Start reselling', 'রিসেলিং শুরু করুন')}
                  </ButtonLink>
                </motion.div>

                <div className="mt-8 grid grid-cols-3 gap-3 border-t border-line pt-5 sm:flex sm:flex-wrap sm:items-center sm:gap-x-7">
                  {[
                    { value: number(12400), suffix: '+', label: t('products', 'পণ্য') },
                    { value: number(420), suffix: '+', label: t('verified sellers', 'ভেরিফায়েড বিক্রেতা') },
                    { value: number(64), suffix: '', label: t('districts covered', 'জেলায় ডেলিভারি') },
                  ].map((stat) => (
                    <div key={stat.label}>
                      <p className="font-display text-[21px] leading-none sm:text-[24px]">
                        {stat.value}
                        <span className="text-accent">{stat.suffix}</span>
                      </p>
                      <p className="mt-1 text-[10.5px] uppercase tracking-[0.12em] text-faint">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative hidden min-h-[420px] bg-surface-3/70 p-5 sm:block lg:min-h-[560px] lg:p-7">
                <div className="grid grid-cols-[1.15fr_0.85fr] gap-2.5">
                  <Link to="/shop?category=fashion" className="image-frame group relative overflow-hidden rounded-[16px]">
                    <img src="/images/market/saree.jpg" alt={t('Handloom saree', 'হ্যান্ডলুম শাড়ি')} className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" fetchPriority="high" />
                    <span className="absolute bottom-2.5 left-2.5 rounded-full bg-surface/90 px-2.5 py-1 text-[10.5px] font-medium backdrop-blur">{t('Handloom edit', 'হ্যান্ডলুম কালেকশন')}</span>
                  </Link>
                  <div className="flex flex-col gap-2.5">
                    <Link to="/product/nova-x9-pro" className="image-frame group relative aspect-square overflow-hidden rounded-[16px]">
                      <img src="/images/market/phone.jpg" alt={t('Nova X9 Pro', 'নোভা X9 প্রো')} className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                    </Link>
                    <Link to="/shop?category=beauty" className="image-frame group relative flex-1 overflow-hidden rounded-[16px]">
                      <img src="/images/market/skincare.jpg" alt={t('Skincare', 'স্কিনকেয়ার')} className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                      <span className="absolute bottom-2.5 left-2.5 rounded-full bg-surface/90 px-2.5 py-1 text-[10.5px] font-medium backdrop-blur">{t('Up to 30% off', '৩০% পর্যন্ত ছাড়')}</span>
                    </Link>
                  </div>
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.5, ease }}
                  className="mt-2.5 flex items-center gap-2.5 rounded-[12px] border border-line bg-surface/95 p-3"
                >
                  <span className="round grid size-8 shrink-0 place-items-center rounded-full bg-positive/10 text-positive">
                    <PackageCheck className="size-4" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11.5px] font-medium">{t('One cart, many stores', 'এক কার্ট, অনেক স্টোর')}</p>
                    <p className="truncate text-[10.5px] text-muted">{t('Packed and tracked together', 'একসাথে প্যাকিং ও ট্র্যাকিং')}</p>
                  </div>
                  <BadgeCheck className="size-4 shrink-0 text-positive" />
                </motion.div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Trust bar */}
      <Container className="mt-3">
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-4">
          {[
            { icon: Truck, title: t('Fast delivery', 'দ্রুত ডেলিভারি'), body: t('24h in Dhaka', 'ঢাকায় ২৪ ঘণ্টা') },
            { icon: ShieldCheck, title: t('Authentic products', 'অরিজিনাল পণ্য'), body: t('Verified sellers only', 'শুধু যাচাই করা বিক্রেতা') },
            { icon: Undo2, title: t('Easy returns', 'সহজ রিটার্ন'), body: t('7 days, no fuss', '৭ দিন, ঝামেলা ছাড়াই') },
            { icon: Wallet, title: t('Cash on delivery', 'ক্যাশ অন ডেলিভারি'), body: t('Pay when it arrives', 'হাতে পেয়ে পেমেন্ট') },
          ].map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex items-center gap-2.5 bg-surface px-3.5 py-3 sm:px-5">
              <Icon className="size-4 shrink-0 text-accent" strokeWidth={1.7} />
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium">{title}</p>
                <p className="truncate text-[10.5px] text-faint">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>

      {/* Categories */}
      <section className="pt-12 sm:pt-16">
        <Container>
          <Reveal>
            <SectionHead
              eyebrow={t('Browse the marketplace', 'মার্কেটপ্লেস ঘুরে দেখুন')}
              title={t('Shop by category', 'ক্যাটাগরি অনুযায়ী কিনুন')}
              action={
                <Link to="/shop" className="hidden items-center gap-1.5 text-[13px] text-muted transition-colors hover:text-fg sm:inline-flex">
                  {t('All categories', 'সব ক্যাটাগরি')}
                  <ArrowRight className="size-3.5" />
                </Link>
              }
            />
          </Reveal>
          <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
            {categories.map((category, index) => (
              <Reveal key={category.key} delay={index * 0.03}>
                <Link
                  to={`/shop?category=${category.key}`}
                  className="group flex h-full flex-col items-center gap-2.5 rounded-[16px] border border-line/80 bg-surface px-2 py-4 text-center transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-soft"
                >
                  <span className="grid size-11 place-items-center rounded-[13px] bg-surface-3 text-fg transition-colors duration-300 group-hover:bg-accent-soft group-hover:text-accent">
                    <CategoryIcon name={category.icon} />
                  </span>
                  <span className="text-[12.5px] font-medium leading-tight">{loc(category.name, lang)}</span>
                  <span className="text-[10.5px] text-faint">{t('{n} products', '{n}টি পণ্য', { n: number(categoryCount(category.key)) })}</span>
                </Link>
              </Reveal>
            ))}
            <Reveal delay={0.24}>
              <Link to="/shop" className="group flex h-full flex-col items-center justify-center gap-2.5 rounded-[16px] border border-dashed border-line-strong bg-transparent px-2 py-4 text-center transition-colors hover:border-fg">
                <span className="grid size-11 place-items-center rounded-[13px] bg-fg text-bg">
                  <ChevronRight className="size-5" />
                </span>
                <span className="text-[12.5px] font-medium leading-tight">{t('View all', 'সব দেখুন')}</span>
                <span className="text-[10.5px] text-faint">{t('{n}+ items', '{n}+ পণ্য', { n: number(12400) })}</span>
              </Link>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* Flash deals */}
      <section className="pt-12 sm:pt-16">
        <Container>
          <div className="rounded-[20px] border border-line bg-surface-2/55 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-[12px] bg-accent text-white">
                  <Sparkles className="size-[18px]" strokeWidth={1.8} />
                </span>
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">{t('Flash deals', 'ফ্ল্যাশ ডিল')}</p>
                  <h2 className="font-display text-[25px] leading-tight">{t("Today's best offers", 'আজকের সেরা অফার')}</h2>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-[11px] text-muted">
                  <Clock3 className="size-3.5" strokeWidth={1.8} />
                  <span className="hidden sm:inline">{t('Ends in', 'শেষ হবে')}</span>
                  <span className="flex items-center gap-1 font-semibold tabular-nums text-fg">
                    <span className="rounded-[5px] bg-surface px-1.5 py-1 text-[11px]">{number(countdown.hours).padStart(2, '0')}</span>:
                    <span className="rounded-[5px] bg-surface px-1.5 py-1 text-[11px]">{number(countdown.minutes).padStart(2, '0')}</span>:
                    <span className="rounded-[5px] bg-surface px-1.5 py-1 text-[11px]">{number(countdown.seconds).padStart(2, '0')}</span>
                  </span>
                </div>
                <Link to="/shop?offers=1" className="flex h-8 items-center gap-1 rounded-full border border-line-strong bg-surface px-3 text-[11.5px] font-medium transition-colors hover:border-fg">
                  {t('See all', 'সব দেখুন')}
                  <ArrowRight className="size-3" />
                </Link>
              </div>
            </div>
            <div className="scrollbar-none mt-4 flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-5">
              {specialOffers.slice(0, 5).map((product) => (
                <div key={product.slug} className="w-[168px] shrink-0 sm:w-auto">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* Featured */}
      <section className="pt-12 sm:pt-16">
        <Container>
          <Reveal>
            <SectionHead
              eyebrow={t('Handpicked for you', 'আপনার জন্য বাছাই করা')}
              title={t('Featured products', 'নির্বাচিত পণ্য')}
              subtitle={t('Fresh picks across tech, fashion, beauty and everyday essentials.', 'টেক, ফ্যাশন, বিউটি আর দৈনন্দিন প্রয়োজন — সব বিভাগ থেকে বাছাই।')}
              action={
                <ButtonLink to="/shop" variant="secondary" size="sm">
                  {t('Browse all', 'সব দেখুন')}
                  <ArrowRight />
                </ButtonLink>
              }
            />
          </Reveal>
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
            {featuredProducts.slice(0, 8).map((product, index) => (
              <Reveal key={product.slug} delay={(index % 4) * 0.05}>
                <ProductCard product={product} priority={index < 2} className="h-full" />
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* Bestsellers */}
      <section className="pt-12 sm:pt-16">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[340px_1fr] lg:gap-12">
            <Reveal className="lg:pt-2">
              <p className="mb-2.5 flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.18em] text-accent">
                <span className="h-px w-6 bg-accent/60" aria-hidden />
                {t('Sales leaders', 'বিক্রির শীর্ষে')}
              </p>
              <h2 className="font-display text-[30px] sm:text-[38px]">{t('Bestselling this week', 'এই সপ্তাহের বেস্টসেলার')}</h2>
              <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed text-muted">
                {t(
                  'Ranked by orders placed in the last seven days, across every category and seller on Bazario.',
                  'গত সাত দিনে অর্ডারের ভিত্তিতে সাজানো — Bazario-র সব ক্যাটাগরি ও বিক্রেতা মিলিয়ে।',
                )}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-2">
                {[t('Electronics', 'ইলেকট্রনিক্স'), t('Fashion', 'ফ্যাশন'), t('Beauty', 'বিউটি')].map((tag) => (
                  <span key={tag} className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] text-muted">
                    {tag}
                  </span>
                ))}
              </div>
              <ButtonLink to="/shop?sort=popular" variant="secondary" className="mt-6">
                {t('View the full list', 'পুরো তালিকা দেখুন')}
                <ArrowRight />
              </ButtonLink>
            </Reveal>

            <div className="grid gap-2 sm:grid-cols-2">
              {bestSellers.slice(0, 6).map((product, index) => (
                <Reveal key={product.slug} delay={index * 0.04}>
                  <BestsellerRow product={product} rank={index + 1} />
                </Reveal>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* Stores */}
      <section className="pt-12 sm:pt-16">
        <Container>
          <Reveal>
            <SectionHead
              eyebrow={t('Stores worth following', 'ভরসার স্টোর')}
              title={t('Popular sellers', 'জনপ্রিয় বিক্রেতা')}
              subtitle={t('Independent businesses with verified identities, fast dispatch and real reviews.', 'যাচাই করা পরিচয়, দ্রুত ডেলিভারি এবং সত্যিকারের রিভিউসহ স্বাধীন ব্যবসা।')}
              action={
                <Link to="/sellers" className="hidden items-center gap-1.5 text-[13px] text-muted transition-colors hover:text-fg sm:inline-flex">
                  {t('All stores', 'সব স্টোর')}
                  <ArrowRight className="size-3.5" />
                </Link>
              }
            />
          </Reveal>
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sellers.slice(0, 6).map((seller, index) => (
              <Reveal key={seller.id} delay={(index % 3) * 0.05}>
                <SellerCard seller={seller} className="h-full" />
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* New arrivals */}
      <section className="pt-12 sm:pt-16">
        <Container>
          <Reveal>
            <SectionHead
              eyebrow={t('Just landed', 'সদ্য এসেছে')}
              title={t('New arrivals', 'নতুন পণ্য')}
              action={
                <ButtonLink to="/shop?sort=new" variant="secondary" size="sm">
                  {t('See what’s new', 'নতুন কী আছে')}
                  <ArrowRight />
                </ButtonLink>
              }
            />
          </Reveal>
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
            {newArrivals.slice(0, 5).map((product, index) => (
              <Reveal key={product.slug} delay={index * 0.05}>
                <ProductCard product={product} className="h-full" />
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* Reseller programme */}
      <section className="pt-12 sm:pt-16">
        <Container>
          <div className="relative overflow-hidden rounded-[24px] bg-ink px-5 py-8 text-[#e9e1d4] sm:px-8 sm:py-10 lg:px-12">
            <div className="pointer-events-none absolute -right-24 -top-24 size-[360px] rounded-full bg-accent/20 blur-3xl" aria-hidden />
            <div className="relative grid gap-9 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-14">
              <div>
                <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#c7ad8e]">
                  <CircleDollarSign className="size-3.5" />
                  {t('Reseller programme', 'রিসেলার প্রোগ্রাম')}
                </p>
                <h2 className="font-display mt-3 max-w-lg text-[30px] leading-[1.25] text-[#f7f2ea] sm:text-[38px]">
                  {t('Start your own business without holding any inventory.', 'কোনো ইনভেন্টরি ছাড়াই নিজের ব্যবসা শুরু করুন।')}
                </h2>
                <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-[#a99f90]">
                  {t(
                    'Pick anything from the marketplace, set your own selling price, and share your link. We handle the stock, packing and delivery — you keep the margin.',
                    'মার্কেটপ্লেস থেকে যেকোনো পণ্য বাছুন, নিজের বিক্রয়মূল্য ঠিক করুন আর লিংক শেয়ার করুন। স্টক, প্যাকিং ও ডেলিভারি আমাদের — লাভ আপনার।',
                  )}
                </p>

                <div className="mt-7 grid gap-3 sm:grid-cols-3">
                  {[
                    { step: '01', title: t('Pick a product', 'পণ্য বাছুন'), body: t('From 12,000+ verified listings', '১২,০০০+ যাচাই করা পণ্য থেকে') },
                    { step: '02', title: t('Set your price', 'নিজের দাম ঠিক করুন'), body: t('Suggested price and profit shown', 'প্রস্তাবিত দাম ও লাভ দেখে নিন') },
                    { step: '03', title: t('Share & earn', 'শেয়ার করে আয় করুন'), body: t('Commission on every paid order', 'প্রতিটি পেমেন্টে কমিশন') },
                  ].map((item) => (
                    <div key={item.step} className="rounded-[13px] border border-white/10 bg-white/[0.035] p-3.5">
                      <span className="font-display text-[18px] text-[#c7ad8e]">{item.step}</span>
                      <p className="mt-1 text-[12.5px] font-medium text-[#f2ece2]">{item.title}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#8f8577]">{item.body}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-7 flex flex-wrap gap-2.5">
                  <ButtonLink to="/reseller" variant="surface" size="lg">
                    {t('Become a reseller', 'রিসেলার হোন')}
                    <ArrowRight />
                  </ButtonLink>
                  <ButtonLink to="/sell" variant="ghost" size="lg" className="text-[#d8cec0] hover:bg-white/10 hover:text-white">
                    {t('Or open a seller store', 'অথবা বিক্রেতার স্টোর খুলুন')}
                  </ButtonLink>
                </div>
              </div>

              <div className="rounded-[16px] border border-white/10 bg-white/[0.04] p-4 backdrop-blur">
                <div className="flex items-center justify-between">
                  <p className="text-[11.5px] font-medium text-[#e9e1d4]">{t('Your earning sheet', 'আপনার আয়ের হিসাব')}</p>
                  <span className="rounded-full border border-white/15 px-2 py-0.5 text-[9.5px] text-[#a99f90]">{t('Example', 'উদাহরণ')}</span>
                </div>
                <ul className="mt-2 divide-y divide-white/10">
                  {[...specialOffers]
                    .sort((a, b) => b.commission - a.commission)
                    .slice(0, 3)
                    .map((product) => (
                      <li key={product.slug} className="flex items-center gap-3 py-2.5">
                        <span className="image-frame size-10 shrink-0 rounded-[8px]">
                          <img src={product.image} alt="" className="size-full object-cover" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[11.5px] text-[#e9e1d4]">{loc(product.name, 'en')}</span>
                          <span className="text-[10px] text-[#8f8577]">{t('per order', 'প্রতি অর্ডারে')}</span>
                        </span>
                        <span className="text-[12px] font-semibold tabular-nums text-[#f0d9b8]">৳ {product.commission}</span>
                      </li>
                    ))}
                </ul>
                <p className="mt-2 text-[10px] leading-relaxed text-[#8f8577]">
                  {t('Illustrative commissions from live listings. Payouts launch with seller accounts.', 'লাইভ তালিকা থেকে উদাহরণমূলক কমিশন। সেলার অ্যাকাউন্টের সঙ্গে পেআউট চালু হবে।')}
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Seller CTA */}
      <section className="pt-12 sm:pt-16">
        <Container>
          <div className="grid items-center gap-6 rounded-[22px] border border-line bg-surface px-5 py-8 sm:px-8 lg:grid-cols-[1fr_auto] lg:gap-10">
            <div className="flex items-start gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-accent-soft text-accent">
                <Store className="size-5" strokeWidth={1.7} />
              </span>
              <div>
                <h2 className="font-display text-[26px] leading-tight sm:text-[30px]">{t('Have products to sell? Open your store.', 'বিক্রি করার পণ্য আছে? নিজের স্টোর খুলুন।')}</h2>
                <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-muted">
                  {t(
                    'List your products, manage stock and reach customers in all 64 districts. Seller onboarding is free during launch.',
                    'পণ্য লিস্ট করুন, স্টক সামলান আর ৬৪ জেলার ক্রেতার কাছে পৌঁছান। লঞ্চের সময় বিক্রেতা অনবোর্ডিং ফ্রি।',
                  )}
                </p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px] text-muted">
                  {[t('No listing fee', 'লিস্টিং ফি নেই'), t('Weekly payouts', 'সাপ্তাহিক পেআউট'), t('Dedicated support', 'নিবেদিত সাপোর্ট')].map((item) => (
                    <span key={item} className="flex items-center gap-1.5">
                      <BadgeCheck className="size-3.5 text-positive" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <ButtonLink to="/sell" size="lg" className="justify-self-start lg:justify-self-end">
              {t('Become a seller', 'বিক্রেতা হোন')}
              <ArrowUpRight />
            </ButtonLink>
          </div>
        </Container>
      </section>

      {/* Reviews */}
      <section className="pt-12 sm:pt-16">
        <Container>
          <Reveal>
            <SectionHead
              eyebrow={t('From our customers', 'ক্রেতাদের কাছ থেকে')}
              title={t('Reviews that mean something', 'সত্যিকারের রিভিউ')}
              subtitle={t('Every review comes from a delivered order. No edits, no invented names.', 'প্রতিটি রিভিউ আসে ডেলিভারি হওয়া অর্ডার থেকে। সম্পাদনা নেই, বানানো নাম নেই।')}
            />
          </Reveal>
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {reviews.map((review, index) => (
              <Reveal key={review.id} delay={index * 0.05}>
                <figure className="flex h-full flex-col rounded-[18px] border border-line/80 bg-surface p-5">
                  <Quote className="size-4 text-accent/50" />
                  <blockquote className="mt-3 flex-1 text-[13px] leading-relaxed text-[#454037]">“{loc(review.text, lang)}”</blockquote>
                  <div className="mt-4">
                    <Rating value={review.rating} />
                  </div>
                  <figcaption className="mt-3 flex items-center gap-2.5 border-t border-line pt-3">
                    <span className="round grid size-8 place-items-center rounded-full bg-surface-2 text-[11px] font-semibold text-fg">
                      {loc(review.name, lang).slice(0, 1)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] font-medium">{loc(review.name, lang)}</p>
                      <p className="truncate text-[10px] text-faint">{loc(review.city, lang)}</p>
                    </div>
                    <span className="ml-auto max-w-[84px] truncate text-[9.5px] text-faint">{loc(review.item, lang)}</span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>
    </>
  )
}

function BestsellerRow({ product, rank }: { product: Product; rank: number }) {
  const { lang, t, number } = useI18n()
  const rankLabel = number(rank).padStart(2, lang === 'bn' ? '০' : '0')
  return (
    <Link
      to={`/product/${product.slug}`}
      className="group flex items-center gap-3 rounded-[15px] border border-line/80 bg-surface p-2.5 transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-soft"
    >
      <span className="w-7 shrink-0 text-center font-display text-[26px] leading-none text-line-strong">{rankLabel}</span>
      <span className="image-frame size-14 shrink-0 rounded-[10px]">
        <img src={product.image} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[12px] font-medium leading-snug">{loc(product.name, lang)}</span>
        <span className="mt-1 flex items-center gap-1.5 text-[10.5px] text-faint">
          <span className="flex items-center gap-0.5">
            <svg viewBox="0 0 24 24" className="size-2.5 fill-gold text-gold" aria-hidden>
              <path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.4 6.2 20.4l1.1-6.4L2.6 9.4l6.5-.9L12 2.6Z" />
            </svg>
            {product.rating.toFixed(1)}
          </span>
          <span>·</span>
          <span>{t('{n} sold', '{n} বিক্রি', { n: number(product.sold) })}</span>
        </span>
      </span>
      <span className="shrink-0 pr-1">
        <Price product={product} size="sm" />
      </span>
    </Link>
  )
}

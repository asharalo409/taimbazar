import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronRight,
  Heart,
  MapPin,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Share2,
  ShoppingBag,
  Truck,
  Wallet,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'

import {
  bySlug,
  categoryByKey,
  discountPercent,
  loc,
  products,
  sellerById,
  suggestedResalePrice,
} from '../../data/marketplace'
import { ProductCard } from '../components/ProductCard'
import { Button, ButtonLink, Container, Price, QtyStepper, Rating, SectionHead } from '../components/ui'
import { cx } from '../lib/cx'
import { useI18n } from '../lib/i18n'
import { useStore } from '../lib/store'

export function Product() {
  const { slug } = useParams()
  const product = slug ? bySlug(slug) : undefined
  const navigate = useNavigate()
  const store = useStore()
  const { lang, t, money, number } = useI18n()

  const [optionIndex, setOptionIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [view, setView] = useState(0)
  const [openSection, setOpenSection] = useState<number | null>(0)
  const [resellOpen, setResellOpen] = useState(false)
  const [resellPrice, setResellPrice] = useState(0)
  const [resellAdded, setResellAdded] = useState(false)
  const [shared, setShared] = useState(false)

  useEffect(() => {
    if (!product) return
    setOptionIndex(0)
    setQuantity(1)
    setView(0)
    setResellPrice(suggestedResalePrice(product))
    setResellAdded(false)
    window.scrollTo({ top: 0 })
    // Reset only when the product changes; the language switch keeps selections.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.slug])

  useEffect(() => {
    if (!resellOpen) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setResellOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [resellOpen])

  if (!product) return <Navigate to="/shop" replace />

  const option = product.options ? loc(product.options.values[optionIndex] ?? product.options.values[0], lang) : undefined
  const seller = sellerById(product.seller)
  const category = categoryByKey(product.category)
  const discount = discountPercent(product)
  const inStock = product.stock > 0
  const lowStock = product.stock > 0 && product.stock <= 12

  const views = [
    { label: t('Full view', 'পূর্ণ ছবি'), position: '50% 50%', scale: 1 },
    { label: t('Detail', 'ক্লোজ-আপ'), position: '50% 28%', scale: 1.55 },
    { label: t('Texture', 'টেক্সচার'), position: '50% 72%', scale: 2.1 },
    { label: t('In context', 'ব্যবহারে'), position: '38% 44%', scale: 1.22 },
  ]

  const related = products.filter((item) => item.slug !== product.slug && (item.category === product.category || item.featured)).slice(0, 4)

  const sections = [
    {
      title: t('Product details', 'পণ্যের বিবরণ'),
      body: [loc(product.description, lang), ...product.details.map((detail) => loc(detail, lang))],
    },
    {
      title: t('Delivery & returns', 'ডেলিভারি ও রিটার্ন'),
      body: [
        t('Inside Dhaka: ৳60, delivered within 24 hours.', 'ঢাকার ভেতরে: ৳৬০, ২৪ ঘণ্টায় ডেলিভারি।'),
        t('Outside Dhaka: ৳120, delivered in 48–72 hours.', 'ঢাকার বাইরে: ৳১২০, ৪৮–৭২ ঘণ্টায় ডেলিভারি।'),
        t('Free delivery on orders over ৳2,500.', '৳২,৫০০-এর বেশি অর্ডারে ফ্রি ডেলিভারি।'),
        t('7-day return window if the item is unused and sealed.', 'পণ্য অব্যবহৃত ও সিলড থাকলে ৭ দিনের রিটার্ন সুবিধা।'),
      ],
    },
    {
      title: t('About the seller', 'বিক্রেতা সম্পর্কে'),
      body: seller
        ? [loc(seller.description, lang), t('Verified since {year} · {city}', '{year} সাল থেকে যাচাইকৃত · {city}', { year: number(seller.since), city: loc(seller.city, lang) })]
        : [],
    },
  ]

  function addToCart() {
    store.add(product!, option, quantity)
  }

  function buyNow() {
    store.add(product!, option, quantity, { open: false })
    navigate('/checkout')
  }

  async function share() {
    const url = window.location.href
    const data = { title: loc(product!.name, lang), url }
    if (navigator.share) {
      try {
        await navigator.share(data)
        return
      } catch {
        /* fall back to copying */
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setShared(true)
      window.setTimeout(() => setShared(false), 1800)
    } catch {
      setShared(false)
    }
  }

  function openResell() {
    setResellPrice(suggestedResalePrice(product!))
    setResellAdded(store.reselling(product!.slug))
    setResellOpen(true)
  }

  function confirmResell() {
    store.addResell(product!, resellPrice)
    setResellAdded(true)
  }

  return (
    <>
      <Container className="pt-5 sm:pt-7">
        <nav className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-faint">
          <Link to="/" className="transition-colors hover:text-fg">
            {t('Home', 'হোম')}
          </Link>
          <ChevronRight className="size-3" />
          <Link to="/shop" className="transition-colors hover:text-fg">
            {t('Shop', 'শপ')}
          </Link>
          {category && (
            <>
              <ChevronRight className="size-3" />
              <Link to={`/shop?category=${category.key}`} className="transition-colors hover:text-fg">
                {loc(category.name, lang)}
              </Link>
            </>
          )}
          <ChevronRight className="size-3" />
          <span className="max-w-[220px] truncate text-muted">{loc(product.name, lang)}</span>
        </nav>

        <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:gap-12">
          {/* Gallery */}
          <div>
            <div className="image-frame relative aspect-square rounded-[22px] border border-line/60">
              <AnimatePresence mode="wait" initial={false}>
                <motion.img
                  key={view}
                  src={product.image}
                  alt={loc(product.name, lang)}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="absolute inset-0 size-full object-cover"
                  style={{ objectPosition: views[view].position, transform: `scale(${views[view].scale})` }}
                />
              </AnimatePresence>

              {discount > 0 && <span className="absolute left-4 top-4 rounded-[8px] bg-accent px-2.5 py-1.5 text-[11.5px] font-semibold text-white">−{number(discount)}%</span>}
              <div className="absolute right-4 top-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => store.toggleWish(product.slug)}
                  aria-label={t('Wishlist', 'উইশলিস্ট')}
                  aria-pressed={store.wished(product.slug)}
                  className={cx('round grid size-10 place-items-center rounded-full border border-line bg-surface/90 backdrop-blur transition-colors', store.wished(product.slug) ? 'text-accent' : 'text-muted hover:text-accent')}
                >
                  <Heart className={cx('size-[18px]', store.wished(product.slug) && 'fill-accent')} strokeWidth={1.7} />
                </button>
                <button
                  type="button"
                  onClick={share}
                  aria-label={t('Share product', 'পণ্য শেয়ার করুন')}
                  className="round grid size-10 place-items-center rounded-full border border-line bg-surface/90 text-muted backdrop-blur transition-colors hover:text-fg"
                >
                  {shared ? <Check className="size-[18px] text-positive" /> : <Share2 className="size-[18px]" strokeWidth={1.7} />}
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
              {views.map((item, index) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setView(index)}
                  className={cx('image-frame relative aspect-square overflow-hidden rounded-[12px] border-2 transition-colors', view === index ? 'border-fg' : 'border-transparent hover:border-line-strong')}
                  aria-label={item.label}
                >
                  <img src={product.image} alt="" className="size-full object-cover" style={{ objectPosition: item.position, transform: `scale(${item.scale})` }} />
                </button>
              ))}
            </div>

            <div className="mt-4 hidden items-start gap-3 rounded-[14px] border border-line bg-surface p-4 sm:flex">
              <Truck className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.7} />
              <div className="text-[12px] leading-relaxed">
                <p className="font-medium">{t('Delivered by Bazario partners', 'Bazario পার্টনারের মাধ্যমে ডেলিভারি')}</p>
                <p className="mt-0.5 text-muted">{t('Inside Dhaka ৳60 in 24h · outside ৳120 in 48–72h · cash on delivery.', 'ঢাকায় ৳৬০, ২৪ ঘণ্টায় · বাইরে ৳১২০, ৪৮–৭২ ঘণ্টায় · ক্যাশ অন ডেলিভারি।')}</p>
              </div>
            </div>
          </div>

          {/* Buy box */}
          <div className="lg:py-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {seller && (
                <Link to={`/store/${seller.id}`} className="group flex items-center gap-2 text-[12px]">
                  <span className="round grid size-6 place-items-center rounded-full text-[9px] font-semibold text-white" style={{ backgroundColor: seller.accent }}>
                    {loc(seller.name, 'en').slice(0, 1)}
                  </span>
                  <span className="font-medium text-fg group-hover:underline">{loc(seller.name, lang)}</span>
                  {seller.verified && <BadgeCheck className="size-3.5 text-positive" />}
                  <span className="text-faint">· {t('Visit store', 'স্টোর দেখুন')}</span>
                </Link>
              )}
              <span className={cx('rounded-full px-2.5 py-1 text-[10.5px] font-medium', inStock ? 'bg-positive/10 text-positive' : 'bg-accent-soft text-accent-ink')}>
                {inStock ? (lowStock ? t('Only {n} left', 'মাত্র {n}টি বাকি', { n: number(product.stock) }) : t('In stock', 'স্টকে আছে')) : t('Out of stock', 'স্টকে নেই')}
              </span>
            </div>

            <h1 className="font-display mt-3 text-[30px] sm:text-[38px]">{loc(product.name, lang)}</h1>
            <p className="mt-1.5 text-[13.5px] text-muted">{loc(product.short, lang)}</p>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <Rating value={product.rating} count={product.reviews} />
              <span className="text-[11.5px] text-faint">{t('{n} sold', '{n} বিক্রি', { n: number(product.sold) })}</span>
              <span className="text-line-strong">·</span>
              <span className="text-[11.5px] text-muted">{t('Brand new, sealed', 'নতুন, সিলড প্যাকেজ')}</span>
            </div>

            <div className="mt-5 rounded-[16px] border border-line bg-surface px-4 py-3.5">
              <Price product={product} size="lg" />
              {product.compareAt && (
                <p className="mt-1 text-[11.5px] text-muted">
                  {t('You save {amount} ({percent}% off)', 'আপনি বাঁচাচ্ছেন {amount} ({percent}% ছাড়)', { amount: money(product.compareAt - product.price), percent: number(discount) })}
                </p>
              )}
              <p className="mt-1 text-[11px] text-faint">{t('Price includes VAT. Delivery added at checkout.', 'দামে ভ্যাট অন্তর্ভুক্ত। ডেলিভারি চার্জ আলাদা।')}</p>
            </div>

            {product.options && (
              <div className="mt-5">
                <p className="text-[12px] font-semibold">
                  {loc(product.options.name, lang)} <span className="ml-1 font-normal text-muted">{option}</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {product.options.values.map((value, index) => {
                    const label = loc(value, lang)
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setOptionIndex(index)}
                        aria-pressed={optionIndex === index}
                        className={cx('h-9 rounded-[9px] border px-3.5 text-[12.5px] transition-colors', optionIndex === index ? 'border-fg bg-fg text-bg' : 'border-line-strong bg-surface text-fg hover:border-fg')}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="mt-5 grid grid-cols-[104px_1fr] gap-2">
              <QtyStepper value={quantity} onChange={setQuantity} max={Math.max(1, product.stock)} />
              <Button size="md" className="h-11 w-full" onClick={addToCart} disabled={!inStock}>
                <ShoppingBag />
                {t('Add to cart', 'কার্টে যোগ করুন')}
              </Button>
            </div>
            <Button size="lg" variant="accent" className="mt-2 w-full" onClick={buyNow} disabled={!inStock}>
              {t('Buy now', 'এখনই কিনুন')}
              <ArrowRight />
            </Button>

            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={openResell}
                className="flex h-10 items-center justify-center gap-1.5 rounded-control border border-accent/30 bg-accent-soft/60 text-[12px] font-medium text-accent-ink transition-colors hover:bg-accent-soft"
              >
                <Wallet className="size-3.5" />
                {t('Resell this product', 'এই পণ্যটি রিসেল করুন')}
              </button>
              <button
                type="button"
                onClick={share}
                className="flex h-10 items-center justify-center gap-1.5 rounded-control border border-line-strong text-[12px] font-medium transition-colors hover:border-fg"
              >
                {shared ? <Check className="size-3.5 text-positive" /> : <Share2 className="size-3.5" />}
                {shared ? t('Link copied', 'লিংক কপি হয়েছে') : t('Share', 'শেয়ার')}
              </button>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-[12px] bg-surface-3/70 px-3.5 py-3">
              <Wallet className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.7} />
              <p className="text-[11.5px] leading-relaxed text-muted">
                {t('Resellers earn', 'রিসেলাররা আয় করেন')} <span className="font-semibold text-fg">{money(product.commission)}</span>{' '}
                {t('on every order. Suggested resale price', 'প্রতিটি অর্ডারে। প্রস্তাবিত রিসেল মূল্য')} <span className="font-semibold text-fg">{money(suggestedResalePrice(product))}</span>.
              </p>
            </div>

            {seller && (
              <div className="mt-4 flex items-center gap-3 rounded-[14px] border border-line bg-surface p-3.5">
                <span className="round grid size-10 shrink-0 place-items-center rounded-full text-[13px] font-semibold text-white" style={{ backgroundColor: seller.accent }}>
                  {loc(seller.name, 'en').slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 truncate text-[12.5px] font-medium">
                    {loc(seller.name, lang)}
                    {seller.verified && <BadgeCheck className="size-3.5 text-positive" />}
                  </p>
                  <p className="flex items-center gap-1.5 text-[10.5px] text-muted">
                    <MapPin className="size-2.5" /> {loc(seller.city, lang)}
                    <span>·</span>
                    {seller.rating.toFixed(1)}★
                  </p>
                </div>
                <Link to={`/store/${seller.id}`} className="shrink-0 rounded-full border border-line-strong px-3 py-1.5 text-[11px] font-medium transition-colors hover:border-fg">
                  {t('View store', 'স্টোর দেখুন')}
                </Link>
              </div>
            )}

            <ul className="mt-4 grid grid-cols-3 gap-2 text-center text-[10.5px] text-muted">
              {[
                { icon: Truck, label: t('24–72h delivery', '২৪–৭২ ঘণ্টায় ডেলিভারি') },
                { icon: RotateCcw, label: t('7-day returns', '৭ দিনে রিটার্ন') },
                { icon: Package, label: t('Cash on delivery', 'ক্যাশ অন ডেলিভারি') },
              ].map(({ icon: Icon, label }) => (
                <li key={label} className="flex flex-col items-center gap-1.5 rounded-[10px] border border-line bg-surface px-2 py-2.5">
                  <Icon className="size-4 text-accent" strokeWidth={1.6} />
                  {label}
                </li>
              ))}
            </ul>

            <ul className="mt-5 divide-y divide-line border-y border-line">
              {sections.map((section, index) => {
                const isOpen = openSection === index
                return (
                  <li key={section.title}>
                    <button type="button" aria-expanded={isOpen} onClick={() => setOpenSection(isOpen ? null : index)} className="flex h-12 w-full items-center justify-between text-left text-[13px] font-medium">
                      {section.title}
                      {isOpen ? <Minus className="size-3.5 text-muted" /> : <Plus className="size-3.5 text-muted" />}
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                          <ul className="flex flex-col gap-2 pb-4 text-[12.5px] leading-relaxed text-muted">
                            {section.body.map((line, lineIndex) => (
                              <li key={`${section.title}-${lineIndex}`} className={cx('flex gap-2', lineIndex === 0 && 'text-fg')}>
                                {lineIndex > 0 && <span className="mt-[7px] size-1 shrink-0 rounded-full bg-line-strong" />}
                                <span>{line}</span>
                              </li>
                            ))}
                          </ul>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                )
              })}
            </ul>

            <p className="mt-4 flex items-center gap-1.5 text-[11px] text-faint">
              <BadgeCheck className="size-3.5 text-positive" />
              {t('Product listed by {seller} · Bazario buyer protection', 'পণ্যটি {seller} লিস্ট করেছেন · Bazario ক্রেতা সুরক্ষা', { seller: seller ? loc(seller.name, lang) : '' })}
            </p>
          </div>
        </div>
      </Container>

      <Container className="pt-14 sm:pt-20">
        <SectionHead
          eyebrow={t('Keep exploring', 'আরও দেখুন')}
          title={t('You may also like', 'আপনার পছন্দ হতে পারে')}
          action={
            <ButtonLink to={category ? `/shop?category=${category.key}` : '/shop'} variant="secondary" size="sm">
              {t('More in this category', 'এই ক্যাটাগরিতে আরও')}
              <ArrowRight />
            </ButtonLink>
          }
        />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
          {related.map((item) => (
            <ProductCard key={item.slug} product={item} className="h-full" />
          ))}
        </div>
      </Container>

      <Container className="pt-10">
        <Link to="/shop" className="inline-flex h-9 items-center gap-1.5 text-[12.5px] text-muted transition-colors hover:text-fg">
          <ArrowLeft className="size-3.5" />
          {t('Back to the marketplace', 'মার্কেটপ্লেসে ফিরে যান')}
        </Link>
      </Container>

      {/* Resell dialog */}
      <AnimatePresence>
        {resellOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => event.target === event.currentTarget && setResellOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t('Resell this product', 'এই পণ্যটি রিসেল করুন')}
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[440px] rounded-t-[24px] bg-bg p-5 shadow-drawer sm:rounded-[22px] sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">{t('Reseller studio', 'রিসেলার স্টুডিও')}</p>
                  <h2 className="font-display mt-1 text-[26px] leading-tight">{t('Set your resale price', 'নিজের রিসেল মূল্য ঠিক করুন')}</h2>
                </div>
                <button type="button" aria-label={t('Close', 'বন্ধ করুন')} onClick={() => setResellOpen(false)} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-surface-2">
                  <X className="size-5" />
                </button>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-[12px] border border-line bg-surface p-2.5">
                <span className="image-frame size-12 shrink-0 rounded-[8px]">
                  <img src={product.image} alt="" className="size-full object-cover" />
                </span>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-[12px] font-medium leading-snug">{loc(product.name, lang)}</p>
                  <p className="mt-0.5 text-[10.5px] text-muted">{t('Base price', 'বেস মূল্য')} {money(product.price)}</p>
                </div>
              </div>

              <dl className="mt-4 space-y-2 text-[12.5px]">
                <div className="flex justify-between">
                  <dt className="text-muted">{t('Platform price', 'প্ল্যাটফর্ম মূল্য')}</dt>
                  <dd className="tabular-nums">{money(product.price)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">{t('Your commission', 'আপনার কমিশন')}</dt>
                  <dd className="font-medium text-positive tabular-nums">+ {money(product.commission)}</dd>
                </div>
              </dl>

              <label className="mt-4 block">
                <span className="mb-1.5 block text-[12px] font-medium">{t('Your selling price', 'আপনার বিক্রয়মূল্য')}</span>
                <div className="flex h-11 items-center rounded-control border border-line-strong bg-surface px-3 focus-within:border-fg">
                  <span className="mr-1.5 text-[13px] text-muted">৳</span>
                  <input
                    type="number"
                    min={product.price + 1}
                    step={10}
                    value={resellPrice}
                    onChange={(event) => setResellPrice(Number(event.target.value))}
                    className="h-full w-full bg-transparent text-[14px] font-medium tabular-nums outline-none"
                  />
                </div>
              </label>

              <div className="mt-2.5 flex items-center justify-between rounded-[10px] bg-positive/8 px-3 py-2 text-[12px]">
                <span className="text-muted">{t('Your profit per order', 'প্রতি অর্ডারে আপনার লাভ')}</span>
                <span className="font-semibold text-positive tabular-nums">{money(Math.max(0, resellPrice - product.price))}</span>
              </div>

              {resellAdded ? (
                <div className="mt-4">
                  <p className="flex items-center gap-1.5 text-[12px] font-medium text-positive">
                    <Check className="size-4" /> {t('Added to your resell list', 'আপনার রিসেল লিস্টে যোগ হয়েছে')}
                  </p>
                  <ButtonLink to="/reseller" className="mt-3 w-full" size="md">
                    {t('Open reseller studio', 'রিসেলার স্টুডিও খুলুন')}
                    <ArrowRight />
                  </ButtonLink>
                </div>
              ) : (
                <Button className="mt-4 w-full" size="md" onClick={confirmResell}>
                  <Wallet />
                  {t('Add to resell list', 'রিসেল লিস্টে যোগ করুন')}
                </Button>
              )}
              <p className="mt-2.5 text-center text-[10.5px] leading-relaxed text-faint">
                {t('No inventory needed. We pack and deliver — you keep the margin.', 'ইনভেন্টরি লাগবে না। প্যাকিং ও ডেলিভারি আমাদের — লাভ আপনার।')}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

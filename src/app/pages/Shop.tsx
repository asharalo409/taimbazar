import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'

import { categories, categoryByKey, loc, products, sellerById, sellers, type Product } from '../../data/marketplace'
import { ProductCard } from '../components/ProductCard'
import { Button, CategoryIcon, Container } from '../components/ui'
import { cx } from '../lib/cx'
import { useI18n } from '../lib/i18n'

const priceRanges = [
  { key: '', en: 'Any price', bn: 'যেকোনো দাম' },
  { key: '0-500', en: 'Under ৳500', bn: '৳৫০০-এর নিচে' },
  { key: '500-2000', en: '৳500 – ৳2,000', bn: '৳৫০০ – ৳২,০০০' },
  { key: '2000-10000', en: '৳2,000 – ৳10,000', bn: '৳২,০০০ – ৳১০,০০০' },
  { key: '10000-50000', en: '৳10,000 – ৳50,000', bn: '৳১০,০০০ – ৳৫০,০০০' },
  { key: '50000-', en: 'Over ৳50,000', bn: '৳৫০,০০০-এর বেশি' },
]

export function Shop() {
  const [params, setParams] = useSearchParams()
  const { lang, t, number } = useI18n()
  const [mobileOpen, setMobileOpen] = useState(false)

  const category = params.get('category') ?? ''
  const price = params.get('price') ?? ''
  const seller = params.get('seller') ?? ''
  const rating = params.get('rating') ?? ''
  const sort = params.get('sort') ?? 'featured'
  const offers = params.get('offers') === '1'
  const inStock = params.get('stock') === '1'
  const q = params.get('q') ?? ''

  function update(next: Record<string, string>) {
    const merged = new URLSearchParams(params)
    for (const [key, value] of Object.entries(next)) {
      if (value) merged.set(key, value)
      else merged.delete(key)
    }
    setParams(merged, { replace: true })
  }

  function clearAll() {
    setParams(new URLSearchParams(), { replace: true })
  }

  const list = useMemo(() => {
    let items: Product[] = [...products]
    if (category) items = items.filter((product) => product.category === category)
    if (seller) items = items.filter((product) => product.seller === seller)
    if (offers) items = items.filter((product) => product.compareAt)
    if (inStock) items = items.filter((product) => product.stock > 0)
    if (rating) items = items.filter((product) => product.rating >= Number(rating))
    if (price) {
      const [min, max] = price.split('-').map((value) => (value === '' ? undefined : Number(value)))
      items = items.filter((product) => (min === undefined || product.price >= min) && (max === undefined || product.price < max))
    }
    if (q.trim()) {
      const needle = q.trim().toLowerCase()
      items = items.filter((product) => {
        const sellerName = sellerById(product.seller)?.name
        const haystack = [product.name.bn, product.name.en, product.short.bn, product.short.en, product.category, sellerName?.bn, sellerName?.en]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return haystack.includes(needle)
      })
    }
    switch (sort) {
      case 'price-asc':
        return items.sort((a, b) => a.price - b.price)
      case 'price-desc':
        return items.sort((a, b) => b.price - a.price)
      case 'new':
        return items.sort((a, b) => Number(b.newArrival ?? false) - Number(a.newArrival ?? false))
      case 'popular':
        return items.sort((a, b) => b.sold - a.sold)
      case 'rating':
        return items.sort((a, b) => b.rating - a.rating)
      case 'discount':
        return items.sort((a, b) => (b.compareAt ? 1 - b.price / b.compareAt : 0) - (a.compareAt ? 1 - a.price / a.compareAt : 0))
      default:
        return items.sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false) || b.rating - a.rating)
    }
  }, [category, seller, offers, inStock, rating, price, q, sort])

  const categoryMeta = categoryByKey(category)
  const heading = q
    ? t('Results for “{q}”', '“{q}” এর ফলাফল', { q })
    : offers
      ? t('Special offers', 'বিশেষ অফার')
      : categoryMeta
        ? loc(categoryMeta.name, lang)
        : t('All products', 'সব পণ্য')

  const activeFilters = [
    categoryMeta ? { label: loc(categoryMeta.name, lang), clear: () => update({ category: '' }) } : null,
    price ? { label: priceRanges.find((range) => range.key === price)?.en ?? price, clear: () => update({ price: '' }) } : null,
    seller ? { label: loc(sellerById(seller)?.name ?? { bn: seller, en: seller }, lang), clear: () => update({ seller: '' }) } : null,
    rating ? { label: `${rating}★ & up`, clear: () => update({ rating: '' }) } : null,
    inStock ? { label: t('In stock', 'স্টকে আছে'), clear: () => update({ stock: '' }) } : null,
    offers ? { label: t('On offer', 'অফারে'), clear: () => update({ offers: '' }) } : null,
  ].filter((item): item is { label: string; clear: () => void } => Boolean(item))

  const filters = (
    <div className="flex flex-col gap-6">
      <FilterGroup title={t('Category', 'ক্যাটাগরি')}>
        <FilterOption active={!category} onClick={() => update({ category: '' })}>
          {t('All categories', 'সব ক্যাটাগরি')}
          <Count value={products.length} />
        </FilterOption>
        {categories.map((item) => (
          <FilterOption key={item.key} active={category === item.key} onClick={() => update({ category: item.key })}>
            <CategoryIcon name={item.icon} className="size-4 text-muted" />
            {loc(item.name, lang)}
            <Count value={products.filter((product) => product.category === item.key).length} />
          </FilterOption>
        ))}
      </FilterGroup>

      <FilterGroup title={t('Price', 'দাম')}>
        {priceRanges.map((range) => (
          <FilterOption key={range.key} active={price === range.key} onClick={() => update({ price: range.key })}>
            {t(range.en, range.bn)}
          </FilterOption>
        ))}
      </FilterGroup>

      <FilterGroup title={t('Seller', 'বিক্রেতা')}>
        <FilterOption active={!seller} onClick={() => update({ seller: '' })}>
          {t('All sellers', 'সব বিক্রেতা')}
          <Count value={sellers.length} />
        </FilterOption>
        {sellers.map((item) => (
          <FilterOption key={item.id} active={seller === item.id} onClick={() => update({ seller: item.id })}>
            <span className="round size-2 rounded-full" style={{ backgroundColor: item.accent }} />
            <span className="truncate">{loc(item.name, lang)}</span>
            <Count value={products.filter((product) => product.seller === item.id).length} />
          </FilterOption>
        ))}
      </FilterGroup>

      <FilterGroup title={t('Customer rating', 'ক্রেতার রেটিং')}>
        {[
          { key: '4.5', label: t('4.5 and above', '৪.৫ ও তার বেশি') },
          { key: '4', label: t('4.0 and above', '৪.০ ও তার বেশি') },
        ].map((option) => (
          <FilterOption key={option.key} active={rating === option.key} onClick={() => update({ rating: option.key })}>
            <span className="text-gold">★★★★</span>
            {option.label}
          </FilterOption>
        ))}
      </FilterGroup>

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">{t('Availability', 'স্টক')}</p>
        <label className="mt-3 flex cursor-pointer items-center justify-between gap-2 text-[13px]">
          <span>{t('In stock only', 'শুধু স্টকে থাকা')}</span>
          <button
            type="button"
            role="switch"
            aria-checked={inStock}
            onClick={() => update({ stock: inStock ? '' : '1' })}
            className={cx('relative h-5 w-9 rounded-full transition-colors', inStock ? 'bg-fg' : 'bg-line-strong')}
          >
            <span className={cx('absolute top-0.5 size-4 rounded-full bg-surface transition-transform', inStock ? 'translate-x-[18px]' : 'translate-x-0.5')} />
          </button>
        </label>
      </div>
    </div>
  )

  return (
    <Container className="pt-5 sm:pt-7">
      <nav className="flex items-center gap-1.5 text-[11.5px] text-faint">
        <Link to="/" className="transition-colors hover:text-fg">
          {t('Home', 'হোম')}
        </Link>
        <span>/</span>
        <span className="text-muted">{t('Shop', 'শপ')}</span>
        {categoryMeta && (
          <>
            <span>/</span>
            <span className="text-fg">{loc(categoryMeta.name, lang)}</span>
          </>
        )}
      </nav>

      {offers && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-accent/20 bg-accent-soft/70 px-5 py-4">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-accent">{t('Limited-time offers', 'সীমিত সময়ের অফার')}</p>
            <h1 className="font-display mt-1 text-[26px] leading-tight">{t('Specially discounted, while stock lasts', 'বিশেষ ছাড়ে, স্টক থাকতে থাকতে')}</h1>
          </div>
          <span className="rounded-full bg-surface px-3 py-1.5 text-[11.5px] font-medium text-accent-ink">{t('{n} products on offer', '{n}টি পণ্যে ছাড়', { n: number(list.length) })}</span>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] text-muted">{offers ? t('Deals', 'ডিল') : t('Marketplace', 'মার্কেটপ্লেস')}</p>
          <h1 className="font-display mt-1 text-[32px] sm:text-[40px]">
            {heading}
            <span className="ml-2 align-middle text-[15px] font-normal text-faint">({number(list.length)})</span>
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setMobileOpen(true)}>
            <SlidersHorizontal />
            {t('Filters', 'ফিল্টার')}
            {activeFilters.length > 0 && ` (${number(activeFilters.length)})`}
          </Button>
          <label className="relative">
            <span className="sr-only">{t('Sort', 'সাজান')}</span>
            <select
              value={sort}
              onChange={(event) => update({ sort: event.target.value })}
              className="h-9 appearance-none rounded-[10px] border border-line-strong bg-surface pl-3.5 pr-8 text-[12.5px] focus:border-fg focus:outline-none"
            >
              <option value="featured">{t('Recommended', 'প্রস্তাবিত')}</option>
              <option value="popular">{t('Best selling', 'সবচেয়ে বিক্রিত')}</option>
              <option value="new">{t('Newest first', 'নতুন আগে')}</option>
              <option value="price-asc">{t('Price: low to high', 'দাম: কম থেকে বেশি')}</option>
              <option value="price-desc">{t('Price: high to low', 'দাম: বেশি থেকে কম')}</option>
              <option value="discount">{t('Biggest discount', 'সবচেয়ে বেশি ছাড়')}</option>
              <option value="rating">{t('Top rated', 'সেরা রেটিং')}</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
          </label>
        </div>
      </div>

      {activeFilters.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {activeFilters.map((filter) => (
            <button key={filter.label} type="button" onClick={filter.clear} className="flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-fg hover:text-fg">
              {filter.label}
              <X className="size-3" />
            </button>
          ))}
          <button type="button" onClick={clearAll} className="ml-1 text-[11px] text-accent underline-offset-4 hover:underline">
            {t('Clear all', 'সব মুছুন')}
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[230px_1fr] lg:gap-10">
        <aside className="hidden lg:block">
          <div className="sticky top-[132px] max-h-[calc(100vh-160px)] overflow-y-auto pr-2">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-[13px] font-semibold">{t('Filters', 'ফিল্টার')}</p>
              {activeFilters.length > 0 && (
                <button type="button" onClick={clearAll} className="text-[11px] text-accent hover:underline">
                  {t('Reset', 'রিসেট')}
                </button>
              )}
            </div>
            {filters}
          </div>
        </aside>

        <div>
          {list.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-line-strong bg-surface/50 py-20 text-center">
              <p className="font-display text-[28px]">{t('Nothing matched those filters', 'এই ফিল্টারে কিছু পাওয়া যায়নি')}</p>
              <p className="mx-auto mt-2 max-w-sm text-[13px] text-muted">{t('Try a broader search or clear the filters to see the whole marketplace.', 'আরও সাধারণ সার্চ করুন বা ফিল্টার মুছে পুরো মার্কেটপ্লেস দেখুন।')}</p>
              <Button variant="secondary" className="mt-5" onClick={clearAll}>
                {t('Clear filters', 'ফিল্টার মুছুন')}
              </Button>
            </div>
          ) : (
            <motion.div layout className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-4 xl:grid-cols-4">
              <AnimatePresence mode="popLayout">
                {list.map((product) => (
                  <motion.div key={product.slug} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                    <ProductCard product={product} className="h-full" />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div className="fixed inset-0 z-50 bg-ink/40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)}>
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-[24px] bg-bg p-5 shadow-drawer"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-5 flex items-center justify-between">
                <p className="font-display text-[26px]">{t('Filters', 'ফিল্টার')}</p>
                <button type="button" aria-label={t('Close', 'বন্ধ করুন')} onClick={() => setMobileOpen(false)} className="grid size-9 place-items-center rounded-full hover:bg-surface-2">
                  <X className="size-5" />
                </button>
              </div>
              {filters}
              <div className="sticky bottom-0 mt-6 flex gap-2 bg-bg pt-3">
                <Button variant="secondary" className="flex-1" onClick={clearAll}>
                  {t('Reset', 'রিসেট')}
                </Button>
                <Button className="flex-1" onClick={() => setMobileOpen(false)}>
                  {t('Show {n} products', '{n}টি পণ্য দেখান', { n: number(list.length) })}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Container>
  )
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">{title}</p>
      <ul className="mt-2.5 flex flex-col gap-0.5">{children}</ul>
    </div>
  )
}

function FilterOption({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={cx('flex min-h-8 w-full items-center gap-2 rounded-[8px] px-2 py-1 text-left text-[12.5px] transition-colors', active ? 'bg-surface-2 font-medium text-fg' : 'text-muted hover:bg-surface-2/60 hover:text-fg')}
      >
        {children}
      </button>
    </li>
  )
}

function Count({ value }: { value: number }) {
  const { number } = useI18n()
  return <span className="ml-auto shrink-0 text-[10.5px] tabular-nums text-faint">{number(value)}</span>
}

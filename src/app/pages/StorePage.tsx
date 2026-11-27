import { BadgeCheck, MapPin, Star } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router'

import { loc, productsBySeller, sellerById, sellerProductCount, sellers } from '../../data/marketplace'
import { ProductCard } from '../components/ProductCard'
import { SellerCard } from '../components/SellerCard'
import { ButtonLink, Container, SectionHead } from '../components/ui'
import { useI18n } from '../lib/i18n'

export function StorePage() {
  const { sellerId } = useParams()
  const seller = sellerId ? sellerById(sellerId) : undefined
  const { lang, t, number } = useI18n()

  if (!seller) return <Navigate to="/sellers" replace />
  const items = productsBySeller(seller.id)
  const related = sellers.filter((item) => item.id !== seller.id).slice(0, 3)

  return (
    <Container className="pt-6 sm:pt-8">
      <p className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-faint">
        <Link to="/" className="hover:text-fg">
          {t('Home', 'হোম')}
        </Link>
        <span>/</span>
        <Link to="/sellers" className="hover:text-fg">
          {t('Stores', 'স্টোর')}
        </Link>
        <span>/</span>
        <span className="text-muted">{loc(seller.name, lang)}</span>
      </p>

      <div className="relative mt-4 overflow-hidden rounded-[22px] border border-line bg-surface">
        <div className="h-20 sm:h-28" style={{ background: `linear-gradient(120deg, ${seller.accent}22, #f3ece2 60%, #efe7db)` }} aria-hidden />
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-8 flex flex-wrap items-end justify-between gap-4 sm:-mt-10">
            <div className="flex items-end gap-4">
              <span className="round grid size-20 shrink-0 place-items-center rounded-full border-4 border-surface text-[24px] font-semibold text-white shadow-soft sm:size-24" style={{ backgroundColor: seller.accent }}>
                {loc(seller.name, 'en').slice(0, 1)}
              </span>
              <div className="pb-1">
                <h1 className="font-display flex items-center gap-2 text-[26px] leading-tight sm:text-[34px]">
                  {loc(seller.name, lang)}
                  {seller.verified && <BadgeCheck className="size-5 shrink-0 text-positive" />}
                </h1>
                <p className="mt-0.5 text-[12px] text-muted">{loc(seller.tagline, lang)}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3" /> {loc(seller.city, lang)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Star className="size-3 fill-gold text-gold" /> {seller.rating.toFixed(1)} ({number(seller.reviews)})
                  </span>
                  <span>{t('Since {year}', '{year} থেকে', { year: number(seller.since) })}</span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {seller.official && <span className="rounded-full bg-fg px-3 py-1.5 text-[10.5px] font-medium text-bg">{t('Platform store', 'প্ল্যাটফর্ম স্টোর')}</span>}
              <span className="rounded-full border border-line px-3 py-1.5 text-[10.5px] text-muted">{t('{n} products', '{n}টি পণ্য', { n: number(sellerProductCount(seller.id)) })}</span>
              <ButtonLink to="/reseller" variant="secondary" size="sm">
                {t('Resell from this store', 'এই স্টোর থেকে রিসেল করুন')}
              </ButtonLink>
            </div>
          </div>

          <p className="mt-4 max-w-2xl text-[12.5px] leading-relaxed text-muted">{loc(seller.description, lang)}</p>

          <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border border-line bg-line sm:grid-cols-4">
            {[
              { label: t('Products', 'পণ্য'), value: number(sellerProductCount(seller.id)) },
              { label: t('Rating', 'রেটিং'), value: seller.rating.toFixed(1) },
              { label: t('Reviews', 'রিভিউ'), value: number(seller.reviews) },
              { label: t('Delivery', 'ডেলিভারি'), value: t('24–72h', '২৪–৭২ ঘণ্টা') },
            ].map((stat) => (
              <div key={stat.label} className="bg-surface px-4 py-3">
                <p className="text-[10px] uppercase tracking-[0.12em] text-faint">{stat.label}</p>
                <p className="mt-1 text-[15px] font-semibold tabular-nums">{stat.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-10">
        <SectionHead eyebrow={t('The catalogue', 'ক্যাটালগ')} title={t('Everything from {store}', '{store}-এর সব পণ্য', { store: loc(seller.name, lang) })} />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
          {items.map((product) => (
            <ProductCard key={product.slug} product={product} className="h-full" />
          ))}
        </div>
      </div>

      <div className="mt-12">
        <SectionHead eyebrow={t('Explore more', 'আরও ঘুরে দেখুন')} title={t('Other stores on Bazario', 'Bazario-র অন্যান্য স্টোর')} action={<ButtonLink to="/sellers" variant="secondary" size="sm">{t('All stores', 'সব স্টোর')}</ButtonLink>} />
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((item) => (
            <SellerCard key={item.id} seller={item} />
          ))}
        </div>
      </div>
    </Container>
  )
}

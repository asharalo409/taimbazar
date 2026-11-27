import { ArrowRight, BadgeCheck, Search, Store } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'

import { loc, products, sellers } from '../../data/marketplace'
import { SellerCard } from '../components/SellerCard'
import { ButtonLink, Container, SectionHead } from '../components/ui'
import { useI18n } from '../lib/i18n'

export function Sellers() {
  const { lang, t, number } = useI18n()
  const [query, setQuery] = useState('')

  const list = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return sellers
    return sellers.filter((seller) =>
      [seller.name.bn, seller.name.en, seller.city.bn, seller.city.en, seller.tagline.bn, seller.tagline.en].join(' ').toLowerCase().includes(needle),
    )
  }, [query])

  return (
    <Container className="pt-6 sm:pt-8">
      <p className="flex items-center gap-1.5 text-[11.5px] text-faint">
        <Link to="/" className="hover:text-fg">
          {t('Home', 'হোম')}
        </Link>
        <span>/</span>
        <span className="text-muted">{t('Stores', 'স্টোর')}</span>
      </p>

      <div className="mt-4 grid items-center gap-6 rounded-[22px] border border-line bg-surface p-6 sm:p-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-accent">
            <Store className="size-3.5" />
            {t('Verified independent stores', 'যাচাইকৃত স্বাধীন স্টোর')}
          </p>
          <h1 className="font-display mt-3 text-[32px] leading-[1.2] sm:text-[42px]">{t('Stores worth coming back to', 'যে স্টোরে বারবার ফিরতে মন চায়')}</h1>
          <p className="mt-2.5 max-w-xl text-[13px] leading-relaxed text-muted">
            {t(
              'Every seller on Bazario completes identity and product checks before opening. Ratings come from delivered orders only.',
              'Bazario-তে প্রতিটি বিক্রেতা স্টোর খোলার আগে পরিচয় ও পণ্য যাচাই সম্পন্ন করেন। রেটিং আসে শুধু ডেলিভারি হওয়া অর্ডার থেকে।',
            )}
          </p>
          <div className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
            {[
              { value: number(sellers.length), label: t('featured stores', 'ফিচার্ড স্টোর') },
              { value: number(products.length), label: t('live products', 'লাইভ পণ্য') },
              { value: t('64', '৬৪'), label: t('districts served', 'জেলায় ডেলিভারি') },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="font-display text-[24px] leading-none">{stat.value}</p>
                <p className="mt-1 text-[10.5px] uppercase tracking-[0.1em] text-faint">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-[16px] bg-surface-3/70 p-5">
          <p className="text-[12px] font-medium">{t('Looking for a particular store?', 'নির্দিষ্ট কোনো স্টোর খুঁজছেন?')}</p>
          <label className="mt-3 flex h-11 items-center gap-2 rounded-control border border-line-strong bg-surface px-3 focus-within:border-fg">
            <Search className="size-4 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('Store or city', 'স্টোর বা শহর')}
              className="h-full min-w-0 flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-faint"
            />
          </label>
          <p className="mt-3 flex items-center gap-1.5 text-[10.5px] text-muted">
            <BadgeCheck className="size-3.5 text-positive" />
            {t('Identity verified · Payouts protected', 'পরিচয় যাচাইকৃত · পেআউট সুরক্ষিত')}
          </p>
        </div>
      </div>

      <div className="mt-10">
        <SectionHead
          eyebrow={t('The directory', 'স্টোর ডিরেক্টরি')}
          title={query ? t('{n} stores found', '{n}টি স্টোর পাওয়া গেছে', { n: number(list.length) }) : t('All stores on Bazario', 'Bazario-র সব স্টোর')}
          action={
            <ButtonLink to="/sell" variant="secondary" size="sm">
              {t('Open your store', 'নিজের স্টোর খুলুন')}
              <ArrowRight />
            </ButtonLink>
          }
        />
        {list.length === 0 ? (
          <div className="mt-6 rounded-[18px] border border-dashed border-line-strong bg-surface/50 py-16 text-center">
            <p className="font-display text-[26px]">{t('No store by that name', 'এই নামে কোনো স্টোর নেই')}</p>
            <p className="mt-2 text-[12.5px] text-muted">{t('Try a different name or city.', 'অন্য নাম বা শহর দিয়ে চেষ্টা করুন।')}</p>
          </div>
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((seller) => (
              <SellerCard key={seller.id} seller={seller} className="h-full" />
            ))}
          </div>
        )}
      </div>

      <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-[20px] border border-line bg-surface-2/50 p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-accent-soft text-accent">
            <Store className="size-4.5" strokeWidth={1.7} />
          </span>
          <div>
            <p className="text-[14px] font-medium">{t('Your store could be next', 'পরের স্টোরটি আপনার হতে পারে')}</p>
            <p className="mt-0.5 text-[11.5px] text-muted">
              {t('Free onboarding during launch · {city}', 'লঞ্চে ফ্রি অনবোর্ডিং · {city}', { city: loc({ bn: 'সারা বাংলাদেশ', en: 'across Bangladesh' }, lang) })}
            </p>
          </div>
        </div>
        <ButtonLink to="/sell" size="md">
          {t('Become a seller', 'বিক্রেতা হোন')}
          <ArrowRight />
        </ButtonLink>
      </div>
    </Container>
  )
}

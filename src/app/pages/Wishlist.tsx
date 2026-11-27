import { Heart } from 'lucide-react'
import { Link } from 'react-router'

import { bySlug } from '../../data/marketplace'
import { ProductCard } from '../components/ProductCard'
import { ButtonLink, Container, SectionHead } from '../components/ui'
import { useI18n } from '../lib/i18n'
import { useStore } from '../lib/store'

export function Wishlist() {
  const store = useStore()
  const { t, number } = useI18n()
  const items = store.wishlist.flatMap((slug) => {
    const product = bySlug(slug)
    return product ? [product] : []
  })

  return (
    <Container className="pt-6 sm:pt-8">
      <SectionHead
        eyebrow={t('Saved for later', 'পরে দেখার জন্য')}
        title={t('Your wishlist', 'আপনার উইশলিস্ট')}
        subtitle={t('{n} saved products across the marketplace.', 'মার্কেটপ্লেসজুড়ে {n}টি পণ্য সংরক্ষিত।', { n: number(items.length) })}
        action={
          <ButtonLink to="/shop" variant="secondary" size="sm">
            {t('Keep browsing', 'আরও দেখুন')}
          </ButtonLink>
        }
      />

      {items.length === 0 ? (
        <div className="mt-8 rounded-[20px] border border-dashed border-line-strong bg-surface/50 py-20 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-surface-2">
            <Heart className="size-6 text-faint" strokeWidth={1.4} />
          </span>
          <p className="font-display mt-5 text-[28px]">{t('Nothing saved yet', 'এখনো কিছু সংরক্ষিত নেই')}</p>
          <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-muted">
            {t('Tap the heart on any product to keep it here while you compare.', 'তুলনা করার সময় যেকোনো পণ্যের হার্ট আইকনে চাপ দিয়ে এখানে রাখুন।')}
          </p>
          <ButtonLink to="/shop" className="mt-6">
            {t('Find something you love', 'পছন্দের কিছু খুঁজুন')}
          </ButtonLink>
          <p className="mt-6 text-[11px] text-faint">
            <Link to="/reseller" className="underline underline-offset-4 hover:text-fg">
              {t('Or explore products to resell', 'অথবা রিসেল করার পণ্য দেখুন')}
            </Link>
          </p>
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
          {items.map((product) => (
            <ProductCard key={product.slug} product={product} className="h-full" />
          ))}
        </div>
      )}
    </Container>
  )
}

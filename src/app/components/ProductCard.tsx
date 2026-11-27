import { Heart, Plus, BadgeCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'

import { loc, sellerById, type Product } from '../../data/marketplace'
import { cx } from '../lib/cx'
import { useI18n } from '../lib/i18n'
import { useStore } from '../lib/store'
import { Price } from './ui'

const badgeCopy = {
  new: { en: 'New', bn: 'নতুন', className: 'bg-fg text-bg' },
  bestseller: { en: 'Bestseller', bn: 'বেস্টসেলার', className: 'bg-surface/95 text-fg' },
  limited: { en: 'Limited', bn: 'সীমিত', className: 'bg-gold text-white' },
} as const

export function ProductCard({ product, priority, className }: { product: Product; priority?: boolean; className?: string }) {
  const { lang, t, money, number } = useI18n()
  const store = useStore()
  const [added, setAdded] = useState(false)
  const seller = sellerById(product.seller)
  const discount = product.compareAt ? Math.round((1 - product.price / product.compareAt) * 100) : 0

  function quickAdd() {
    store.add(product, product.options?.values[0] ? loc(product.options.values[0], lang) : undefined)
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1200)
  }

  return (
    <article
      className={cx(
        'group relative flex flex-col overflow-hidden rounded-[18px] border border-line/80 bg-surface transition-[box-shadow,transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lift',
        className,
      )}
    >
      <Link to={`/product/${product.slug}`} className="block p-2 pb-0" aria-label={loc(product.name, lang)}>
        <div className="image-frame relative aspect-square rounded-[13px]">
          <img
            src={product.image}
            alt={loc(product.name, lang)}
            loading={priority ? 'eager' : 'lazy'}
            className="size-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045]"
          />
          <span className="absolute left-2 top-2 flex flex-col items-start gap-1.5">
            {discount > 0 && <span className="rounded-[7px] bg-accent px-2 py-1 text-[11px] font-semibold text-white">−{number(discount)}%</span>}
            {!discount && product.badge && (
              <span className={cx('rounded-[7px] px-2 py-1 text-[11px] font-semibold backdrop-blur', badgeCopy[product.badge].className)}>
                {t(badgeCopy[product.badge].en, badgeCopy[product.badge].bn)}
              </span>
            )}
          </span>
          {product.stock === 0 && (
            <span className="absolute inset-x-2 bottom-2 rounded-[8px] bg-ink/80 px-2 py-1.5 text-center text-[11.5px] font-medium text-bg backdrop-blur">
              {t('Out of stock', 'স্টকে নেই')}
            </span>
          )}
        </div>
      </Link>

      <button
        type="button"
        onClick={() => store.toggleWish(product.slug)}
        aria-label={store.wished(product.slug) ? t('Remove from wishlist', 'উইশলিস্ট থেকে সরান') : t('Add to wishlist', 'উইশলিস্টে যোগ করুন')}
        aria-pressed={store.wished(product.slug)}
        className={cx(
          'round absolute right-3.5 top-3.5 grid size-8 place-items-center rounded-full border border-line/70 bg-surface/90 backdrop-blur transition-colors',
          store.wished(product.slug) ? 'text-accent' : 'text-muted hover:text-accent',
        )}
      >
        <Heart className={cx('size-4', store.wished(product.slug) && 'fill-accent')} strokeWidth={1.7} />
      </button>

      <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
        {seller && (
          <p className="flex min-w-0 items-center gap-1 text-[11px] text-muted">
            <span className="truncate">{loc(seller.name, lang)}</span>
            {seller.verified && <BadgeCheck className="size-3 shrink-0 text-positive" strokeWidth={2} />}
          </p>
        )}
        <Link to={`/product/${product.slug}`} className="mt-1 block">
          <h3 className="line-clamp-2 min-h-[2.55em] text-[13.5px] font-medium leading-[1.35] text-fg">{loc(product.name, lang)}</h3>
        </Link>

        <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-muted">
          <span className="flex items-center gap-0.5 font-medium text-fg">
            <svg viewBox="0 0 24 24" className="size-3 fill-gold text-gold" aria-hidden>
              <path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.4 6.2 20.4l1.1-6.4L2.6 9.4l6.5-.9L12 2.6Z" />
            </svg>
            {product.rating.toFixed(1)}
          </span>
          <span className="text-line-strong">·</span>
          <span>{t('{n} sold', '{n} বিক্রি', { n: number(product.sold) })}</span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-2.5">
          <Price product={product} size="sm" />
          <button
            type="button"
            onClick={quickAdd}
            disabled={product.stock === 0}
            aria-label={t('Add to cart', 'কার্টে যোগ করুন')}
            className={cx(
              'round grid size-8 shrink-0 place-items-center rounded-full border transition-colors disabled:opacity-40',
              added ? 'border-accent bg-accent text-white' : 'border-line-strong text-fg hover:border-fg hover:bg-fg hover:text-bg',
            )}
          >
            <Plus className="size-4" />
          </button>
        </div>
        {product.commission > 0 && (
          <p className="mt-1.5 text-[10.5px] text-faint">
            {t('Resell & earn {amount}', 'রিসেলে আয় {amount}', { amount: money(product.commission) })}
          </p>
        )}
      </div>
    </article>
  )
}

export function ProductRail({ products, className }: { products: Product[]; className?: string }) {
  return (
    <div className={cx('scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-5', className)}>
      {products.map((product) => (
        <div key={product.slug} className="w-[168px] shrink-0 snap-start sm:w-auto">
          <ProductCard product={product} className="h-full" />
        </div>
      ))}
    </div>
  )
}

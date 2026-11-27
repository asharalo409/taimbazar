import { ArrowUpRight, BadgeCheck, MapPin } from 'lucide-react'
import { Link } from 'react-router'

import { loc, productsBySeller, sellerProductCount, type Seller } from '../../data/marketplace'
import { cx } from '../lib/cx'
import { useI18n } from '../lib/i18n'
import { Rating } from './ui'

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
}

export function SellerCard({ seller, className }: { seller: Seller; className?: string }) {
  const { lang, t, number } = useI18n()
  const items = productsBySeller(seller.id)

  return (
    <Link
      to={`/store/${seller.id}`}
      className={cx(
        'group flex flex-col rounded-[18px] border border-line/80 bg-surface p-5 transition-[box-shadow,transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lift',
        className,
      )}
    >
      <div className="flex items-start gap-3.5">
        <span
          className="round grid size-14 shrink-0 place-items-center rounded-full text-[17px] font-semibold text-white"
          style={{ backgroundColor: seller.accent }}
          aria-hidden
        >
          {initials(loc(seller.name, 'en'))}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 truncate text-[14.5px] font-semibold">
            <span className="truncate">{loc(seller.name, lang)}</span>
            {seller.verified && <BadgeCheck className="size-4 shrink-0 text-positive" strokeWidth={2} />}
          </p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-muted">
            <MapPin className="size-3 shrink-0" strokeWidth={1.7} />
            {loc(seller.city, lang)}
            <span className="text-line-strong">·</span>
            <span>
              {t('Since {year}', '{year} থেকে', { year: number(seller.since) })}
            </span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <Rating value={seller.rating} count={seller.reviews} />
            <span className="text-[11.5px] text-faint">
              {t('{n} products', '{n}টি পণ্য', { n: number(sellerProductCount(seller.id)) })}
            </span>
          </div>
        </div>
        <span className="round grid size-8 shrink-0 place-items-center rounded-full border border-line text-muted transition-colors group-hover:border-fg group-hover:bg-fg group-hover:text-bg">
          <ArrowUpRight className="size-4" strokeWidth={1.8} />
        </span>
      </div>

      {items.length > 0 && (
        <div className="mt-4 flex gap-1.5">
          {items.slice(0, 4).map((item) => (
            <span key={item.slug} className="image-frame aspect-square flex-1 rounded-[9px]">
              <img src={item.image} alt="" loading="lazy" className="size-full object-cover" />
            </span>
          ))}
        </div>
      )}
    </Link>
  )
}

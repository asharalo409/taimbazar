import { Loader2, Search, Star } from 'lucide-react'
import { motion } from 'motion/react'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { Link } from 'react-router'

import { loc, type CategoryIcon as CategoryIconName, type Product } from '../../data/marketplace'
import { cx } from '../lib/cx'
import { useI18n } from '../lib/i18n'

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'surface'
type Size = 'sm' | 'md' | 'lg'

const base =
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background-color,color,border-color,transform,box-shadow] duration-200 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0'

const variants: Record<Variant, string> = {
  primary: 'bg-fg text-bg hover:bg-[#33302a] shadow-[0_10px_24px_-16px_rgb(27_25_21/0.6)]',
  accent: 'bg-accent text-white hover:bg-accent-ink',
  secondary: 'border border-line-strong bg-transparent text-fg hover:border-fg hover:bg-surface',
  ghost: 'text-muted hover:bg-surface-2 hover:text-fg',
  surface: 'border border-line bg-surface text-fg hover:border-line-strong hover:shadow-soft',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 rounded-[10px] px-3.5 text-[13px]',
  md: 'h-11 rounded-control px-5 text-[14px]',
  lg: 'h-13 rounded-[14px] px-6 text-[15px]',
}

type Props = { variant?: Variant; size?: Size; className?: string; children: ReactNode; loading?: boolean }

export function Button({ variant = 'primary', size = 'md', className, children, loading, ...rest }: Props & ComponentPropsWithoutRef<'button'>) {
  return (
    <button type="button" className={cx(base, variants[variant], sizes[size], className)} disabled={loading || rest.disabled} {...rest}>
      {loading ? <Loader2 className="animate-spin" /> : children}
    </button>
  )
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className,
  children,
  to,
  ...rest
}: Props & { to: string } & Omit<ComponentPropsWithoutRef<typeof Link>, 'to'>) {
  return (
    <Link to={to} className={cx(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
    </Link>
  )
}

export const inputClass = 'field'

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-8', className)}>{children}</div>
}

export function Reveal({ children, delay = 0, className, y = 18 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -6% 0px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

export function SectionHead({
  eyebrow,
  title,
  subtitle,
  action,
  className,
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cx('flex flex-wrap items-end justify-between gap-x-6 gap-y-4', className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-2.5 flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.18em] text-accent">
            <span className="h-px w-6 bg-accent/60" aria-hidden />
            {eyebrow}
          </p>
        )}
        <h2 className="font-display text-[30px] sm:text-[38px]">{title}</h2>
        {subtitle && <p className="mt-2 max-w-xl text-[14px] text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-0.5', className)} aria-label={`${value} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} className={cx('size-3', i < Math.round(value) ? 'fill-gold text-gold' : 'text-line-strong')} strokeWidth={1.5} />
      ))}
    </span>
  )
}

export function Rating({ value, count, className }: { value: number; count?: number; className?: string }) {
  const { number } = useI18n()
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-[12px] text-muted', className)}>
      <Stars value={value} />
      <span className="font-medium text-fg">{value.toFixed(1)}</span>
      {count !== undefined && <span className="text-faint">({number(count)})</span>}
    </span>
  )
}

export function Price({ product, size = 'md' }: { product: Product; size?: 'sm' | 'md' | 'lg' }) {
  const { money } = useI18n()
  const sizes = { sm: 'text-[14px]', md: 'text-[16px]', lg: 'text-[30px]' }
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={cx('font-semibold tabular-nums text-fg', sizes[size])}>{money(product.price)}</span>
      {product.compareAt && (
        <span className={cx('tabular-nums text-faint line-through', size === 'lg' ? 'text-[16px]' : 'text-[12.5px]')}>{money(product.compareAt)}</span>
      )}
      {product.compareAt && size !== 'sm' && (
        <span className="rounded-[6px] bg-accent-soft px-1.5 py-0.5 text-[11px] font-semibold text-accent-ink">
          −{Math.round((1 - product.price / product.compareAt) * 100)}%
        </span>
      )}
    </span>
  )
}

export function QtyStepper({ value, onChange, min = 1, max = 99, className }: { value: number; onChange: (v: number) => void; min?: number; max?: number; className?: string }) {
  const { number } = useI18n()
  return (
    <div className={cx('grid h-11 grid-cols-[40px_1fr_40px] items-center rounded-control border border-line-strong text-[14px]', className)}>
      <button type="button" aria-label="Decrease quantity" onClick={() => onChange(Math.max(min, value - 1))} className="h-full rounded-l-control text-muted transition-colors hover:text-fg">
        −
      </button>
      <span className="text-center font-medium tabular-nums">{number(value)}</span>
      <button type="button" aria-label="Increase quantity" onClick={() => onChange(Math.min(max, value + 1))} className="h-full rounded-r-control text-muted transition-colors hover:text-fg">
        +
      </button>
    </div>
  )
}

export function SearchField({
  value,
  onChange,
  onSubmit,
  placeholder,
  className,
  autoFocus,
}: {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  placeholder?: string
  className?: string
  autoFocus?: boolean
}) {
  const { t } = useI18n()
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
      className={cx('flex h-11 items-center gap-1 rounded-full border border-line-strong bg-surface pl-1.5 pr-1.5 transition-colors focus-within:border-fg', className)}
    >
      <Search className="ml-2 size-4 shrink-0 text-muted" />
      <label className="sr-only" htmlFor="site-search">
        {t('Search products', 'পণ্য খুঁজুন')}
      </label>
      <input
        id="site-search"
        type="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder ?? t('Search products…', 'পণ্য খুঁজুন…')}
        className="h-full min-w-0 flex-1 bg-transparent px-1 text-[14px] outline-none placeholder:text-faint"
      />
      <button type="submit" className="h-8 shrink-0 rounded-full bg-fg px-4 text-[13px] font-medium text-bg transition-colors hover:bg-[#33302a]">
        {t('Search', 'খুঁজুন')}
      </button>
    </form>
  )
}

export function CategoryIcon({ name, className }: { name: CategoryIconName; className?: string }) {
  const paths: Record<CategoryIconName, ReactNode> = {
    phone: (
      <>
        <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
        <path d="M11 18.5h2" />
      </>
    ),
    laptop: (
      <>
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M2 19h20" />
      </>
    ),
    shirt: <path d="M8 3 4.5 5.5 3 10l3 1.5V21h12V11.5L21 10l-1.5-4.5L16 3a4 4 0 0 1-8 0Z" />,
    sparkles: (
      <>
        <path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3Z" />
        <path d="m18.5 15 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
      </>
    ),
    sofa: (
      <>
        <path d="M4 12V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4" />
        <path d="M2.5 12.5A1.5 1.5 0 0 1 4 11h16a1.5 1.5 0 0 1 1.5 1.5V18h-19v-5.5Z" />
        <path d="M4.5 18v2M19.5 18v2" />
      </>
    ),
    kitchen: (
      <>
        <path d="M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-7Z" />
        <path d="M3 10h18M9 6.5c0-1.5 1-2 1-3.5M14 6.5c0-1.5 1-2 1-3.5" />
      </>
    ),
    basket: (
      <>
        <path d="m3 9 2 10a2 2 0 0 0 2 1.7h10A2 2 0 0 0 19 19l2-10" />
        <path d="M3 9h18M8.5 9 11 3M15.5 9 13 3" />
      </>
    ),
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={cx('size-5', className)} aria-hidden>
      {paths[name]}
    </svg>
  )
}

export function Loc({ value }: { value: { bn: string; en: string } }) {
  const { lang } = useI18n()
  return <>{loc(value, lang)}</>
}

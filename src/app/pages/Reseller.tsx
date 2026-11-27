import { ArrowRight, BadgeCheck, Check, CircleDollarSign, Copy, Link2, Package, ShieldCheck, Sparkles, Tag, Trash2, TrendingUp, Users, Wallet } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'

import { bySlug, loc, products, sellerById, suggestedResalePrice } from '../../data/marketplace'
import { Button, ButtonLink, Container, Price, SectionHead } from '../components/ui'
import { cx } from '../lib/cx'
import { useI18n } from '../lib/i18n'
import { useStore } from '../lib/store'

export function Reseller() {
  const { lang, t, money } = useI18n()
  const store = useStore()

  const candidates = useMemo(() => [...products].sort((a, b) => b.commission - a.commission).slice(0, 8), [])
  const [selected, setSelected] = useState(candidates[0]?.slug ?? '')
  const [price, setPrice] = useState(() => (candidates[0] ? suggestedResalePrice(candidates[0]) : 0))
  const [copied, setCopied] = useState<string | null>(null)

  const product = bySlug(selected)
  const profit = product ? Math.max(0, price - product.price) : 0
  const studio = store.resell.flatMap((entry) => {
    const item = bySlug(entry.slug)
    return item ? [{ ...entry, product: item }] : []
  })
  const potential = studio.reduce((total, entry) => total + Math.max(0, entry.price - entry.product.price), 0)

  function choose(slug: string) {
    setSelected(slug)
    const item = bySlug(slug)
    if (item) setPrice(suggestedResalePrice(item))
  }

  async function copyLink(slug: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/product/${slug}?ref=reseller`)
      setCopied(slug)
      window.setTimeout(() => setCopied(null), 1800)
    } catch {
      setCopied(null)
    }
  }

  return (
    <>
      {/* Hero */}
      <section className="pt-4 sm:pt-6">
        <Container>
          <div className="relative overflow-hidden rounded-[24px] border border-line bg-surface">
            <div className="pointer-events-none absolute -left-24 -top-24 size-[340px] rounded-full bg-accent-soft/60 blur-3xl" aria-hidden />
            <div className="relative grid gap-8 p-6 sm:p-9 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12 lg:p-12">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent-soft/60 px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent-ink">
                  <Sparkles className="size-3" />
                  {t('Reseller programme', 'রিসেলার প্রোগ্রাম')}
                </p>
                <h1 className="font-display mt-4 text-[34px] leading-[1.2] sm:text-[46px]">
                  {t('Your own shop, without the stock.', 'নিজের দোকান, স্টক ছাড়াই।')}
                </h1>
                <p className="mt-4 max-w-lg text-[13.5px] leading-relaxed text-muted">
                  {t(
                    'Choose from thousands of verified products, set your own selling price and share your link. Bazario handles inventory, packing and delivery — you keep the margin on every completed order.',
                    'হাজারো যাচাই করা পণ্য থেকে বাছুন, নিজের বিক্রয়মূল্য ঠিক করুন আর লিংক শেয়ার করুন। স্টক, প্যাকিং ও ডেলিভারি Bazario সামলায় — প্রতিটি সম্পন্ন অর্ডারে লাভ আপনার।',
                  )}
                </p>

                <div className="mt-5 flex flex-wrap gap-x-7 gap-y-3">
                  {[
                    { value: money(50), suffix: '+', label: t('commission per order', 'প্রতি অর্ডারে কমিশন') },
                    { value: money(0), suffix: '', label: t('upfront investment', 'প্রাথমিক খরচ') },
                    { value: t('64', '৬৪'), suffix: '', label: t('districts delivered', 'জেলায় ডেলিভারি') },
                  ].map((stat) => (
                    <div key={stat.label}>
                      <p className="font-display text-[22px] leading-none">
                        {stat.value}
                        <span className="text-accent">{stat.suffix}</span>
                      </p>
                      <p className="mt-1 text-[10px] uppercase tracking-[0.1em] text-faint">{stat.label}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap gap-2.5">
                  <Button size="lg" onClick={() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })}>
                    {t('Browse products to resell', 'রিসেল করার পণ্য দেখুন')}
                    <ArrowRight />
                  </Button>
                  <Button size="lg" variant="secondary" onClick={() => document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' })}>
                    {t('How it works', 'যেভাবে কাজ করে')}
                  </Button>
                </div>
              </div>

              {/* Earnings calculator */}
              <div className="rounded-[18px] border border-line bg-bg p-4 shadow-soft sm:p-5">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-[12px] font-semibold">
                    <CircleDollarSign className="size-4 text-accent" />
                    {t('Commission calculator', 'কমিশন ক্যালকুলেটর')}
                  </p>
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[9.5px] text-muted">{t('Illustrative', 'উদাহরণ')}</span>
                </div>

                <label className="mt-4 block">
                  <span className="mb-1.5 block text-[11px] font-medium text-muted">{t('Choose a product', 'পণ্য বাছুন')}</span>
                  <select value={selected} onChange={(event) => choose(event.target.value)} className="field h-10 bg-surface text-[12px]">
                    {candidates.map((item) => (
                      <option key={item.slug} value={item.slug}>
                        {loc(item.name, lang)} — {money(item.commission)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="mt-3 block">
                  <span className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-muted">
                    {t('Your selling price', 'আপনার বিক্রয়মূল্য')}
                    <span className="text-[10px] text-faint">{t('Min. {amount}', 'সর্বনিম্ন {amount}', { amount: product ? money(suggestedResalePrice(product)) : '' })}</span>
                  </span>
                  <div className="flex h-10 items-center rounded-control border border-line-strong bg-surface px-3 focus-within:border-fg">
                    <span className="mr-1 text-[12px] text-muted">৳</span>
                    <input
                      type="number"
                      value={price}
                      min={product ? product.price + 1 : 0}
                      step={10}
                      onChange={(event) => setPrice(Number(event.target.value))}
                      className="h-full w-full bg-transparent text-[13px] font-medium tabular-nums outline-none"
                    />
                  </div>
                </label>

                <dl className="mt-3 space-y-1.5 rounded-[10px] bg-surface p-3 text-[11.5px]">
                  <div className="flex justify-between">
                    <dt className="text-muted">{t('Platform price', 'প্ল্যাটফর্ম মূল্য')}</dt>
                    <dd className="tabular-nums">{product ? money(product.price) : '—'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">{t('Your profit', 'আপনার লাভ')}</dt>
                    <dd className="font-semibold text-positive tabular-nums">{money(profit)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-line pt-1.5">
                    <dt className="text-muted">{t('Margin', 'মার্জিন')}</dt>
                    <dd className="tabular-nums">{product && price > 0 ? `${Math.round((profit / price) * 100)}%` : '—'}</dd>
                  </div>
                </dl>

                <Button
                  className="mt-3 w-full"
                  size="md"
                  onClick={() => product && store.addResell(product, price)}
                  disabled={!product}
                >
                  <Wallet />
                  {product && store.reselling(product.slug) ? t('Update my resell list', 'রিসেল লিস্ট আপডেট করুন') : t('Add to my resell list', 'রিসেল লিস্টে যোগ করুন')}
                </Button>
                <p className="mt-2 text-center text-[9.5px] leading-relaxed text-faint">
                  {t('Inventory, packing and delivery are handled by Bazario.', 'ইনভেন্টরি, প্যাকিং ও ডেলিভারি Bazario সামলায়।')}
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-40 pt-12 sm:pt-16">
        <Container>
          <SectionHead eyebrow={t('Three simple steps', 'তিনটি সহজ ধাপ')} title={t('How reselling works', 'রিসেলিং যেভাবে কাজ করে')} />
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {[
              { icon: Package, step: '01', title: t('Pick a product', 'পণ্য বাছুন'), body: t('Browse verified listings and check the commission on each one.', 'যাচাই করা পণ্য দেখুন আর প্রতিটির কমিশন জেনে নিন।') },
              { icon: Tag, step: '02', title: t('Set your price', 'নিজের দাম ঠিক করুন'), body: t('Use the suggested resale price or add your own margin on top.', 'প্রস্তাবিত রিসেল মূল্য ব্যবহার করুন বা নিজের লাভ যোগ করুন।') },
              { icon: Users, step: '03', title: t('Share and earn', 'শেয়ার করে আয় করুন'), body: t('Send your link to customers. We deliver; the margin is yours.', 'ক্রেতাকে আপনার লিংক পাঠান। ডেলিভারি আমরা করি; লাভ আপনার।') },
            ].map(({ icon: Icon, step, title, body }) => (
              <div key={step} className="relative rounded-[18px] border border-line bg-surface p-6">
                <span className="font-display absolute right-5 top-4 text-[36px] leading-none text-line">{step}</span>
                <span className="grid size-10 place-items-center rounded-[12px] bg-accent-soft text-accent">
                  <Icon className="size-4.5" strokeWidth={1.7} />
                </span>
                <p className="mt-4 text-[14px] font-semibold">{title}</p>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Studio */}
      <section className="pt-12 sm:pt-16">
        <Container>
          <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:gap-10">
            <div>
              <SectionHead
                eyebrow={t('Your workspace', 'আপনার ওয়ার্কস্পেস')}
                title={t('Reseller studio', 'রিসেলার স্টুডিও')}
                subtitle={t('Everything you have chosen to resell, with your price and profit.', 'রিসেলে যোগ করা সব পণ্য, আপনার দাম ও লাভসহ।')}
              />
              {studio.length === 0 ? (
                <div className="mt-6 rounded-[18px] border border-dashed border-line-strong bg-surface/50 p-8 text-center">
                  <span className="mx-auto grid size-12 place-items-center rounded-full bg-surface-2">
                    <Link2 className="size-5 text-faint" />
                  </span>
                  <p className="mt-3 text-[14px] font-medium">{t('Your resell list is empty', 'আপনার রিসেল লিস্ট খালি')}</p>
                  <p className="mx-auto mt-1 max-w-sm text-[12px] text-muted">
                    {t('Use the calculator above or add a product below to build your list.', 'উপরের ক্যালকুলেটর ব্যবহার করুন বা নিচ থেকে পণ্য যোগ করে লিস্ট তৈরি করুন।')}
                  </p>
                </div>
              ) : (
                <ul className="mt-6 divide-y divide-line overflow-hidden rounded-[18px] border border-line bg-surface">
                  {studio.map((entry) => (
                    <li key={entry.slug} className="flex flex-wrap items-center gap-3 p-3.5 sm:flex-nowrap">
                      <Link to={`/product/${entry.slug}`} className="image-frame size-14 shrink-0 rounded-[10px]">
                        <img src={entry.product.image} alt="" className="size-full object-cover" />
                      </Link>
                      <div className="min-w-[140px] flex-1">
                        <p className="line-clamp-2 text-[12px] font-medium leading-snug">{loc(entry.product.name, lang)}</p>
                        <p className="mt-0.5 text-[10.5px] text-faint">
                          {sellerById(entry.product.seller) ? loc(sellerById(entry.product.seller)!.name, lang) : ''} · {t('base', 'বেস')} {money(entry.product.price)}
                        </p>
                      </div>
                      <label className="flex h-9 w-[120px] items-center rounded-[8px] border border-line-strong bg-bg px-2 focus-within:border-fg">
                        <span className="mr-1 text-[11px] text-muted">৳</span>
                        <input
                          type="number"
                          value={entry.price}
                          min={entry.product.price + 1}
                          onChange={(event) => store.updateResell(entry.slug, Number(event.target.value))}
                          aria-label={t('Your selling price', 'আপনার বিক্রয়মূল্য')}
                          className="h-full w-full bg-transparent text-[11.5px] font-medium tabular-nums outline-none"
                        />
                      </label>
                      <div className="w-[78px] text-right">
                        <p className="text-[11px] font-semibold text-positive tabular-nums">+{money(entry.price - entry.product.price)}</p>
                        <p className="text-[9.5px] text-faint">{t('profit', 'লাভ')}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => copyLink(entry.slug)}
                          aria-label={t('Copy reseller link', 'রিসেলার লিংক কপি করুন')}
                          className="grid size-8 place-items-center rounded-full border border-line text-muted transition-colors hover:border-fg hover:text-fg"
                        >
                          {copied === entry.slug ? <Check className="size-3.5 text-positive" /> : <Copy className="size-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => store.removeResell(entry.slug)}
                          aria-label={t('Remove', 'সরান')}
                          className="grid size-8 place-items-center rounded-full border border-line text-muted transition-colors hover:border-accent hover:text-accent"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <aside className="lg:sticky lg:top-[132px] lg:self-start">
              <div className="rounded-[18px] bg-ink p-5 text-bg">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#c7ad8e]">{t('Potential earnings', 'সম্ভাব্য আয়')}</p>
                <p className="font-display mt-2 text-[34px] leading-none text-[#f7f2ea]">{money(potential)}</p>
                <p className="mt-1.5 text-[11px] text-[#a99f90]">{t('If every product in your list sells once.', 'যদি আপনার লিস্টের প্রতিটি পণ্য একবার বিক্রি হয়।')}</p>
                <div className="mt-4 space-y-2 border-t border-white/10 pt-3 text-[11px] text-[#cfc5b6]">
                  <p className="flex items-center gap-1.5">
                    <Check className="size-3.5 text-[#a8c3a5]" /> {t('No stock to buy or hold', 'স্টক কিনতে বা রাখতে হয় না')}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Check className="size-3.5 text-[#a8c3a5]" /> {t('Packing and delivery by Bazario', 'প্যাকিং ও ডেলিভারি Bazario-র')}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Check className="size-3.5 text-[#a8c3a5]" /> {t('Returns handled by the platform', 'রিটার্ন প্ল্যাটফর্ম সামলায়')}
                  </p>
                </div>
                <p className="mt-4 rounded-[8px] bg-white/[0.06] p-2.5 text-[9.5px] leading-relaxed text-[#a99f90]">
                  {t('Local reseller accounts are available now. Production payouts still require verified details and the Supabase deployment.', 'লোকাল রিসেলার অ্যাকাউন্ট এখনই ব্যবহার করা যায়। প্রোডাকশন পেআউটের জন্য যাচাই করা তথ্য ও Supabase ডিপ্লয়মেন্ট দরকার।')}
                </p>
              </div>
            </aside>
          </div>
        </Container>
      </section>

      {/* Products */}
      <section id="products" className="scroll-mt-40 pt-12 sm:pt-16">
        <Container>
          <SectionHead
            eyebrow={t('Highest commissions', 'সর্বোচ্চ কমিশন')}
            title={t('Products worth reselling', 'রিসেল করার মতো পণ্য')}
            subtitle={t('Fixed commission per unit, paid on every completed order.', 'প্রতি ইউনিটে নির্দিষ্ট কমিশন, প্রতিটি সম্পন্ন অর্ডারে প্রদেয়।')}
            action={<ButtonLink to="/shop" variant="secondary" size="sm">{t('Browse everything', 'সব দেখুন')}</ButtonLink>}
          />
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {candidates.map((item) => (
              <div key={item.slug} className="flex flex-col rounded-[16px] border border-line bg-surface p-2.5">
                <Link to={`/product/${item.slug}`} className="image-frame aspect-[4/3] rounded-[11px]">
                  <img src={item.image} alt={loc(item.name, lang)} loading="lazy" className="size-full object-cover" />
                </Link>
                <div className="flex flex-1 flex-col p-1 pt-2.5">
                  <p className="line-clamp-2 min-h-[2.5em] text-[12px] font-medium leading-snug">{loc(item.name, lang)}</p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <Price product={item} size="sm" />
                    <span className="shrink-0 rounded-[6px] bg-positive/10 px-1.5 py-0.5 text-[10px] font-semibold text-positive">+{money(item.commission)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => store.addResell(item)}
                    className={cx(
                      'mt-2.5 flex h-8 items-center justify-center gap-1.5 rounded-[8px] border text-[11px] font-medium transition-colors',
                      store.reselling(item.slug) ? 'border-positive/30 bg-positive/8 text-positive' : 'border-line-strong hover:border-fg hover:bg-fg hover:text-bg',
                    )}
                  >
                    {store.reselling(item.slug) ? <Check className="size-3" /> : <Wallet className="size-3" />}
                    {store.reselling(item.slug) ? t('Added to list', 'লিস্টে যোগ হয়েছে') : t('Add to resell list', 'রিসেল লিস্টে যোগ করুন')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Trust + FAQ */}
      <section className="pt-12 sm:pt-16">
        <Container>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { icon: ShieldCheck, title: t('Buyer protection', 'ক্রেতা সুরক্ষা'), body: t('Every order is covered by the platform guarantee.', 'প্রতিটি অর্ডার প্ল্যাটফর্ম গ্যারান্টিতে সুরক্ষিত।') },
              { icon: BadgeCheck, title: t('Verified products', 'যাচাই করা পণ্য'), body: t('Stock, pricing and authenticity are checked.', 'স্টক, দাম ও অরিজিনালিটি যাচাই করা হয়।') },
              { icon: TrendingUp, title: t('Transparent margins', 'স্বচ্ছ লাভ'), body: t('See your profit before you share a link.', 'লিংক শেয়ারের আগেই লাভ দেখে নিন।') },
            ].map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-[16px] border border-line bg-surface p-5">
                <Icon className="size-5 text-accent" strokeWidth={1.6} />
                <p className="mt-3 text-[13px] font-semibold">{title}</p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>

          <div className="mt-10">
            <h2 className="font-display text-[28px] sm:text-[32px]">{t('Reseller questions', 'রিসেলার প্রশ্ন')}</h2>
            <div className="mt-4 divide-y divide-line border-y border-line">
              {[
                {
                  q: t('Do I need to buy stock upfront?', 'আমাকে কি আগে স্টক কিনতে হবে?'),
                  a: t('No. You only share products. Bazario holds the stock and ships it after the customer orders.', 'না। আপনাকে শুধু পণ্য শেয়ার করতে হবে। ক্রেতা অর্ডার করার পর Bazario স্টক থেকে প্যাক করে পাঠায়।'),
                },
                {
                  q: t('How much do I earn per order?', 'প্রতি অর্ডারে কত আয় হবে?'),
                  a: t('Each product has a fixed commission shown on its page and in the studio. You earn that amount on every delivered, paid order.', 'প্রতিটি পণ্যে একটি নির্দিষ্ট কমিশন থাকে, যা পণ্য পেজে ও স্টুডিওতে দেখানো হয়। প্রতিটি ডেলিভারি হওয়া ও পরিশোধিত অর্ডারে আপনি সেই টাকা পান।'),
                },
                {
                  q: t('Can I sell at a higher price than suggested?', 'প্রস্তাবিত দামের চেয়ে বেশি দামে বিক্রি করা যাবে?'),
                  a: t('Yes. The suggested price is a minimum. Anything you add above the platform price is extra profit.', 'হ্যাঁ। প্রস্তাবিত দাম সর্বনিম্ন। প্ল্যাটফর্ম মূল্যের ওপরে যা যোগ করবেন, সেটাই আপনার অতিরিক্ত লাভ।'),
                },
                {
                  q: t('When do reseller payouts start?', 'রিসেলার পেআউট কখন শুরু হবে?'),
                  a: t('The preview records payouts locally after settlement. Production payouts need verified details and the Supabase deployment; nothing is transferred today.', 'প্রিভিউ সেটেলমেন্টের পর পেআউট লোকালি রেকর্ড করে। প্রোডাকশন পেআউটের জন্য যাচাই করা তথ্য ও Supabase ডিপ্লয়মেন্ট দরকার; এখন কোনো টাকা পাঠানো হয় না।'),
                },
              ].map((item) => (
                <details key={item.q} className="group py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-[13px] font-medium">
                    {item.q}
                    <span className="grid size-6 shrink-0 place-items-center rounded-full border border-line text-muted transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="pb-4 pr-10 text-[12px] leading-relaxed text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-[18px] border border-line bg-surface p-6 sm:flex-row sm:items-center">
            <p className="text-[13px] text-muted">
              {t('Prefer to sell your own products instead?', 'বরং নিজের পণ্য বিক্রি করতে চান?')}{' '}
              <Link to="/sell" className="font-medium text-fg underline underline-offset-4">
                {t('Open a seller store', 'বিক্রেতার স্টোর খুলুন')}
              </Link>
            </p>
            <ButtonLink to="/shop" variant="secondary">
              {t('Explore the marketplace', 'মার্কেটপ্লেস ঘুরে দেখুন')}
              <ArrowRight />
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  )
}

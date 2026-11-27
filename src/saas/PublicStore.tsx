import { ArrowLeft, Check, MapPin, Phone, ShieldCheck, ShoppingBag, Truck } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'

import { useSaas } from './context'
import { activePlan, safeHref, taka, type Order } from './engine'
import { useI18n } from '../app/lib/i18n'
import { Button, Field, Modal, Money, SelectField } from './ui'

function safeColor(value: string, fallback: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback
}

export function PublicStore() {
  const { slug = '' } = useParams()
  const { state, session, actions } = useSaas()
  const { money, t } = useI18n()
  const [params] = useSearchParams()
  const [cart, setCart] = useState<Record<string, number>>({})
  const [checkout, setCheckout] = useState(false)
  const [placed, setPlaced] = useState<Order | null>(null)
  const [orderKey, setOrderKey] = useState(() => `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', city: 'Dhaka', zone: 'dhaka' as 'dhaka' | 'outside' })
  const store = state.stores.find((s) => s.slug === slug)
  const reseller = store ? state.resellers.find((r) => r.id === store.resellerId) : null
  const visible = Boolean(store?.published && reseller?.status === 'approved' && reseller && activePlan(state, reseller.userId))
  const primary = safeColor(store?.colors.primary ?? '', '#8a4b3f')
  const accent = safeColor(store?.colors.accent ?? '', '#1d2a26')
  const surface = safeColor(store?.colors.surface ?? '', '#fbf6ee')
  const listings = useMemo(() => state.resellerProducts.filter((rp) => {
    if (rp.storeId !== store?.id || !rp.active) return false
    const product = state.products.find((p) => p.id === rp.productId)
    return Boolean(product && state.sellers.some((s) => s.id === product.sellerId && s.status === 'approved'))
  }), [state.resellerProducts, state.products, state.sellers, store?.id])
  const highlight = params.get('product')
  const ad = state.ads.find((a) => a.resellerId === store?.resellerId && a.placement === 'store_banner' && a.status === 'active')
  const adHref = ad ? safeHref(ad.targetUrl) : null

  useEffect(() => {
    if (store) {
      document.title = store.seo.title || store.name
      const description = document.querySelector('meta[name="description"]')
      if (description) description.setAttribute('content', store.seo.description)
    }
  }, [store])

  useEffect(() => {
    if (highlight) {
      const element = document.getElementById(`product-${highlight}`)
      if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [highlight, listings.length])

  if (!store || !reseller) {
    return <StoreMissing title="Store not found" body="This storefront does not exist or the link is incomplete." />
  }
  if (!visible) {
    return <StoreMissing title="This store is not available" body="The storefront is awaiting approval, unpublished, or its subscription is inactive." />
  }

  const cartLines = Object.entries(cart).flatMap(([listingId, quantity]) => {
    const listing = listings.find((rp) => rp.id === listingId)
    const product = listing ? state.products.find((p) => p.id === listing.productId) : null
    return listing && product ? [{ listing, product, quantity }] : []
  })
  const subtotal = cartLines.reduce((sum, line) => sum + line.listing.sellingPrice * line.quantity, 0)
  const delivery = form.zone === 'dhaka' ? state.settings.deliveryDhaka : state.settings.deliveryOutside
  const total = subtotal + delivery
  const count = cartLines.reduce((sum, line) => sum + line.quantity, 0)

  const add = (listingId: string) => {
    setCart((prev) => ({ ...prev, [listingId]: (prev[listingId] ?? 0) + 1 }))
    actions.trackListing(listingId)
  }
  const setQuantity = (listingId: string, quantity: number) => {
    setCart((prev) => {
      if (quantity <= 0) {
        const next = { ...prev }
        delete next[listingId]
        return next
      }
      return { ...prev, [listingId]: quantity }
    })
  }

  const place = () => {
    setError('')
    try {
      const order = actions.placeOrder({
        storeId: store.id,
        customer: form,
        items: cartLines.map((line) => ({ resellerProductId: line.listing.id, quantity: line.quantity })),
        customerId: session.role === 'customer' ? session.userId : undefined,
        idempotencyKey: orderKey,
      })
      setPlaced(order)
      setCart({})
      setCheckout(false)
      setOrderKey(`web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place the order.')
    }
  }

  return (
    <div style={{ background: surface, color: accent }} className="min-h-screen">
      <div className="border-b border-black/10 bg-black/5 px-3 py-1.5 text-center text-[10px] tracking-wide">
        {t('Local preview storefront', 'লোকাল প্রিভিউ স্টোরফ্রন্ট')} · {store.name} · {t('Orders are saved in this browser only', 'অর্ডার শুধু এই ব্রাউজারে সংরক্ষিত হয়')}
      </div>
      <header className="sticky top-0 z-30 border-b border-black/10 backdrop-blur-md" style={{ background: `${surface}ee` }}>
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4">
          <span className="grid size-9 place-items-center rounded-[9px] text-[12px] font-semibold text-white" style={{ background: primary }}>{store.logoText || store.name.slice(0, 2)}</span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold">{store.name}</p>
            <p className="truncate text-[9.5px] opacity-60">/{store.slug}</p>
          </div>
          <nav className="ml-auto hidden items-center gap-3 text-[12px] sm:flex">
            {store.nav.map((item) => (
              <Link key={item.label} to={item.pageSlug ? `/s/${store.slug}/p/${item.pageSlug}` : `/s/${store.slug}`} className="opacity-70 hover:opacity-100">{item.label}</Link>
            ))}
          </nav>
          <button type="button" onClick={() => setCheckout(true)} disabled={count === 0} className="relative ml-auto grid size-9 place-items-center rounded-full text-white disabled:opacity-50 sm:ml-0" style={{ background: accent }} aria-label="Cart">
            <ShoppingBag className="size-4" />
            {count > 0 && <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full text-[9px] font-semibold text-white" style={{ background: primary }}>{count}</span>}
          </button>
        </div>
      </header>

      {ad && adHref && (
        <div className="mx-auto mt-3 max-w-5xl px-4">
          <a href={adHref} onClick={() => actions.trackAd(ad.id, 'clicks')} className="flex items-center gap-3 overflow-hidden rounded-[10px] border border-black/10 bg-white/60 p-2 text-[12px]">
            <img src={ad.image} alt="" className="h-12 w-20 rounded-[6px] object-cover" />
            <span className="font-medium">{ad.title}</span>
            <span className="ml-auto text-[10px] opacity-50">Sponsored</span>
          </a>
        </div>
      )}

      <section className="mx-auto max-w-5xl px-4 pt-8 pb-6 sm:pt-12">
        <div className="grid gap-5 sm:grid-cols-[1.3fr_1fr] sm:items-center">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: primary }}>{store.tagline}</p>
            <h1 className={`mt-2 text-[36px] leading-[1.02] sm:text-[52px] ${store.typography === 'modern' ? 'font-sans font-semibold' : 'font-display'}`}>{store.name}</h1>
            <p className="mt-3 max-w-lg text-[13px] leading-relaxed opacity-70">{store.description}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-[10.5px] opacity-70">
              <span className="inline-flex items-center gap-1 rounded-full border border-black/15 px-2.5 py-1"><MapPin className="size-3" />{store.contact.address}</span>
              <span className="inline-flex items-center gap-1 rounded-full border border-black/15 px-2.5 py-1"><Truck className="size-3" />Delivery from {money(taka(state.settings.deliveryDhaka))}</span>
            </div>
          </div>
          <div className="overflow-hidden rounded-[16px]">
            <img src={store.cover} alt={store.name} className="h-[220px] w-full object-cover sm:h-[280px]" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-10">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="font-display text-[26px] leading-none">The edit</h2>
            <p className="mt-1 text-[11px] opacity-60">{listings.length} products · shipped by approved suppliers</p>
          </div>
          <Link to="/shop" className="text-[11px] underline opacity-60">Browse marketplace</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {listings.map((listing) => {
            const product = state.products.find((p) => p.id === listing.productId)
            if (!product) return null
            return (
              <article key={listing.id} id={`product-${product.id}`} className={`group overflow-hidden rounded-[12px] border bg-white/60 ${highlight === product.id ? 'border-2' : 'border-black/10'}`} style={highlight === product.id ? { borderColor: primary } : undefined}>
                <img src={product.image} alt={product.name.en} className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
                <div className="p-2.5">
                  <p className="line-clamp-2 min-h-[32px] text-[11.5px] font-medium leading-snug">{product.name.en}</p>
                  <p className="mt-0.5 line-clamp-1 text-[9.5px] opacity-55">{product.short.en}</p>
                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    <span className="text-[13px] font-semibold" style={{ color: primary }}>{money(taka(listing.sellingPrice))}</span>
                    <button type="button" onClick={() => add(listing.id)} className="flex h-7 items-center gap-1 rounded-full px-2.5 text-[10px] font-medium text-white" style={{ background: accent }}>Add</button>
                  </div>
                  <p className="mt-1 text-[9px] opacity-45">{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</p>
                </div>
              </article>
            )
          })}
        </div>
        {listings.length === 0 && <p className="rounded-[10px] border border-dashed border-black/20 p-8 text-center text-[12px] opacity-60">This store has not listed any products yet.</p>}
      </section>

      <section className="border-t border-black/10 px-4 py-8">
        <div className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-3">
          <div><ShieldCheck className="size-4" style={{ color: primary }} /><p className="mt-1.5 text-[12px] font-medium">Supplier-backed</p><p className="text-[10.5px] leading-relaxed opacity-60">Stock and fulfilment come from an approved Bazario supplier.</p></div>
          <div><Truck className="size-4" style={{ color: primary }} /><p className="mt-1.5 text-[12px] font-medium">Nationwide COD</p><p className="text-[10.5px] leading-relaxed opacity-60">Pay the courier when your order arrives. Delivery fees are shown before you order.</p></div>
          <div><Phone className="size-4" style={{ color: primary }} /><p className="mt-1.5 text-[12px] font-medium">Talk to the seller</p><p className="text-[10.5px] leading-relaxed opacity-60">{store.contact.phone} · {store.contact.email}</p></div>
        </div>
      </section>

      <footer className="border-t border-black/10 px-4 py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 text-[10.5px] opacity-60">
          <p>{store.footer}</p>
          <div className="flex gap-3">
            {safeHref(store.socials.facebook) && !safeHref(store.socials.facebook)!.startsWith('/') && <a href={safeHref(store.socials.facebook)!} target="_blank" rel="noreferrer">Facebook</a>}
            {safeHref(store.socials.instagram) && !safeHref(store.socials.instagram)!.startsWith('/') && <a href={safeHref(store.socials.instagram)!} target="_blank" rel="noreferrer">Instagram</a>}
            {safeHref(store.socials.whatsapp) && !safeHref(store.socials.whatsapp)!.startsWith('/') && <a href={safeHref(store.socials.whatsapp)!} target="_blank" rel="noreferrer">WhatsApp</a>}
            <Link to="/">Bazario</Link>
          </div>
        </div>
      </footer>

      {count > 0 && (
        <button type="button" onClick={() => setCheckout(true)} className="fixed inset-x-3 bottom-3 z-40 flex h-12 items-center justify-between rounded-[12px] px-4 text-[12px] font-medium text-white shadow-lift sm:left-auto sm:right-4 sm:w-72" style={{ background: accent }}>
          <span>{count} {count === 1 ? 'item' : 'items'}</span>
          <span>{money(taka(subtotal))} · Checkout</span>
        </button>
      )}

      <Modal open={checkout || Boolean(placed)} onClose={() => { setCheckout(false); setPlaced(null) }} title="Cash on delivery" wide>
        {placed ? (
          <div className="py-4 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-full" style={{ background: `${primary}1a`, color: primary }}><Check className="size-5" /></span>
            <h2 className="font-display mt-3 text-[26px]">Order recorded</h2>
            <p className="mt-1 text-[12px] text-muted">Order <strong>{placed.number}</strong> is pending supplier confirmation.</p>
            <p className="mt-2 text-[12px]">Cash due on delivery: <strong>{money(taka(placed.total))}</strong></p>
            <p className="mx-auto mt-2 max-w-sm text-[10.5px] leading-relaxed text-faint">No payment has been taken and nothing was sent to a server. This preview order stays in this browser and becomes paid only if you record the courier remittance in the local admin finance workspace.</p>
            <div className="mt-4 flex justify-center gap-2"><Button onClick={() => setPlaced(null)}>Continue shopping</Button><Link to="/"><Button variant="secondary">Bazario home</Button></Link></div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="max-h-40 overflow-y-auto rounded-[8px] border border-line">
              {cartLines.map((line) => (
                <div key={line.listing.id} className="flex items-center gap-2 border-b border-line px-2 py-1.5 text-[11px] last:border-0">
                  <img src={line.product.image} alt="" className="size-8 rounded-[5px] object-cover" />
                  <span className="min-w-0 flex-1 truncate">{line.product.name.en}</span>
                  <span className="flex items-center gap-1">
                    <button type="button" className="size-5 rounded border border-line" onClick={() => setQuantity(line.listing.id, line.quantity - 1)}>−</button>
                    <span className="w-4 text-center">{line.quantity}</span>
                    <button type="button" className="size-5 rounded border border-line" onClick={() => setQuantity(line.listing.id, line.quantity + 1)}>+</button>
                  </span>
                  <Money value={line.listing.sellingPrice * line.quantity} className="w-16 text-right" />
                </div>
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Full name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} />
              <Field label="Mobile number" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} placeholder="01XXXXXXXXX" />
              <Field label="Email (optional)" type="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} />
              <SelectField label="Delivery area" value={form.zone} onChange={(value) => setForm({ ...form, zone: value as 'dhaka' | 'outside' })} options={[{ value: 'dhaka', label: `Inside Dhaka · ${money(taka(state.settings.deliveryDhaka))}` }, { value: 'outside', label: `Outside Dhaka · ${money(taka(state.settings.deliveryOutside))}` }]} />
              <Field label="City" value={form.city} onChange={(value) => setForm({ ...form, city: value })} />
              <Field label="Full address" value={form.address} onChange={(value) => setForm({ ...form, address: value })} />
            </div>
            <div className="rounded-[8px] bg-surface-2/60 p-2.5 text-[11.5px]">
              <div className="flex justify-between"><span>Subtotal</span><Money value={subtotal} /></div>
              <div className="flex justify-between"><span>Delivery</span><Money value={delivery} /></div>
              <div className="mt-1 flex justify-between border-t border-line pt-1 font-semibold"><span>Cash on delivery</span><Money value={total} /></div>
            </div>
            {error && <p className="rounded-[7px] bg-[#fbeee8] px-2.5 py-2 text-[11px] text-[#8d3f27]">{error}</p>}
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] leading-relaxed text-faint">Placing this order records a COD order in this browser's preview ledger. No payment is taken and no order reaches a fulfilment system.</p>
              <Button disabled={cartLines.length === 0} onClick={place}>Place COD order</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export function PublicLanding() {
  const { slug = '', pageSlug = '' } = useParams()
  const { state } = useSaas()
  const { money } = useI18n()
  const store = state.stores.find((s) => s.slug === slug)
  const page = state.landingPages.find((p) => p.storeId === store?.id && p.slug === pageSlug)
  const reseller = store ? state.resellers.find((r) => r.id === store.resellerId) : null
  const storeLive = Boolean(store && page?.published && reseller?.status === 'approved' && reseller && activePlan(state, reseller.userId))

  useEffect(() => {
    if (page) document.title = `${page.title} · ${store?.name ?? 'Store'}`
  }, [page, store])

  if (!store || !page || !storeLive) {
    return <StoreMissing title="Page not found" body="This landing page is not published or no longer exists." />
  }
  const primary = safeColor(store.colors.primary, '#8a4b3f')
  const accent = safeColor(store.colors.accent, '#1d2a26')
  const surface = safeColor(store.colors.surface, '#fbf6ee')
  return (
    <div style={{ background: surface, color: accent }} className="min-h-screen">
      <header className="border-b border-black/10">
        <div className="mx-auto flex h-14 max-w-4xl items-center gap-2 px-4">
          <Link to={`/s/${store.slug}`} className="inline-flex items-center gap-1.5 text-[11px] opacity-60"><ArrowLeft className="size-3.5" /> {store.name}</Link>
          <span className="ml-auto text-[10px] opacity-50">Landing page</span>
        </div>
      </header>
      {page.blocks.map((block) => {
        if (block.type === 'hero') return (
          <section key={block.id} className="mx-auto grid max-w-4xl gap-4 px-4 pt-8 pb-6 sm:grid-cols-2 sm:items-center">
            <div><h1 className="font-display text-[38px] leading-[1.03]">{block.content.heading}</h1><p className="mt-2 text-[13px] leading-relaxed opacity-65">{block.content.subheading}</p></div>
            {block.content.image && <img src={block.content.image} alt="" className="h-56 w-full rounded-[14px] object-cover" />}
          </section>
        )
        if (block.type === 'heading') return <h2 key={block.id} className="mx-auto max-w-3xl px-4 pt-6 font-display text-[28px]">{block.content.text}</h2>
        if (block.type === 'text') return <p key={block.id} className="mx-auto max-w-3xl px-4 pt-3 text-[13px] leading-relaxed opacity-70">{block.content.body}</p>
        if (block.type === 'image') return <img key={block.id} src={block.content.image} alt={block.content.alt ?? ''} className="mx-auto mt-4 max-w-4xl rounded-[12px] object-cover" />
        if (block.type === 'testimonial') return <blockquote key={block.id} className="mx-auto my-5 max-w-2xl border-l-2 px-4 text-[17px] italic leading-relaxed" style={{ borderColor: primary }}>“{block.content.quote}”<footer className="mt-1 text-[11px] not-italic opacity-55">— {block.content.author}</footer></blockquote>
        if (block.type === 'cta') {
          const href = safeHref(block.content.url || '') ?? `/s/${store.slug}`
          return <div key={block.id} className="px-4 pb-5 pt-2 text-center"><a href={href} className="inline-flex h-10 items-center rounded-full px-5 text-[12px] font-medium text-white" style={{ background: primary }}>{block.content.label}</a></div>
        }
        if (block.type === 'product') {
          const product = state.products.find((p) => p.id === block.content.product_id)
          const listing = state.resellerProducts.find((rp) => rp.storeId === store.id && rp.productId === product?.id && rp.active)
          if (!product || !listing) return null
          return (
            <section key={block.id} className="mx-auto flex max-w-2xl gap-3 px-4 py-4">
              <img src={product.image} alt="" className="size-24 rounded-[10px] object-cover" />
              <div><p className="font-medium">{product.name.en}</p><p className="text-[11px] opacity-60">{product.short.en}</p><p className="mt-1 font-semibold" style={{ color: primary }}>{money(taka(listing.sellingPrice))}</p><Link to={`/s/${store.slug}?product=${product.id}`} className="text-[11px] underline">View in store</Link></div>
            </section>
          )
        }
        return <div key={block.id} className="h-6" />
      })}
      <footer className="mt-8 border-t border-black/10 px-4 py-6 text-center"><Link to={`/s/${store.slug}`} className="text-[11px] underline opacity-60">Back to {store.name}</Link><p className="mt-2 text-[9.5px] opacity-40">Powered by Bazario · Local preview page</p></footer>
    </div>
  )
}

function StoreMissing({ title, body }: { title: string; body: string }) {
  return (
    <div className="grid min-h-screen place-items-center bg-bg px-4">
      <div className="max-w-md text-center">
        <p className="font-display text-[34px] leading-tight">{title}</p>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">{body}</p>
        <Link to="/" className="mt-4 inline-flex h-10 items-center rounded-full bg-fg px-5 text-[12px] font-medium text-bg">Go to Bazario</Link>
      </div>
    </div>
  )
}


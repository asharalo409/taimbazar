import {
  GraduationCap, Images, LayoutDashboard, LifeBuoy, Megaphone, Package, Palette, Plus,
  ShoppingBag, Store, Users, Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'

import { useMyReseller, useMyStore, useSaas } from '../context'
import {
  activePlan, bdt, canUseTheme, resolveMarkupPercent, taka, uid, youtubeId,
  type Ad, type LandingPage, type ResellerProduct, type Store as StoreType,
} from '../engine'
import {
  Badge, BarChart, Button, DashShell, Empty, Field, Modal, Money, Panel, SelectField,
  Stat, Table, TextArea, Toggle, statusTone,
} from '../ui'
import { MediaField, MediaManager, StoreBlocksEditor } from '../MediaManager'
import { AccessDenied, OrderDetail, PlanCard, ShareLink, orderProfit } from './shared'

const nav = [
  { key: 'overview', label: 'Overview', href: '/reseller/dashboard', icon: LayoutDashboard },
  { key: 'store', label: 'My store', href: '/reseller/dashboard/store', icon: Store },
  { key: 'media', label: 'Media library', href: '/reseller/dashboard/media', icon: Images },
  { key: 'products', label: 'Products', href: '/reseller/dashboard/products', icon: Package },
  { key: 'orders', label: 'Orders', href: '/reseller/dashboard/orders', icon: ShoppingBag },
  { key: 'referral', label: 'Referral', href: '/reseller/dashboard/referral', icon: Users },
  { key: 'landing', label: 'Landing pages', href: '/reseller/dashboard/landing', icon: Palette },
  { key: 'ads', label: 'Advertising', href: '/reseller/dashboard/ads', icon: Megaphone },
  { key: 'training', label: 'Academy', href: '/reseller/dashboard/training', icon: GraduationCap },
  { key: 'support', label: 'Support', href: '/reseller/dashboard/support', icon: LifeBuoy },
  { key: 'plan', label: 'Plan & billing', href: '/reseller/dashboard/plan', icon: Wallet },
]

const titles: Record<string, [string, string]> = {
  overview: ['Reseller overview', 'Your store, earnings and next actions'],
  store: ['Store builder', 'Brand, homepage blocks, navigation, SEO and publishing'],
  media: ['Media & content', 'Upload images, build galleries and add YouTube videos'],
  products: ['My products', 'Add authorised products and set your selling price'],
  orders: ['Reseller orders', 'Attribution, confirmation and profit'],
  referral: ['Referral programme', 'Your code, referred resellers and rewards'],
  landing: ['Landing pages', 'No-code campaign pages with safe content blocks'],
  ads: ['Advertising', 'Submit banners and read tracked performance'],
  training: ['Bazario Academy', 'Plan-gated lessons and progress'],
  support: ['Support', 'Private conversations with the platform'],
  plan: ['Plan & billing', 'Entitlements, usage and subscription requests'],
}

export function ResellerDashboard() {
  const { section = 'overview' } = useParams()
  const { session } = useSaas()
  const reseller = useMyReseller()
  const [title, subtitle] = titles[section] ?? titles.overview

  if (!reseller) return <AccessDenied workspace="reseller" allowed="reseller" />

  return (
    <DashShell role={session.role} roleLabel="Reseller workspace" nav={nav} active={section} title={title} subtitle={subtitle}>
      {section !== 'plan' && reseller.status !== 'approved' && (
        <div className="mb-3 rounded-[10px] border border-[#e5d5b8] bg-[#f7edd8] px-3 py-2 text-[11.5px] text-[#6f5521]">
          <strong>Application {reseller.status}.</strong> Your store stays unpublished until an admin approves it. You can prepare branding and choose a plan now.
        </div>
      )}
      {section === 'overview' && <ResellerOverview />}
      {section === 'store' && <StoreBuilder />}
      {section === 'media' && <MediaManager role="reseller" />}
      {section === 'products' && <ResellerProducts />}
      {section === 'orders' && <ResellerOrders />}
      {section === 'referral' && <ReferralPanel />}
      {section === 'landing' && <LandingPanel />}
      {section === 'ads' && <AdsPanel />}
      {section === 'training' && <TrainingPanel />}
      {section === 'support' && <ResellerSupport />}
      {section === 'plan' && <PlanPanel />}
      {!titles[section] && <Empty title="Section not found" body="Choose a section from the dashboard navigation." />}
    </DashShell>
  )
}

function ResellerOverview() {
  const { state, wallet } = useSaas()
  const reseller = useMyReseller()
  const store = useMyStore()
  if (!reseller) return null
  const orders = state.orders.filter((o) => o.resellerId === reseller.id)
  const paid = orders.filter((o) => o.paymentStatus === 'paid')
  const gross = paid.reduce((sum, order) => sum + order.total, 0)
  const profit = paid.reduce((sum, order) => sum + orderProfit(order), 0)
  const pendingProfit = orders.filter((o) => o.paymentStatus === 'paid' && !o.settledAt).reduce((sum, o) => sum + orderProfit(o), 0)
  const referralEarned = state.referralEarnings.filter((r) => r.referrerId === reseller.id && r.status === 'available').reduce((sum, r) => sum + r.amount, 0)
  const plan = state.plans.find((p) => p.id === reseller.planId)
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date()
    date.setMonth(date.getMonth() - (5 - index), 1)
    const value = paid.filter((order) => {
      const d = new Date(order.createdAt)
      return d.getFullYear() === date.getFullYear() && d.getMonth() === date.getMonth()
    }).reduce((sum, order) => sum + orderProfit(order), 0)
    return { label: date.toLocaleDateString('en', { month: 'short' }), value }
  })
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Store sales" value={<Money value={gross} />} note="Paid orders" />
        <Stat label="Net profit" value={<Money value={profit} />} note="After markup and referral" tone="positive" />
        <Stat label="Pending profit" value={<Money value={pendingProfit} />} note="Return window open" />
        <Stat label="Available" value={<Money value={wallet.available} />} note="Withdrawable" tone="accent" />
      </div>
      <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Realised profit" subtitle="Last six months, net of referral rewards">
          <BarChart data={months} />
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 text-[11px]">
            <div><p className="text-faint">Orders</p><p className="text-[15px] font-semibold">{orders.length}</p></div>
            <div><p className="text-faint">Referral earned</p><p className="text-[15px] font-semibold"><Money value={referralEarned + state.referralEarnings.filter((r) => r.referrerId === reseller.id && r.status === 'pending').reduce((s, r) => s + r.amount, 0)} /></p></div>
            <div><p className="text-faint">Plan</p><p className="text-[15px] font-semibold">{plan?.name ?? '—'}</p></div>
          </div>
        </Panel>
        <Panel title="Your store" action={store && <Link to={`/s/${store.slug}`} className="text-[11px] text-accent">Visit ↗</Link>}>
          {store ? (
            <div className="space-y-2 text-[12px]">
              <div className="flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-[8px] text-[12px] font-semibold text-white" style={{ background: store.colors.primary }}>{store.logoText}</span>
                <div><p className="font-medium">{store.name}</p><p className="text-[10.5px] text-faint">/s/{store.slug}</p></div>
                <Badge tone={store.published ? 'good' : 'warn'}>{store.published ? 'live' : 'draft'}</Badge>
              </div>
              <p className="leading-relaxed text-muted">{store.tagline}</p>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <div className="rounded-[7px] bg-surface-2/60 px-2 py-1.5"><p className="text-[9.5px] text-faint">Listings</p><p className="font-semibold">{state.resellerProducts.filter((rp) => rp.resellerId === reseller.id && rp.active).length}</p></div>
                <div className="rounded-[7px] bg-surface-2/60 px-2 py-1.5"><p className="text-[9.5px] text-faint">Clicks</p><p className="font-semibold">{state.resellerProducts.filter((rp) => rp.resellerId === reseller.id).reduce((s, rp) => s + rp.clicks, 0)}</p></div>
              </div>
              <Link to="/reseller/dashboard/store"><Button size="sm" variant="secondary" className="w-full">Edit store</Button></Link>
            </div>
          ) : <Empty title="No store yet" body="Contact support; your reseller record has no storefront." />}
        </Panel>
      </div>
      <Panel title="Recent orders" action={<Link to="/reseller/dashboard/orders" className="text-[11px] text-accent">All orders →</Link>}>
        {orders.length === 0 ? <Empty title="No orders yet" body="Share your store link to get the first order." action={<ShareLink path={`/s/${store?.slug ?? ''}`} label="Copy store link" />} /> : (
          <Table head={['Order', 'Customer', 'Total', 'Profit', 'Status', 'Payment']}>
            {orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map((order) => (
              <tr key={order.id}>
                <td className="px-2 py-2 font-medium">{order.number}<span className="block text-[10px] text-faint">{new Date(order.createdAt).toLocaleDateString()}</span></td>
                <td className="px-2 py-2">{order.customerName}</td>
                <td className="px-2 py-2"><Money value={order.total} /></td>
                <td className="px-2 py-2"><Money value={orderProfit(order)} className="text-positive" /></td>
                <td className="px-2 py-2"><Badge tone={statusTone(order.status)}>{order.status.replaceAll('_', ' ')}</Badge></td>
                <td className="px-2 py-2"><Badge tone={statusTone(order.paymentStatus)}>{order.paymentStatus.replaceAll('_', ' ')}</Badge></td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
      <Panel title="Notifications" subtitle="Order, payout and approval updates">
        <div className="space-y-1.5">
          {state.notifications.filter((n) => n.userId === reseller.userId).slice(0, 6).map((n) => (
            <div key={n.id} className="rounded-[8px] border border-line bg-surface px-2.5 py-2 text-[11.5px]">
              <p className="font-medium">{n.title} <span className="ml-1 text-[10px] font-normal text-faint">{new Date(n.at).toLocaleDateString()}</span></p>
              <p className="text-muted">{n.body}</p>
            </div>
          ))}
          {state.notifications.filter((n) => n.userId === reseller.userId).length === 0 && <p className="text-[12px] text-muted">No notifications yet.</p>}
        </div>
      </Panel>
    </div>
  )
}

function StoreBuilder() {
  const { state, actions } = useSaas()
  const reseller = useMyReseller()
  const store = useMyStore()
  const [draft, setDraft] = useState<StoreType | null>(store ? structuredClone(store) : null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [domain, setDomain] = useState('')
  const plan = state.plans.find((p) => p.id === reseller?.planId)
  if (!draft || !reseller) return <Empty title="No storefront" body="Your reseller record does not have a store yet." />
  const themes = state.themes.filter((t) => t.published && t.active)
  const save = (publish?: boolean) => {
    setError('')
    try {
      const next = { ...draft, published: publish ?? draft.published }
      if (next.published && reseller.status !== 'approved') throw new Error('Your account must be approved before publishing.')
      if (!/^#[0-9a-fA-F]{6}$/.test(next.colors.primary) || !/^#[0-9a-fA-F]{6}$/.test(next.colors.accent) || !/^#[0-9a-fA-F]{6}$/.test(next.colors.surface)) throw new Error('Use six-digit hex colours.')
      actions.saveStore(next)
      setDraft(next)
      setMessage(publish == null ? 'Store saved.' : publish ? 'Store published.' : 'Store unpublished.')
      window.setTimeout(() => setMessage(''), 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save store.')
    }
  }
  const addDomain = () => {
    setError('')
    try {
      if (!store) throw new Error('Save the store before connecting a domain.')
      if (!plan?.customDomain) throw new Error('Custom domains are not included in your plan.')
      actions.addDomain(store.id, domain)
      setDomain('')
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not add domain') }
  }
  return (
    <div className="space-y-3">
      <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr]">
        <Panel title="Brand & content" subtitle="Changes are isolated to your tenant store">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Store name" value={draft.name} onChange={(value) => setDraft({ ...draft, name: value, seo: { ...draft.seo, title: value } })} />
            <Field label="Store URL slug" value={draft.slug} onChange={(value) => setDraft({ ...draft, slug: value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} hint={`/s/${draft.slug}`} />
            <Field label="Logo text" value={draft.logoText} onChange={(value) => setDraft({ ...draft, logoText: value.slice(0, 4) })} />
            <MediaField label="Store logo image" value={draft.logoUrl ?? ''} onChange={(value) => setDraft({ ...draft, logoUrl: value || undefined })} aspect="square" hint="Square PNG or JPEG; used in the storefront header." />
            <MediaField label="Cover photo" value={draft.cover} onChange={(value) => setDraft({ ...draft, cover: value })} aspect="video" hint="Wide image for the storefront hero." />
            <Field label="Tagline" value={draft.tagline} onChange={(value) => setDraft({ ...draft, tagline: value })} className="sm:col-span-2" />
            <TextArea label="Store description" value={draft.description} onChange={(value) => setDraft({ ...draft, description: value })} />
            <div className="grid gap-2">
              <Field label="Contact phone" value={draft.contact.phone} onChange={(value) => setDraft({ ...draft, contact: { ...draft.contact, phone: value } })} />
              <Field label="Contact email" value={draft.contact.email} onChange={(value) => setDraft({ ...draft, contact: { ...draft.contact, email: value } })} />
              <Field label="Address" value={draft.contact.address} onChange={(value) => setDraft({ ...draft, contact: { ...draft.contact, address: value } })} />
            </div>
            <Field label="Facebook URL" value={draft.socials.facebook} onChange={(value) => setDraft({ ...draft, socials: { ...draft.socials, facebook: value } })} />
            <Field label="Instagram URL" value={draft.socials.instagram} onChange={(value) => setDraft({ ...draft, socials: { ...draft.socials, instagram: value } })} />
            <Field label="WhatsApp URL" value={draft.socials.whatsapp} onChange={(value) => setDraft({ ...draft, socials: { ...draft.socials, whatsapp: value } })} />
            <Field label="Footer text" value={draft.footer} onChange={(value) => setDraft({ ...draft, footer: value })} />
            <Field label="SEO title" value={draft.seo.title} onChange={(value) => setDraft({ ...draft, seo: { ...draft.seo, title: value } })} />
            <TextArea label="SEO description" value={draft.seo.description} onChange={(value) => setDraft({ ...draft, seo: { ...draft.seo, description: value } })} />
          </div>
        </Panel>
        <div className="space-y-3">
          <Panel title="Appearance" subtitle="Theme access follows your plan">
            <div className="grid gap-2">
              <SelectField label="Theme" value={draft.themeId} onChange={(value) => {
                const theme = state.themes.find((t) => t.id === value)
                if (theme) setDraft({ ...draft, themeId: value, colors: theme.colors, typography: theme.typography })
              }} options={themes.map((t) => ({ value: t.id, label: `${t.name}${canUseTheme(state, reseller.userId, t.tier) ? '' : ` · ${t.tier} plan required`}` }))} />
              <div className="grid grid-cols-3 gap-2">
                <Field label="Primary" value={draft.colors.primary} onChange={(value) => setDraft({ ...draft, colors: { ...draft.colors, primary: value } })} />
                <Field label="Accent" value={draft.colors.accent} onChange={(value) => setDraft({ ...draft, colors: { ...draft.colors, accent: value } })} />
                <Field label="Surface" value={draft.colors.surface} onChange={(value) => setDraft({ ...draft, colors: { ...draft.colors, surface: value } })} />
              </div>
              <SelectField label="Typography" value={draft.typography} onChange={(value) => setDraft({ ...draft, typography: value as StoreType['typography'] })} options={[{ value: 'editorial', label: 'Editorial serif' }, { value: 'modern', label: 'Modern sans' }, { value: 'classic', label: 'Classic boutique' }]} />
              <div className="rounded-[8px] border border-line p-2.5" style={{ background: draft.colors.surface }}>
                <p className="font-display text-[18px]" style={{ color: draft.colors.accent }}>{draft.name || 'Your store'}</p>
                <p className="text-[10.5px]" style={{ color: draft.colors.primary }}>{draft.tagline || 'Live theme preview'}</p>
              </div>
            </div>
          </Panel>
          <Panel title="Publishing">
            <div className="space-y-2">
              <Toggle label="Published" hint="Only approved tenants can publish." checked={draft.published} onChange={(checked) => setDraft({ ...draft, published: checked })} />
              <div className="flex gap-2">
                <Button size="sm" onClick={() => save()}>Save changes</Button>
                <Button size="sm" variant="secondary" onClick={() => save(true)} disabled={draft.published}>Publish</Button>
                <Button size="sm" variant="ghost" onClick={() => save(false)} disabled={!draft.published}>Unpublish</Button>
              </div>
              {message && <p className="text-[11px] text-positive">{message}</p>}
              {error && <p className="text-[11px] text-[#8d3f27]">{error}</p>}
            </div>
          </Panel>
          <Panel title="Custom domain" subtitle={plan?.customDomain ? 'DNS verification is manual and reviewed by an admin' : 'Available on Pro and Premium'}>
            {plan?.customDomain ? (
              <>
                <div className="flex gap-2">
                  <Field label="Domain" value={domain} onChange={setDomain} placeholder="myshop.com" className="flex-1" />
                  <div className="flex items-end"><Button size="sm" onClick={addDomain}>Connect</Button></div>
                </div>
                {state.domains.filter((d) => d.storeId === store?.id).map((d) => (
                  <div key={d.id} className="mt-2 rounded-[7px] bg-surface-2/60 px-2 py-1.5 text-[10.5px]">
                    <span className="font-medium">{d.domain}</span> <Badge tone={statusTone(d.status)}>{d.status}</Badge>
                    <p className="mt-0.5 text-faint">TXT <code>{d.token}</code></p>
                  </div>
                ))}
              </>
            ) : <p className="text-[11px] leading-relaxed text-muted">Upgrade to connect a domain. Path-based store URLs work on every plan.</p>}
          </Panel>
        </div>
      </div>
      <Panel title="Homepage sections" subtitle="Drag sections to change their order. Gallery, video and promotion sections appear above the product grid.">
        <StoreBlocksEditor blocks={draft.blocks ?? []} onChange={(blocks) => setDraft({ ...draft, blocks })} slug={draft.slug} />
      </Panel>
      <Panel title="Navigation" subtitle="Each item points to a published landing page or the store home">
        <div className="space-y-2">
          {draft.nav.map((item, index) => (
            <div key={index} className="flex flex-wrap items-end gap-2">
              <Field label="Label" value={item.label} onChange={(value) => setDraft({ ...draft, nav: draft.nav.map((n, i) => i === index ? { ...n, label: value } : n) })} className="min-w-[130px] flex-1" />
              <SelectField label="Page" value={item.pageSlug} onChange={(value) => setDraft({ ...draft, nav: draft.nav.map((n, i) => i === index ? { ...n, pageSlug: value } : n) })} className="min-w-[150px]" options={[{ value: '', label: 'Store home' }, ...state.landingPages.filter((p) => p.resellerId === reseller.id).map((p) => ({ value: p.slug, label: p.title }))]} />
              <Button size="sm" variant="ghost" onClick={() => setDraft({ ...draft, nav: draft.nav.filter((_, i) => i !== index) })}>Remove</Button>
            </div>
          ))}
          <Button size="sm" variant="secondary" onClick={() => setDraft({ ...draft, nav: [...draft.nav, { label: 'New link', pageSlug: '' }] })}><Plus className="size-3.5" /> Add link</Button>
        </div>
      </Panel>
    </div>
  )
}

function ResellerProducts() {
  const { state, actions } = useSaas()
  const reseller = useMyReseller()
  const store = useMyStore()
  const [adding, setAdding] = useState(false)
  const [productId, setProductId] = useState('')
  const [price, setPrice] = useState('')
  const [editing, setEditing] = useState<ResellerProduct | null>(null)
  const [editPrice, setEditPrice] = useState('')
  const [error, setError] = useState('')
  const plan = state.plans.find((p) => p.id === reseller?.planId)
  if (!reseller || !store) return null
  const listings = state.resellerProducts.filter((rp) => rp.resellerId === reseller.id)
  const available = state.products.filter((p) => p.active && p.resaleEnabled)
  const selected = available.find((p) => p.id === productId)
  const base = selected ? selected.basePrice + Math.round((selected.basePrice * resolveMarkupPercent(state, selected, reseller.id)) / 100) : 0
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Listings" value={`${listings.length} / ${plan?.productLimit ?? 0}`} note="Plan product limit" />
        <Stat label="Active" value={listings.filter((l) => l.active).length} />
        <Stat label="Clicks" value={listings.reduce((s, l) => s + l.clicks, 0)} note="Tracked store link visits" />
        <Stat label="Orders" value={listings.reduce((s, l) => s + l.ordersCount, 0)} />
      </div>
      <Panel
        title="My listings"
        subtitle="The supplier owns master stock; your listing references that product"
        action={<Button size="sm" onClick={() => { setAdding(true); setError('') }}><Plus className="size-3.5" /> Add product</Button>}
      >
        {listings.length === 0 ? <Empty title="No products in your store" body="Add an authorised product to start selling." /> : (
          <Table head={['Product', 'Your price', 'Base cost', 'Profit / unit', 'Clicks', 'Status', '']}>
            {listings.map((listing) => {
              const product = state.products.find((p) => p.id === listing.productId)
              if (!product) return null
              const markup = resolveMarkupPercent(state, product, reseller.id)
              const basePrice = product.basePrice + Math.round((product.basePrice * markup) / 100)
              return (
                <tr key={listing.id}>
                  <td className="px-2 py-2"><div className="flex items-center gap-2"><img src={product.image} alt="" className="size-9 rounded-[6px] object-cover" /><span className="font-medium">{product.name.en}</span></div></td>
                  <td className="px-2 py-2"><Money value={listing.sellingPrice} /></td>
                  <td className="px-2 py-2"><Money value={basePrice} /></td>
                  <td className="px-2 py-2"><Money value={listing.sellingPrice - basePrice - product.fixedFee} className="text-positive" /></td>
                  <td className="px-2 py-2 tabular-nums">{listing.clicks}</td>
                  <td className="px-2 py-2"><Badge tone={listing.active ? 'good' : 'neutral'}>{listing.active ? 'active' : 'paused'}</Badge></td>
                  <td className="px-2 py-2">
                    <div className="flex flex-wrap gap-1">
                      <Button size="sm" variant="ghost" onClick={() => { setEditing(listing); setEditPrice(String(taka(listing.sellingPrice))) }}>Edit</Button>
                      <ShareLink path={`/s/${store.slug}?product=${product.id}`} label="Link" />
                      <Button size="sm" variant="secondary" onClick={() => actions.updateListing(listing.id, listing.sellingPrice, !listing.active)}>{listing.active ? 'Pause' : 'Resume'}</Button>
                      <Button size="sm" variant="danger" onClick={() => actions.removeListing(listing.id)}>Remove</Button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </Table>
        )}
      </Panel>
      <Panel title="Reseller Product Center" subtitle="Only active products approved for resale appear here">
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {available.filter((p) => !listings.some((l) => l.productId === p.id)).map((product) => (
            <div key={product.id} className="flex gap-2 rounded-[10px] border border-line bg-surface p-2">
              <img src={product.image} alt="" className="size-14 rounded-[7px] object-cover" />
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium">{product.name.en}</p>
                <p className="text-[10px] text-faint">Base <Money value={product.basePrice} /> · {product.stock} in stock</p>
                <Button size="sm" variant="ghost" className="mt-1 h-7 px-0" onClick={() => { setAdding(true); setProductId(product.id); setPrice(String(taka(product.basePrice + Math.round(product.basePrice * resolveMarkupPercent(state, product, reseller.id) / 100)))) }}>Add to store →</Button>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add product to my store">
        <div className="space-y-3">
          <SelectField label="Authorised product" value={productId} onChange={(value) => {
            setProductId(value)
            const p = available.find((item) => item.id === value)
            if (p) setPrice(String(taka(p.basePrice + Math.round((p.basePrice * resolveMarkupPercent(state, p, reseller.id)) / 100))))
          }} options={[{ value: '', label: 'Choose a product' }, ...available.map((p) => ({ value: p.id, label: p.name.en }))]} />
          {selected && (
            <div className="rounded-[8px] bg-surface-2/60 p-2.5 text-[11px]">
              <p>Supplier base <Money value={selected.basePrice} /> · markup {resolveMarkupPercent(state, selected, reseller.id)}% · reseller base <Money value={base} /></p>
              {selected.minSellingPrice && <p>Minimum selling <Money value={selected.minSellingPrice} /></p>}
              {selected.maxSellingPrice && <p>Maximum selling <Money value={selected.maxSellingPrice} /></p>}
            </div>
          )}
          <Field label="Your selling price (BDT)" type="number" value={price} onChange={setPrice} />
          {error && <p className="text-[11px] text-[#8d3f27]">{error}</p>}
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setAdding(false)}>Cancel</Button><Button disabled={!selected} onClick={() => {
            setError('')
            try { actions.addListing(productId, bdt(Number(price))); setAdding(false); setProductId(''); setPrice('') }
            catch (err) { setError(err instanceof Error ? err.message : 'Could not add product') }
          }}>Add listing</Button></div>
        </div>
      </Modal>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Update selling price">
        {editing && (
          <div className="space-y-3">
            <Field label="Selling price (BDT)" type="number" value={editPrice} onChange={setEditPrice} />
            {error && <p className="text-[11px] text-[#8d3f27]">{error}</p>}
            <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={() => {
              setError('')
              try { actions.updateListing(editing.id, bdt(Number(editPrice))); setEditing(null) }
              catch (err) { setError(err instanceof Error ? err.message : 'Update failed') }
            }}>Save price</Button></div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function ResellerOrders() {
  const { state } = useSaas()
  const reseller = useMyReseller()
  const [selected, setSelected] = useState('')
  if (!reseller) return null
  const orders = state.orders.filter((o) => o.resellerId === reseller.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const active = orders.find((o) => o.id === selected) ?? orders[0]
  return (
    <div className="space-y-3">
      <Panel title="Orders through my store" subtitle="Every order has one reseller attribution and one supplier per product">
        {orders.length === 0 ? <Empty title="No orders yet" body="Share your store link to receive your first COD order." /> : (
          <Table head={['Order', 'Customer', 'Total', 'Profit', 'Status', 'Payment', '']}>
            {orders.map((order) => (
              <tr key={order.id} className={active?.id === order.id ? 'bg-accent-soft/40' : ''}>
                <td className="px-2 py-2 font-medium">{order.number}<span className="block text-[10px] text-faint">{new Date(order.createdAt).toLocaleDateString()}</span></td>
                <td className="px-2 py-2">{order.customerName}</td>
                <td className="px-2 py-2"><Money value={order.total} /></td>
                <td className="px-2 py-2"><Money value={orderProfit(order)} className="text-positive" /></td>
                <td className="px-2 py-2"><Badge tone={statusTone(order.status)}>{order.status.replaceAll('_', ' ')}</Badge></td>
                <td className="px-2 py-2"><Badge tone={statusTone(order.paymentStatus)}>{order.paymentStatus.replaceAll('_', ' ')}</Badge></td>
                <td className="px-2 py-2"><Button size="sm" variant="ghost" onClick={() => setSelected(order.id)}>Open</Button></td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
      {active && <OrderDetail orderId={active.id} view="reseller" />}
    </div>
  )
}

function ReferralPanel() {
  const { state } = useSaas()
  const reseller = useMyReseller()
  if (!reseller) return null
  const referred = state.resellers.filter((r) => r.referrerId === reseller.id)
  const earnings = state.referralEarnings.filter((r) => r.referrerId === reseller.id)
  const available = earnings.filter((e) => e.status === 'available').reduce((s, e) => s + e.amount, 0)
  const pending = earnings.filter((e) => e.status === 'pending').reduce((s, e) => s + e.amount, 0)
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Referral rate" value={`${state.settings.referralEnabled ? state.settings.referralPercent : 0}%`} note="Of eligible realised profit" />
        <Stat label="Referred resellers" value={referred.length} />
        <Stat label="Earned" value={<Money value={available + pending} />} note="Net of reversals" />
        <Stat label="Available" value={<Money value={available} />} tone="positive" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Your referral link" subtitle="Rewards are calculated only after a referred order is delivered, paid and settled">
          <div className="space-y-2">
            <div className="rounded-[8px] border border-line bg-surface-2/50 p-2.5 text-[11px]">
              <p className="text-faint">Code</p><p className="font-mono text-[15px] font-semibold">{reseller.referralCode}</p>
            </div>
            <ShareLink path={`/join?ref=${reseller.referralCode}`} label="Copy referral URL" />
            <p className="text-[10.5px] leading-relaxed text-muted">Rewards are never based on gross order value, never paid on cancelled/returned/refunded orders, and self-referrals or duplicate referrals are rejected.</p>
          </div>
        </Panel>
        <Panel title="Referred resellers">
          {referred.length === 0 ? <Empty title="No referrals yet" body="Share your link with another reseller." /> : (
            <Table head={['Store', 'Status', 'Joined']}>
              {referred.map((r) => <tr key={r.id}><td className="px-2 py-2">{r.storeName}</td><td className="px-2 py-2"><Badge tone={statusTone(r.status)}>{r.status}</Badge></td><td className="px-2 py-2 text-faint">{new Date(r.createdAt).toLocaleDateString()}</td></tr>)}
            </Table>
          )}
        </Panel>
      </div>
      <Panel title="Referral transactions" subtitle="Each row is an immutable reward record tied to a settled order">
        {earnings.length === 0 ? <Empty title="No referral earnings" body="Rewards appear after an eligible referred order settles." /> : (
          <Table head={['Order', 'Eligible profit', 'Rate', 'Reward', 'Status']}>
            {earnings.map((earning) => (
              <tr key={earning.id}>
                <td className="px-2 py-2">{state.orders.find((o) => o.id === earning.orderId)?.number ?? '—'}</td>
                <td className="px-2 py-2"><Money value={earning.eligibleProfit} /></td>
                <td className="px-2 py-2">{earning.rate}%</td>
                <td className="px-2 py-2"><Money value={earning.amount} /></td>
                <td className="px-2 py-2"><Badge tone={statusTone(earning.status)}>{earning.status}</Badge></td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  )
}

function LandingPanel() {
  const { state, actions } = useSaas()
  const reseller = useMyReseller()
  const store = useMyStore()
  const [creating, setCreating] = useState(false)
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [template, setTemplate] = useState('story')
  const [draft, setDraft] = useState<LandingPage | null>(null)
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const [error, setError] = useState('')
  const plan = state.plans.find((p) => p.id === reseller?.planId)
  if (!reseller || !store) return null
  const pages = state.landingPages.filter((p) => p.resellerId === reseller.id)
  const openPage = (id: string) => {
    const page = pages.find((p) => p.id === id)
    setDraft(page ? structuredClone(page) : null)
    setError('')
  }
  return (
    <div className="space-y-3">
      <Panel
        title="Landing pages"
        subtitle={`${pages.length} of ${plan?.landingPageLimit ?? 0} pages used · reusable content blocks only, never raw scripts`}
        action={<Button size="sm" onClick={() => { setCreating(true); setError('') }}><Plus className="size-3.5" /> New page</Button>}
      >
        {pages.length === 0 ? <Empty title="No landing pages" body="Build a focused campaign page for a product or collection." /> : (
          <Table head={['Page', 'Template', 'Blocks', 'Status', 'Share', '']}>
            {pages.map((page) => (
              <tr key={page.id}>
                <td className="px-2 py-2 font-medium">{page.title}<span className="block text-[10px] text-faint">/s/{store.slug}/p/{page.slug}</span></td>
                <td className="px-2 py-2">{page.template}</td>
                <td className="px-2 py-2">{page.blocks.length}</td>
                <td className="px-2 py-2"><Badge tone={page.published ? 'good' : 'neutral'}>{page.published ? 'live' : 'draft'}</Badge></td>
                <td className="px-2 py-2"><ShareLink path={`/s/${store.slug}/p/${page.slug}`} label="Copy" /></td>
                <td className="px-2 py-2"><Button size="sm" variant="ghost" onClick={() => openPage(page.id)}>Edit</Button></td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      {draft && (
        <Panel
          title={`Editing: ${draft.title}`}
          action={<div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => setDevice(device === 'desktop' ? 'mobile' : 'desktop')}>{device === 'desktop' ? 'Mobile preview' : 'Desktop preview'}</Button><Button size="sm" onClick={() => { actions.saveLanding(draft); setDraft(structuredClone(draft)); setError('') }}>Save</Button><Button size="sm" variant={draft.published ? 'secondary' : 'primary'} onClick={() => { const next = { ...draft, published: !draft.published }; actions.saveLanding(next); setDraft(next) }}>{draft.published ? 'Unpublish' : 'Publish'}</Button></div>}
        >
          <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
            <div className="space-y-2">
              {draft.blocks.map((block, index) => (
                <div key={block.id} className="rounded-[9px] border border-line bg-surface p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge>{block.type}</Badge>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" disabled={index === 0} onClick={() => setDraft({ ...draft, blocks: move(draft.blocks, index, -1) })}>↑</Button>
                      <Button size="sm" variant="ghost" disabled={index === draft.blocks.length - 1} onClick={() => setDraft({ ...draft, blocks: move(draft.blocks, index, 1) })}>↓</Button>
                      <Button size="sm" variant="danger" onClick={() => setDraft({ ...draft, blocks: draft.blocks.filter((b) => b.id !== block.id) })}>×</Button>
                    </div>
                  </div>
                  <div className="mt-2 grid gap-2">
                    {Object.entries(block.content).map(([key, value]) => (
                      <Field key={key} label={key.replaceAll('_', ' ')} value={value} onChange={(next) => setDraft({ ...draft, blocks: draft.blocks.map((b) => b.id === block.id ? { ...b, content: { ...b.content, [key]: next } } : b) })} />
                    ))}
                  </div>
                </div>
              ))}
              <SelectField label="Add content block" value="" onChange={(type) => {
                if (!type) return
                const defaults: Record<string, Record<string, string>> = {
                  heading: { text: 'A clear section heading' }, text: { body: 'Write a short, specific paragraph.' },
                  image: { image: '/images/market/panjabi.jpg', alt: 'Product image' }, cta: { label: 'Shop now', url: `/s/${store.slug}` },
                  testimonial: { quote: 'A customer quote.', author: 'Customer name' }, spacer: {},
                  hero: { heading: 'A strong promise', subheading: 'One sentence of support.', image: '/images/market/panjabi.jpg' },
                  product: { product_id: state.resellerProducts.find((rp) => rp.resellerId === reseller.id)?.productId ?? '' },
                }
                setDraft({ ...draft, blocks: [...draft.blocks, { id: uid('blk'), type: type as LandingPage['blocks'][number]['type'], content: defaults[type] ?? {} }] })
              }} options={[{ value: '', label: 'Choose block…' }, ...['hero', 'heading', 'text', 'image', 'product', 'cta', 'testimonial', 'spacer'].map((t) => ({ value: t, label: t }))]} />
              {error && <p className="text-[11px] text-[#8d3f27]">{error}</p>}
            </div>
            <div>
              <p className="mb-1.5 text-[10px] uppercase tracking-[0.1em] text-faint">Preview · {device}</p>
              <div className="mx-auto overflow-hidden rounded-[8px] border border-line bg-white" style={{ maxWidth: device === 'mobile' ? 300 : '100%', background: store.colors.surface }}>
                <LandingPreview page={draft} store={store} />
              </div>
            </div>
          </div>
        </Panel>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title="New landing page">
        <div className="space-y-3">
          <Field label="Page title" value={title} onChange={setTitle} />
          <Field label="Slug" value={slug} onChange={(value) => setSlug(value.toLowerCase().replace(/[^a-z0-9-]/g, ''))} hint={`/s/${store.slug}/p/${slug || 'slug'}`} />
          <SelectField label="Template" value={template} onChange={setTemplate} options={['story', 'product', 'collection', 'blank'].map((t) => ({ value: t, label: t }))} />
          {error && <p className="text-[11px] text-[#8d3f27]">{error}</p>}
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setCreating(false)}>Cancel</Button><Button onClick={() => {
            setError('')
            try {
              const page = actions.createLanding(title, slug, template)
              setCreating(false); setTitle(''); setSlug(''); setDraft(structuredClone(page))
            } catch (err) { setError(err instanceof Error ? err.message : 'Could not create page') }
          }}>Create page</Button></div>
        </div>
      </Modal>
    </div>
  )
}

function move<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta
  if (target < 0 || target >= list.length) return list
  const copy = [...list]
  const [item] = copy.splice(index, 1)
  copy.splice(target, 0, item)
  return copy
}

function LandingPreview({ page, store }: { page: LandingPage; store: StoreType }) {
  return (
    <div className="text-[9px] leading-relaxed" style={{ color: store.colors.accent }}>
      <div className="flex items-center justify-between border-b px-2 py-1.5" style={{ borderColor: 'rgba(0,0,0,.1)' }}><span className="font-semibold">{store.logoText}</span><span className="text-[7px]">{store.name}</span></div>
      {page.blocks.map((block) => {
        if (block.type === 'hero') return <div key={block.id} className="p-3" style={{ background: store.colors.primary, color: '#fff' }}><p className="text-[15px] leading-tight">{block.content.heading}</p><p className="mt-1 text-[8px] opacity-80">{block.content.subheading}</p></div>
        if (block.type === 'heading') return <p key={block.id} className="px-3 pt-2 text-[12px] font-semibold">{block.content.text}</p>
        if (block.type === 'text') return <p key={block.id} className="px-3 pt-2 text-[8px] opacity-80">{block.content.body}</p>
        if (block.type === 'image') return <img key={block.id} src={block.content.image} alt={block.content.alt ?? ''} className="mt-2 h-24 w-full object-cover" />
        if (block.type === 'cta') return <div key={block.id} className="p-3"><span className="inline-block rounded-full px-2 py-1 text-[7px] text-white" style={{ background: store.colors.primary }}>{block.content.label}</span></div>
        if (block.type === 'testimonial') return <div key={block.id} className="m-2 rounded border p-2 text-[8px] italic">“{block.content.quote}”<span className="mt-1 block not-italic opacity-60">— {block.content.author}</span></div>
        if (block.type === 'product') return <div key={block.id} className="m-2 rounded border p-2 text-[8px]">Product block · {block.content.product_id.slice(0, 10)}…</div>
        return <div key={block.id} className="h-3" />
      })}
    </div>
  )
}

function AdsPanel() {
  const { state, actions } = useSaas()
  const reseller = useMyReseller()
  const store = useMyStore()
  const plan = state.plans.find((p) => p.id === reseller?.planId)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<{ title: string; image: string; targetUrl: string; placement: Ad['placement']; startsAt: string; endsAt: string }>({ title: '', image: '/images/market/earbuds.jpg', targetUrl: '/shop', placement: 'store_banner', startsAt: new Date().toISOString().slice(0, 10), endsAt: new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10) })
  const [error, setError] = useState('')
  if (!reseller || !store) return null
  const ads = state.ads.filter((a) => a.resellerId === reseller.id)
  return (
    <div className="space-y-3">
      <Panel title="Advertising tools" subtitle="Campaigns do not serve until approved. No impressions or revenue are guaranteed." action={<Button size="sm" disabled={!plan?.adsEnabled} onClick={() => { setOpen(true); setError('') }}><Plus className="size-3.5" /> New campaign</Button>}>
        {!plan?.adsEnabled && <div className="mb-3 rounded-[8px] border border-[#e5d5b8] bg-[#f7edd8] px-3 py-2 text-[11px] text-[#6f5521]">Advertising is not included in {plan?.name ?? 'your plan'}. Upgrade to submit campaigns.</div>}
        {ads.length === 0 ? <Empty title="No campaigns" body="Create a banner for an approved placement. An admin reviews every campaign." /> : (
          <div className="space-y-2">
            {ads.map((ad) => (
              <div key={ad.id} className="rounded-[10px] border border-line bg-surface p-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[12.5px] font-medium">{ad.title} <Badge tone={statusTone(ad.status)}>{ad.status}</Badge></p>
                    <p className="text-[10.5px] text-faint">{ad.placement.replaceAll('_', ' ')} · {new Date(ad.startsAt).toLocaleDateString()} → {new Date(ad.endsAt).toLocaleDateString()}</p>
                  </div>
                  {ad.status === 'active' && <ShareLink path={ad.targetUrl} label="Campaign link" />}
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1.5 text-[10px]">
                  <div className="rounded-[6px] bg-surface-2/60 px-2 py-1"><p className="text-faint">Impressions</p><p className="font-semibold">{ad.impressions}</p></div>
                  <div className="rounded-[6px] bg-surface-2/60 px-2 py-1"><p className="text-faint">Clicks</p><p className="font-semibold">{ad.clicks}</p></div>
                  <div className="rounded-[6px] bg-surface-2/60 px-2 py-1"><p className="text-faint">Conversions</p><p className="font-semibold">{ad.conversions}</p></div>
                </div>
                {ad.reviewNote && <p className="mt-1.5 text-[10.5px] text-muted">Admin note: {ad.reviewNote}</p>}
              </div>
            ))}
          </div>
        )}
      </Panel>
      <Panel title="Campaign links" subtitle="Tracked placements; clicks and orders are attributed to your tenant store">
        <p className="text-[11px] leading-relaxed text-muted">A campaign can point to your store or any published landing page. Every campaign requires platform approval and uses the dates you set. If a placement has no inventory, it is not shown.</p>
      </Panel>

      <Modal open={open} onClose={() => setOpen(false)} title="New campaign">
        <div className="space-y-3">
          <Field label="Title" value={form.title} onChange={(value) => setForm({ ...form, title: value })} />
          <MediaField label="Banner image" value={form.image} onChange={(value) => setForm({ ...form, image: value })} aspect="video" />
          <Field label="Target URL" value={form.targetUrl} onChange={(value) => setForm({ ...form, targetUrl: value })} placeholder={`/s/${store.slug}`} />
          <SelectField label="Placement" value={form.placement} onChange={(value) => setForm({ ...form, placement: value as Ad['placement'] })} options={[{ value: 'store_banner', label: 'My store banner' }, { value: 'landing_inline', label: 'Landing page inline' }, { value: 'marketplace_strip', label: 'Marketplace strip' }, { value: 'home_hero', label: 'Home hero' }]} />
          <div className="grid grid-cols-2 gap-2">
            <Field label="Starts" type="date" value={form.startsAt} onChange={(value) => setForm({ ...form, startsAt: value })} />
            <Field label="Ends" type="date" value={form.endsAt} onChange={(value) => setForm({ ...form, endsAt: value })} />
          </div>
          {error && <p className="text-[11px] text-[#8d3f27]">{error}</p>}
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => {
            setError('')
            try {
              actions.saveAd({ id: uid('ad'), resellerId: reseller.id, title: form.title, image: form.image, targetUrl: form.targetUrl, placement: form.placement, status: 'pending', startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString(), impressions: 0, clicks: 0, conversions: 0 })
              setOpen(false)
            } catch (err) { setError(err instanceof Error ? err.message : 'Could not save') }
          }}>Submit for review</Button></div>
        </div>
      </Modal>
    </div>
  )
}

function TrainingPanel() {
  const { state, actions, session, plan } = useSaas()
  const rank = { free: 0, pro: 1, premium: 2 } as const
  const allowed = plan?.trainingLevel ?? 'free'
  const completed = state.progress[session.userId] ?? []
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Lessons complete" value={`${completed.length}`} />
        <Stat label="Plan access" value={allowed} note="Set by subscription" />
        <Stat label="Courses" value={state.courses.filter((c) => rank[c.accessLevel] <= rank[allowed]).length} />
        <Stat label="Certificates" value="Not issued" note="No fake completion certificates" />
      </div>
      {state.courses.map((course) => {
        const locked = rank[course.accessLevel] > rank[allowed]
        return (
          <Panel key={course.id} title={course.title} subtitle={course.description} action={<Badge tone={locked ? 'warn' : 'good'}>{locked ? `${course.accessLevel} plan` : course.accessLevel}</Badge>}>
            {locked ? <div className="rounded-[8px] bg-surface-2/60 px-3 py-3 text-[11.5px] text-muted">Upgrade your plan to unlock this course. Access is enforced by the database, not only this button.</div> : (
              <div className="grid gap-3 md:grid-cols-2">
                {course.lessons.map((lesson) => {
                  const video = youtubeId(lesson.youtubeUrl)
                  const done = completed.includes(lesson.id)
                  return (
                    <div key={lesson.id} className="overflow-hidden rounded-[10px] border border-line bg-surface">
                      {video ? <iframe title={lesson.title} className="aspect-video w-full" src={`https://www.youtube-nocookie.com/embed/${video}`} allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /> : <div className="grid aspect-video place-items-center bg-surface-2 text-[11px] text-muted">Video unavailable</div>}
                      <div className="p-3">
                        <p className="text-[12px] font-medium">{lesson.title} {done && <Badge tone="good">done</Badge>}</p>
                        <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{lesson.description}</p>
                        <div className="mt-2 flex gap-1">
                          <Button size="sm" variant={done ? 'secondary' : 'primary'} onClick={() => actions.trackLesson(lesson.id, !done)}>{done ? 'Mark incomplete' : 'Mark complete'}</Button>
                          <a href={lesson.youtubeUrl} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-line px-2.5 text-[11px]">YouTube ↗</a>
                        </div>
                      </div>
                    </div>
                  )
                })}
                {course.lessons.length === 0 && <p className="text-[11px] text-muted">No lessons have been published yet.</p>}
              </div>
            )}
          </Panel>
        )
      })}
    </div>
  )
}

function ResellerSupport() {
  const { state, actions, session } = useSaas()
  const [selectedId, setSelectedId] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ subject: '', category: 'orders', priority: 'normal', body: '' })
  const [reply, setReply] = useState('')
  const [error, setError] = useState('')
  const mine = state.tickets.filter((t) => t.userId === session.userId)
  const ticket = mine.find((t) => t.id === selectedId) ?? mine[0]
  return (
    <div className="space-y-3">
      <div className="flex justify-end"><Button size="sm" onClick={() => setOpen(true)}><Plus className="size-3.5" /> New ticket</Button></div>
      <div className="grid gap-3 lg:grid-cols-[280px_1fr]">
        <Panel title="My tickets">
          {mine.length === 0 ? <Empty title="No tickets" body="Open a private request for orders, payouts or stores." /> : (
            <div className="space-y-1.5">
              {mine.map((t) => (
                <button key={t.id} type="button" onClick={() => setSelectedId(t.id)} className={`w-full rounded-[8px] border p-2 text-left ${ticket?.id === t.id ? 'border-accent bg-accent-soft/40' : 'border-line bg-surface'}`}>
                  <p className="text-[12px] font-medium">{t.subject}</p>
                  <p className="mt-0.5 text-[10px] text-faint">{t.status} · {t.priority}</p>
                </button>
              ))}
            </div>
          )}
        </Panel>
        {ticket ? (
          <Panel title={ticket.subject} subtitle={`${ticket.category} · opened ${new Date(ticket.createdAt).toLocaleDateString()}`} action={<Badge tone={statusTone(ticket.status)}>{ticket.status}</Badge>}>
            <div className="max-h-[320px] space-y-2 overflow-y-auto">
              {ticket.messages.filter((m) => !m.internal).map((message) => (
                <div key={message.id} className={`rounded-[9px] p-2.5 text-[12px] ${message.senderId === 'u_admin' || ['admin', 'super_admin', 'staff'].includes(message.senderRole) ? 'ml-6 bg-accent-soft/50' : 'mr-6 bg-surface-2/60'}`}>
                  <p className="text-[10px] text-faint">{message.senderRole} · {new Date(message.at).toLocaleString()}</p>
                  <p className="mt-1 leading-relaxed">{message.body}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-end gap-2 border-t border-line pt-3">
              <Field label="Reply" value={reply} onChange={setReply} className="flex-1" />
              <Button size="sm" onClick={() => { actions.replyTicket(ticket.id, reply); setReply('') }}>Send</Button>
            </div>
          </Panel>
        ) : <Panel><Empty title="Select a ticket" body="Your private messages appear here." /></Panel>}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="New support ticket">
        <div className="space-y-3">
          <Field label="Subject" value={form.subject} onChange={(value) => setForm({ ...form, subject: value })} />
          <div className="grid grid-cols-2 gap-2">
            <SelectField label="Category" value={form.category} onChange={(value) => setForm({ ...form, category: value })} options={['orders', 'payouts', 'store', 'billing', 'general'].map((c) => ({ value: c, label: c }))} />
            <SelectField label="Priority" value={form.priority} onChange={(value) => setForm({ ...form, priority: value })} options={['low', 'normal', 'high', 'urgent'].map((p) => ({ value: p, label: p }))} />
          </div>
          <TextArea label="Message" value={form.body} onChange={(value) => setForm({ ...form, body: value })} rows={4} />
          {error && <p className="text-[11px] text-[#8d3f27]">{error}</p>}
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => {
            setError('')
            try { const t = actions.createTicket({ ...form, priority: form.priority as 'low' | 'normal' | 'high' | 'urgent' }); setOpen(false); setSelectedId(t.id); setForm({ subject: '', category: 'orders', priority: 'normal', body: '' }) }
            catch (err) { setError(err instanceof Error ? err.message : 'Could not create ticket') }
          }}>Open ticket</Button></div>
        </div>
      </Modal>
    </div>
  )
}

function PlanPanel() {
  const { state, session, actions } = useSaas()
  const reseller = useMyReseller()
  const [upgrade, setUpgrade] = useState<string | null>(null)
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('monthly')
  const [reference, setReference] = useState('')
  const [error, setError] = useState('')
  if (!reseller) return null
  const subscription = state.subscriptions
    .filter((s) => s.userId === session.userId && ['active', 'trialing', 'pending_payment'].includes(s.status))
    .sort((a, b) => (b.startedAt ?? '').localeCompare(a.startedAt ?? ''))[0]
  const plan = activePlan(state, session.userId)
  const listings = state.resellerProducts.filter((rp) => rp.resellerId === reseller.id && rp.active).length
  const pages = state.landingPages.filter((p) => p.resellerId === reseller.id).length
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Current plan" value={plan?.name ?? 'None'} note={subscription?.status.replaceAll('_', ' ') ?? 'Choose a plan'} />
        <Stat label="Renews" value={subscription?.endsAt ? new Date(subscription.endsAt).toLocaleDateString() : '—'} />
        <Stat label="Products used" value={`${listings} / ${plan?.productLimit ?? 0}`} />
        <Stat label="Landing pages" value={`${pages} / ${plan?.landingPageLimit ?? 0}`} />
      </div>
      <Panel title="Plans" subtitle="Customers never need a subscription. Seller and reseller plans are independent.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {state.plans.filter((p) => p.active && !p.archived && p.audience !== 'seller').map((item) => (
            <PlanCard key={item.id} plan={item} current={item.id === plan?.id} onSelect={() => { setUpgrade(item.id); setError('') }} actionLabel="Request upgrade" />
          ))}
        </div>
      </Panel>
      {subscription && ['active', 'trialing', 'pending_payment'].includes(subscription.status) && (
        <div className="flex items-center justify-between gap-2 rounded-[10px] border border-line bg-surface px-3 py-2.5">
          <p className="text-[11px] text-muted">Cancelling ends plan access immediately. Your store, products and order history remain, but new orders and paid features stop until you resubscribe.</p>
          <Button size="sm" variant="danger" onClick={() => actions.cancelSubscription()}>Cancel subscription</Button>
        </div>
      )}
      <Panel title="Billing history" subtitle="Activation requires verified payment by an admin">
        <Table head={['Plan', 'Cycle', 'Price', 'Status', 'Started', 'Ends']}>
          {state.subscriptions.filter((s) => s.userId === session.userId).map((sub) => (
            <tr key={sub.id}>
              <td className="px-2 py-2">{state.plans.find((p) => p.id === sub.planId)?.name}</td>
              <td className="px-2 py-2">{sub.cycle}</td>
              <td className="px-2 py-2"><Money value={sub.price} /></td>
              <td className="px-2 py-2"><Badge tone={statusTone(sub.status)}>{sub.status.replaceAll('_', ' ')}</Badge></td>
              <td className="px-2 py-2 text-faint">{sub.startedAt ? new Date(sub.startedAt).toLocaleDateString() : '—'}</td>
              <td className="px-2 py-2 text-faint">{sub.endsAt ? new Date(sub.endsAt).toLocaleDateString() : '—'}</td>
            </tr>
          ))}
        </Table>
      </Panel>
      <Modal open={Boolean(upgrade)} onClose={() => setUpgrade(null)} title="Request a plan change">
        {upgrade && (
          <div className="space-y-3">
            <div className="rounded-[8px] bg-surface-2/60 p-2.5 text-[11.5px]">
              <p className="font-medium">{state.plans.find((p) => p.id === upgrade)?.name}</p>
              <p className="text-muted">Pay through the platform's configured channel, then submit the verified reference. No plan activates automatically.</p>
            </div>
            <SelectField label="Billing cycle" value={cycle} onChange={(value) => setCycle(value as 'monthly' | 'yearly')} options={[{ value: 'monthly', label: 'Monthly' }, { value: 'yearly', label: 'Yearly' }]} />
            <Field label="Payment reference" value={reference} onChange={setReference} placeholder="bKash / bank transaction ID" />
            {error && <p className="text-[11px] text-[#8d3f27]">{error}</p>}
            <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setUpgrade(null)}>Cancel</Button><Button onClick={() => {
              setError('')
              try { actions.requestSubscription(upgrade, cycle, reference); setUpgrade(null); setReference('') }
              catch (err) { setError(err instanceof Error ? err.message : 'Request failed') }
            }}>Submit for verification</Button></div>
          </div>
        )}
      </Modal>
    </div>
  )
}

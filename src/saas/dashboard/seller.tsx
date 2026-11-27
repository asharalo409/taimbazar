import {
  Banknote, Images, LayoutDashboard, Package, ShoppingBag, Store, UserRound,
} from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'

import { useMySeller, useSaas } from '../context'
import { bdt, taka, uid, youtubeId, type Order, type Product } from '../engine'
import { MediaField, MediaGalleryEditor, MediaManager } from '../MediaManager'
import { YouTubeEmbed } from '../MediaImage'
import {
  Badge, BarChart, Button, DashShell, Empty, Field, Modal, Money, Panel, SelectField,
  Stat, Table, Toggle, statusTone,
} from '../ui'
import { AccessDenied, OrderDetail, ShareLink } from './shared'

const nav = [
  { key: 'overview', label: 'Overview', href: '/seller', icon: LayoutDashboard },
  { key: 'products', label: 'Products', href: '/seller/products', icon: Package },
  { key: 'media', label: 'Media library', href: '/seller/media', icon: Images },
  { key: 'orders', label: 'Orders', href: '/seller/orders', icon: ShoppingBag },
  { key: 'payouts', label: 'Earnings & payouts', href: '/seller/payouts', icon: Banknote },
  { key: 'profile', label: 'Business profile', href: '/seller/profile', icon: UserRound },
]

const titles: Record<string, [string, string]> = {
  overview: ['Supplier overview', 'Your catalogue, orders and payable balance'],
  products: ['Product catalogue', 'Master stock, pricing, media and reseller distribution'],
  media: ['Product media', 'Upload images, galleries and product demonstration videos'],
  orders: ['Supplier orders', 'Confirm stock, dispatch and track courier status'],
  payouts: ['Earnings & payouts', 'Pending and available supplier balances'],
  profile: ['Business profile', 'Verification, contact and payout details'],
}

export function SellerDashboard() {
  const { section = 'overview' } = useParams()
  const { session } = useSaas()
  const seller = useMySeller()
  const [title, subtitle] = titles[section] ?? titles.overview

  if (!seller) return <AccessDenied workspace="supplier" allowed="seller" />

  return (
    <DashShell role={session.role} roleLabel="Seller workspace" nav={nav} active={section} title={title} subtitle={subtitle}>
      {section !== 'profile' && seller.status !== 'approved' && (
        <div className="mb-3 rounded-[10px] border border-[#e5d5b8] bg-[#f7edd8] px-3 py-2 text-[11.5px] text-[#6f5521]">
          <strong>Application {seller.status}.</strong> Product publishing and order operations unlock after admin approval. You can prepare your profile now.
        </div>
      )}
      {section === 'overview' && <SellerOverview sellerId={seller.id} />}
      {section === 'products' && <SellerProducts sellerId={seller.id} approved={seller.status === 'approved'} />}
      {section === 'media' && <MediaManager role="seller" />}
      {section === 'orders' && <SellerOrders sellerId={seller.id} />}
      {section === 'payouts' && <SellerPayouts sellerId={seller.id} />}
      {section === 'profile' && <SellerProfile sellerId={seller.id} />}
      {!titles[section] && <Empty title="Section not found" body="Choose a section from the dashboard navigation." />}
    </DashShell>
  )
}

function useSellerOrders(sellerId: string): Order[] {
  const { state } = useSaas()
  return state.orders.filter((order) => order.sellerIds.includes(sellerId))
}

function SellerOverview({ sellerId }: { sellerId: string }) {
  const { state, wallet } = useSaas()
  const orders = useSellerOrders(sellerId)
  const approved = orders.filter((o) => o.status !== 'cancelled')
  const gross = approved.reduce((sum, order) => sum + order.items.filter((i) => i.sellerId === sellerId).reduce((s, i) => s + i.sellerCost * i.quantity, 0), 0)
  const units = approved.reduce((sum, order) => sum + order.items.filter((i) => i.sellerId === sellerId).reduce((s, i) => s + i.quantity, 0), 0)
  const needsAction = orders.filter((o) => o.status === 'pending').length
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date()
    date.setMonth(date.getMonth() - (5 - index), 1)
    const value = orders.filter((o) => {
      const d = new Date(o.createdAt)
      return d.getFullYear() === date.getFullYear() && d.getMonth() === date.getMonth() && o.paymentStatus === 'paid'
    }).reduce((sum, order) => sum + order.items.filter((i) => i.sellerId === sellerId).reduce((s, i) => s + i.sellerCost * i.quantity, 0), 0)
    return { label: date.toLocaleDateString('en', { month: 'short' }), value }
  })

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Product sales" value={<Money value={gross} />} note="Supplier cost value" />
        <Stat label="Units sold" value={units} note={`${orders.length} orders`} />
        <Stat label="Available payout" value={<Money value={wallet.available} />} tone="positive" />
        <Stat label="Pending clearance" value={<Money value={wallet.pending} />} note="Return window not closed" />
      </div>
      <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Paid sales" subtitle="Last six months, supplier cost value">
          <BarChart data={months} />
        </Panel>
        <Panel title="Work queue">
          <div className="space-y-2 text-[12px]">
            <div className="flex justify-between rounded-[8px] border border-line px-2.5 py-2"><span>Orders waiting for confirmation</span><strong>{needsAction}</strong></div>
            <div className="flex justify-between rounded-[8px] border border-line px-2.5 py-2"><span>Products published</span><strong>{state.products.filter((p) => p.sellerId === sellerId && p.active).length}</strong></div>
            <div className="flex justify-between rounded-[8px] border border-line px-2.5 py-2"><span>Open to resellers</span><strong>{state.products.filter((p) => p.sellerId === sellerId && p.resaleEnabled).length}</strong></div>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">Supplier payables become withdrawable only after delivery, COD verification and the return window.</p>
        </Panel>
      </div>
      <Panel title="Recent orders">
        {orders.length === 0 ? <Empty title="No orders yet" body="Orders appear here once a reseller sells your product." /> : (
          <Table head={['Order', 'Product', 'Customer', 'Status', 'Supplier value']}>
            {orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map((order) => (
              <tr key={order.id}>
                <td className="px-2 py-2 font-medium">{order.number}</td>
                <td className="px-2 py-2">{order.items.filter((i) => i.sellerId === sellerId).map((i) => i.name.en).join(', ')}</td>
                <td className="px-2 py-2">{order.customerName}</td>
                <td className="px-2 py-2"><Badge tone={statusTone(order.status)}>{order.status.replaceAll('_', ' ')}</Badge></td>
                <td className="px-2 py-2"><Money value={order.items.filter((i) => i.sellerId === sellerId).reduce((s, i) => s + i.sellerCost * i.quantity, 0)} /></td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  )
}

const blankProduct = (sellerId: string): Product => ({
  id: uid('product'), sellerId, name: { bn: '', en: '' }, category: 'electronics',
  image: '/images/market/gadgets.jpg', images: [], basePrice: 0, stock: 0, active: true, resaleEnabled: true,
  short: { bn: '', en: '' }, fixedFee: 0,
})

function SellerProducts({ sellerId, approved }: { sellerId: string; approved: boolean }) {
  const { state, actions } = useSaas()
  const [editing, setEditing] = useState<Product | null>(null)
  const products = state.products.filter((p) => p.sellerId === sellerId)
  return (
    <div className="space-y-3">
      <Panel
        title="Your products"
        subtitle="Inventory and base price stay under your control; reseller listings reference this master"
        action={<Button size="sm" disabled={!approved} onClick={() => setEditing(blankProduct(sellerId))}><Package className="size-3.5" /> Add product</Button>}
      >
        {products.length === 0 ? <Empty title="No products" body="Add your first product. An admin can review resale eligibility." /> : (
          <Table head={['Product', 'Base price', 'Stock', 'Resale', 'Status', '']}>
            {products.map((product) => (
              <tr key={product.id}>
                <td className="px-2 py-2"><div className="flex items-center gap-2"><img src={product.image} alt="" className="size-9 rounded-[6px] object-cover" /><span className="font-medium">{product.name.en}</span></div></td>
                <td className="px-2 py-2"><Money value={product.basePrice} /></td>
                <td className="px-2 py-2 tabular-nums">{product.stock}</td>
                <td className="px-2 py-2"><Badge tone={product.resaleEnabled ? 'good' : 'neutral'}>{product.resaleEnabled ? 'open' : 'closed'}</Badge></td>
                <td className="px-2 py-2"><Badge tone={product.active ? 'good' : 'neutral'}>{product.active ? 'active' : 'paused'}</Badge></td>
                <td className="px-2 py-2"><Button size="sm" variant="ghost" onClick={() => setEditing(structuredClone(product))}>Edit</Button></td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
      <Panel title="Reseller distribution" subtitle="Approve the product for resale and set price guardrails">
        <Table head={['Product', 'Resellers using', 'Minimum', 'Maximum', 'Fixed platform fee']}>
          {products.map((product) => (
            <tr key={product.id}>
              <td className="px-2 py-2">{product.name.en}</td>
              <td className="px-2 py-2">{state.resellerProducts.filter((rp) => rp.productId === product.id).length}</td>
              <td className="px-2 py-2">{product.minSellingPrice ? <Money value={product.minSellingPrice} /> : '—'}</td>
              <td className="px-2 py-2">{product.maxSellingPrice ? <Money value={product.maxSellingPrice} /> : '—'}</td>
              <td className="px-2 py-2"><Money value={product.fixedFee} /></td>
            </tr>
          ))}
        </Table>
      </Panel>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.name.en ? 'Edit product' : 'Add product'} wide>
        {editing && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="English name" value={editing.name.en} onChange={(value) => setEditing({ ...editing, name: { ...editing.name, en: value } })} />
            <Field label="Bengali name" value={editing.name.bn} onChange={(value) => setEditing({ ...editing, name: { ...editing.name, bn: value } })} />
            <Field label="Short description (EN)" value={editing.short.en} onChange={(value) => setEditing({ ...editing, short: { ...editing.short, en: value } })} className="sm:col-span-2" />
            <Field label="Base price (BDT)" type="number" value={taka(editing.basePrice)} onChange={(value) => setEditing({ ...editing, basePrice: bdt(Number(value)) })} />
            <Field label="Stock" type="number" value={editing.stock} onChange={(value) => setEditing({ ...editing, stock: Number(value) })} />
            <SelectField label="Category" value={editing.category} onChange={(value) => setEditing({ ...editing, category: value })} options={['mobile', 'electronics', 'fashion', 'beauty', 'home', 'kitchen', 'grocery'].map((c) => ({ value: c, label: c }))} />
            <div className="sm:col-span-2"><MediaField label="Primary product image" value={editing.image} onChange={(value) => setEditing({ ...editing, image: value })} aspect="portrait" hint="Use an approved image from your library or upload a new one." /></div>
            <div className="sm:col-span-2"><MediaGalleryEditor label="Product gallery images" values={editing.images ?? []} onChange={(images) => setEditing({ ...editing, images })} /></div>
            <div className="sm:col-span-2">
              <Field label="Product demonstration YouTube URL" value={editing.videoUrl ?? ''} onChange={(value) => setEditing({ ...editing, videoUrl: value || undefined })} placeholder="https://www.youtube.com/watch?v=..." hint="Optional. The video is embedded from YouTube, never downloaded or rehosted." />
              {editing.videoUrl && youtubeId(editing.videoUrl) && <div className="mt-2 max-w-md"><YouTubeEmbed url={editing.videoUrl} title={`${editing.name.en || 'Product'} demonstration`} /></div>}
              {editing.videoUrl && !youtubeId(editing.videoUrl) && <p className="mt-1 text-[10.5px] text-[#8d3f27]">Enter a valid YouTube watch, share or embed URL.</p>}
            </div>
            <Field label="Minimum reseller selling price (BDT)" type="number" value={editing.minSellingPrice ? taka(editing.minSellingPrice) : ''} onChange={(value) => setEditing({ ...editing, minSellingPrice: value ? bdt(Number(value)) : undefined })} />
            <Field label="Maximum reseller selling price (BDT)" type="number" value={editing.maxSellingPrice ? taka(editing.maxSellingPrice) : ''} onChange={(value) => setEditing({ ...editing, maxSellingPrice: value ? bdt(Number(value)) : undefined })} />
            <Field label="Fixed platform fee (BDT)" type="number" value={taka(editing.fixedFee)} onChange={(value) => setEditing({ ...editing, fixedFee: bdt(Number(value)) })} />
            <div className="grid gap-2">
              <Toggle label="Product active" checked={editing.active} onChange={(active) => setEditing({ ...editing, active })} />
              <Toggle label="Available for resale" checked={editing.resaleEnabled} onChange={(resaleEnabled) => setEditing({ ...editing, resaleEnabled })} />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={() => { actions.saveProduct(editing); setEditing(null) }}>Save product</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function SellerOrders({ sellerId }: { sellerId: string }) {
  const { state } = useSaas()
  const orders = useSellerOrders(sellerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const [selected, setSelected] = useState(orders[0]?.id ?? '')
  const active = orders.find((o) => o.id === selected) ?? orders[0]
  return (
    <div className="space-y-3">
      <Panel title="Orders containing your products">
        {orders.length === 0 ? <Empty title="No orders" body="A reseller order for your products will appear here with full attribution." /> : (
          <Table head={['Order', 'Customer', 'Reseller store', 'Status', 'Supplier value', '']}>
            {orders.map((order) => (
              <tr key={order.id} className={active?.id === order.id ? 'bg-accent-soft/40' : ''}>
                <td className="px-2 py-2 font-medium">{order.number}<span className="block text-[10px] text-faint">{new Date(order.createdAt).toLocaleDateString()}</span></td>
                <td className="px-2 py-2">{order.customerName}</td>
                <td className="px-2 py-2">{state.stores.find((s) => s.id === order.storeId)?.name ?? '—'}</td>
                <td className="px-2 py-2"><Badge tone={statusTone(order.status)}>{order.status.replaceAll('_', ' ')}</Badge></td>
                <td className="px-2 py-2"><Money value={order.items.filter((i) => i.sellerId === sellerId).reduce((s, i) => s + i.sellerCost * i.quantity, 0)} /></td>
                <td className="px-2 py-2"><Button size="sm" variant="ghost" onClick={() => setSelected(order.id)}>Open</Button></td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
      {active && <OrderDetail orderId={active.id} view="seller" />}
    </div>
  )
}

function SellerPayouts({ sellerId }: { sellerId: string }) {
  const { state, wallet, actions } = useSaas()
  const seller = state.sellers.find((s) => s.id === sellerId)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('bKash')
  const [reference, setReference] = useState(seller?.payout ?? '')
  const [error, setError] = useState('')
  const orders = useSellerOrders(sellerId).filter((o) => o.paymentStatus === 'paid')
  const payables = orders.map((order) => ({
    order,
    amount: order.items.filter((i) => i.sellerId === sellerId).reduce((s, i) => s + i.sellerCost * i.quantity, 0),
    status: order.settledAt ? 'available' : 'pending',
  }))
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Pending" value={<Money value={wallet.pending} />} note="Awaiting return window" />
        <Stat label="Available" value={<Money value={wallet.available} />} tone="positive" />
        <Stat label="Reserved" value={<Money value={wallet.reserved} />} note="Withdrawal under review" />
        <Stat label="Withdrawn" value={<Money value={wallet.withdrawn} />} />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Request a payout" subtitle="Only available, verified earnings can be withdrawn">
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Amount (BDT)" type="number" value={amount} onChange={setAmount} />
            <SelectField label="Method" value={method} onChange={setMethod} options={['bKash', 'Nagad', 'Bank transfer'].map((m) => ({ value: m, label: m }))} />
            <Field label="Payout account reference" value={reference} onChange={setReference} className="sm:col-span-2" />
            {error && <p className="text-[11px] text-[#8d3f27] sm:col-span-2">{error}</p>}
            <div className="sm:col-span-2">
              <Button size="sm" onClick={() => {
                setError('')
                try {
                  actions.requestWithdrawal(bdt(Number(amount)), method, reference)
                  setAmount('')
                } catch (err) { setError(err instanceof Error ? err.message : 'Request failed') }
              }}>Request payout</Button>
            </div>
          </div>
        </Panel>
        <Panel title="Payout history">
          {state.withdrawals.filter((w) => w.userId === seller?.userId).length === 0 ? <Empty title="No payouts yet" body="Requests and admin decisions appear here." /> : (
            <div className="space-y-1.5">
              {state.withdrawals.filter((w) => w.userId === seller?.userId).map((withdrawal) => (
                <div key={withdrawal.id} className="flex items-center justify-between rounded-[8px] border border-line bg-surface px-2.5 py-2 text-[11.5px]">
                  <span>{new Date(withdrawal.requestedAt).toLocaleDateString()} · {withdrawal.method}<span className="block text-[10px] text-faint">{withdrawal.reason ?? withdrawal.reference}</span></span>
                  <span className="text-right"><Money value={withdrawal.amount} /><Badge tone={statusTone(withdrawal.status)}>{withdrawal.status}</Badge></span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
      <Panel title="Supplier payables by order" subtitle="Created only when COD is recorded; released after the return window">
        {payables.length === 0 ? <Empty title="No payables" body="Paid supplier balances will appear here." /> : (
          <Table head={['Order', 'Delivered', 'Settled', 'Payable', 'Status']}>
            {payables.map(({ order, amount: value, status }) => (
              <tr key={order.id}>
                <td className="px-2 py-2 font-medium">{order.number}</td>
                <td className="px-2 py-2 text-faint">{order.deliveredAt ? new Date(order.deliveredAt).toLocaleDateString() : '—'}</td>
                <td className="px-2 py-2 text-faint">{order.settledAt ? new Date(order.settledAt).toLocaleDateString() : '—'}</td>
                <td className="px-2 py-2"><Money value={value} /></td>
                <td className="px-2 py-2"><Badge tone={statusTone(status)}>{status}</Badge></td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  )
}

function SellerProfile({ sellerId }: { sellerId: string }) {
  const { state } = useSaas()
  const seller = state.sellers.find((s) => s.id === sellerId)
  if (!seller) return null
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Panel title="Business record" subtitle="Verification is controlled by platform staff">
        <dl className="space-y-2 text-[12.5px]">
          <div className="flex justify-between gap-3"><dt className="text-muted">Business</dt><dd className="font-medium">{seller.businessName}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">Owner</dt><dd>{seller.email}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">Phone</dt><dd>{seller.phone}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">Address</dt><dd className="text-right">{seller.address}, {seller.city}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">Verification</dt><dd><Badge tone={statusTone(seller.status)}>{seller.status}</Badge></dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">Payout account</dt><dd>{seller.payout || 'Not provided'}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">Joined</dt><dd>{new Date(seller.createdAt).toLocaleDateString()}</dd></div>
        </dl>
        <p className="mt-3 rounded-[8px] bg-surface-2/60 px-2.5 py-2 text-[10.5px] leading-relaxed text-muted">Payout details and verification changes require platform review. Contact support to update bank or mobile-wallet information.</p>
      </Panel>
      <Panel title="Supplier tools">
        <div className="space-y-2 text-[12px] text-muted">
          <p className="flex items-start gap-2"><Store className="mt-0.5 size-4 shrink-0 text-accent" /> Master inventory is decremented atomically when a reseller order is placed; cancelling restores it.</p>
          <p className="flex items-start gap-2"><Package className="mt-0.5 size-4 shrink-0 text-accent" /> Reseller listings reference your product ID. You keep ownership of stock and base price.</p>
          <p className="flex items-start gap-2"><Banknote className="mt-0.5 size-4 shrink-0 text-accent" /> Settlement happens only after delivery and COD verification, never on a manually edited status alone.</p>
        </div>
        <div className="mt-3 flex gap-2">
          <ShareLink path="/seller" label="Copy dashboard link" />
        </div>
      </Panel>
    </div>
  )
}

import {
  BadgeCheck, Banknote, Building2, CheckCircle2, ExternalLink, GraduationCap,
  Images, LayoutDashboard, Layers, LifeBuoy, Megaphone, Package, Palette, Plus, Settings,
  ShoppingBag, Users, Wallet,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'

import { useSaas } from '../context'
import {
  bdt, platformTotals, taka, uid, youtubeId,
  type Plan, type Product, type Theme, type Ticket,
} from '../engine'
import {
  Badge, BarChart, Button, DashShell, Empty, Field, Modal, Money, Panel, SelectField,
  Stat, Table, TextArea, Toggle, statusTone,
} from '../ui'
import { MediaManager } from '../MediaManager'
import { AccessDenied, OrderDetail, PlanCard } from './shared'

const nav = [
  { key: 'overview', label: 'Overview', href: '/admin', icon: LayoutDashboard },
  { key: 'orders', label: 'Orders', href: '/admin/orders', icon: ShoppingBag },
  { key: 'people', label: 'Sellers & resellers', href: '/admin/people', icon: Users },
  { key: 'catalogue', label: 'Catalogue', href: '/admin/catalogue', icon: Package },
  { key: 'finance', label: 'Finance', href: '/admin/finance', icon: Banknote },
  { key: 'plans', label: 'Plans', href: '/admin/plans', icon: Layers },
  { key: 'storefront', label: 'Storefront', href: '/admin/storefront', icon: Palette },
  { key: 'media', label: 'Media library', href: '/admin/media', icon: Images },
  { key: 'marketing', label: 'Advertising', href: '/admin/marketing', icon: Megaphone },
  { key: 'training', label: 'Training', href: '/admin/training', icon: GraduationCap },
  { key: 'support', label: 'Support', href: '/admin/support', icon: LifeBuoy },
  { key: 'settings', label: 'Settings', href: '/admin/settings', icon: Settings },
]

const titles: Record<string, [string, string]> = {
  overview: ['Platform overview', 'Live revenue, orders and work waiting for you'],
  orders: ['Order operations', 'Confirm, ship, reconcile COD and settle earnings'],
  people: ['Sellers & resellers', 'Approvals, verification and store access'],
  catalogue: ['Catalogue & distribution', 'Base prices, stock and reseller eligibility'],
  finance: ['Financial control centre', 'Collections, payables, withdrawals and reconciliation'],
  plans: ['Subscription plans', 'Unlimited configurable seller and reseller plans'],
  storefront: ['Storefront & domains', 'Themes, tenant domains and public store settings'],
  media: ['Media & content library', 'Publish approved assets, review uploads and control reuse'],
  marketing: ['Advertising', 'Review campaigns and read real tracked events'],
  training: ['Training academy', 'Courses, YouTube lessons and access levels'],
  support: ['Support desk', 'Private tickets between the platform and tenants'],
  settings: ['Platform settings', 'Markup, referrals, payment mode and audit log'],
}

export function AdminDashboard() {
  const { section = 'overview' } = useParams()
  const { isAdmin, session } = useSaas()
  const [title, subtitle] = titles[section] ?? titles.overview

  if (!isAdmin) return <AccessDenied workspace="admin" allowed="admin" />

  return (
    <DashShell role={session.role} roleLabel="Admin workspace" nav={nav} active={section} title={title} subtitle={subtitle}>
      {section === 'overview' && <AdminOverview />}
      {section === 'orders' && <AdminOrders />}
      {section === 'people' && <AdminPeople />}
      {section === 'catalogue' && <AdminCatalogue />}
      {section === 'finance' && <AdminFinance />}
      {section === 'plans' && <AdminPlans />}
      {section === 'storefront' && <AdminStorefront />}
      {section === 'media' && <MediaManager role="admin" />}
      {section === 'marketing' && <AdminMarketing />}
      {section === 'training' && <AdminTraining />}
      {section === 'support' && <AdminSupport />}
      {section === 'settings' && <AdminSettings />}
      {!titles[section] && <Empty title="Section not found" body="Choose a section from the dashboard navigation." />}
    </DashShell>
  )
}

function monthlySeries(state: ReturnType<typeof useSaas>['state']) {
  const months: { label: string; value: number }[] = []
  for (let i = 5; i >= 0; i -= 1) {
    const date = new Date()
    date.setMonth(date.getMonth() - i, 1)
    const key = `${date.getFullYear()}-${date.getMonth()}`
    const value = state.orders
      .filter((order) => order.paymentStatus === 'paid')
      .filter((order) => {
        const d = new Date(order.createdAt)
        return `${d.getFullYear()}-${d.getMonth()}` === key
      })
      .reduce((sum, order) => sum + order.total, 0)
    months.push({ label: date.toLocaleDateString('en', { month: 'short' }), value })
  }
  return months
}

function AdminOverview() {
  const { state } = useSaas()
  const totals = platformTotals(state)
  const activeResellers = state.resellers.filter((r) => r.status === 'approved').length
  const activeSellers = state.sellers.filter((s) => s.status === 'approved').length
  const pendingOrders = state.orders.filter((o) => ['pending', 'confirmed', 'processing', 'ready_to_ship'].includes(o.status)).length
  const pendingWithdrawals = state.withdrawals.filter((w) => w.status === 'pending')
  const pendingAds = state.ads.filter((a) => a.status === 'pending')
  const pendingMedia = state.mediaAssets.filter((asset) => asset.scope === 'personal' && asset.status === 'pending')
  const pendingPeople = [...state.sellers.filter((s) => s.status === 'pending'), ...state.resellers.filter((r) => r.status === 'pending')]
  const recent = state.orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6)
  const subscriptions = state.subscriptions.filter((s) => s.status === 'active')

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Gross merchandise value" value={<Money value={totals.gross} />} note="All non-cancelled orders" />
        <Stat label="Collected payments" value={<Money value={totals.collected} />} note="Verified COD and gateway only" tone="positive" />
        <Stat label="Platform revenue" value={<Money value={totals.markup + totals.fees} />} note="Markup + product fees" tone="accent" />
        <Stat label="Net revenue" value={<Money value={totals.net} />} note="After referrals, gateway and refunds" />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Subscription revenue" value={<Money value={totals.subscriptions} />} note={`${subscriptions.length} active subscriptions`} />
        <Stat label="Seller payable" value={<Money value={totals.payable} />} note="Pending + available" />
        <Stat label="Reseller earnings" value={<Money value={totals.resellerEarnings} />} note="Net of referral rewards" />
        <Stat label="Referral expense" value={<Money value={totals.referral} />} note={`${state.settings.referralPercent}% of realised profit`} />
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
        <Panel title="Collected payments" subtitle="Last six months, verified payment only">
          <BarChart data={monthlySeries(state)} label="Collected payments by month" />
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 text-[11.5px]">
            <div><p className="text-faint">Active sellers</p><p className="text-[16px] font-semibold">{activeSellers}</p></div>
            <div><p className="text-faint">Active resellers</p><p className="text-[16px] font-semibold">{activeResellers}</p></div>
            <div><p className="text-faint">Customers</p><p className="text-[16px] font-semibold">{state.users.filter((u) => u.role === 'customer').length}</p></div>
          </div>
        </Panel>
        <Panel title="Needs attention" subtitle="Nothing here is decorative">
          <div className="space-y-2">
            <Attention label="Orders in progress" count={pendingOrders} to="/admin/orders" />
            <Attention label="Withdrawals waiting" count={pendingWithdrawals.length} to="/admin/finance" />
            <Attention label="Ads to review" count={pendingAds.length} to="/admin/marketing" />
            <Attention label="Media to review" count={pendingMedia.length} to="/admin/media" />
            <Attention label="Applications" count={pendingPeople.length} to="/admin/people" />
            <Attention label="Open tickets" count={state.tickets.filter((t) => ['open', 'in_progress'].includes(t.status)).length} to="/admin/support" />
          </div>
          <div className="mt-3 rounded-[9px] border border-line bg-surface-2/50 p-2.5 text-[11px] leading-relaxed text-muted">
            Markup <strong>{state.settings.markupPercent}%</strong> · Referral <strong>{state.settings.referralEnabled ? `${state.settings.referralPercent}%` : 'off'}</strong> · Distribution <strong>{state.settings.distributionEnabled ? 'on' : 'off'}</strong> · Payments <strong>{state.settings.defaultPaymentMode}</strong>
          </div>
        </Panel>
      </div>

      <Panel title="Recent orders" action={<Link to="/admin/orders" className="text-[11px] text-accent hover:underline">All orders →</Link>}>
        <Table head={['Order', 'Store', 'Total', 'Payment', 'Status', 'Date']}>
          {recent.map((order) => (
            <tr key={order.id}>
              <td className="px-2 py-2 font-medium">{order.number}</td>
              <td className="px-2 py-2">{state.stores.find((s) => s.id === order.storeId)?.name}</td>
              <td className="px-2 py-2"><Money value={order.total} /></td>
              <td className="px-2 py-2"><Badge tone={statusTone(order.paymentStatus)}>{order.paymentStatus}</Badge></td>
              <td className="px-2 py-2"><Badge tone={statusTone(order.status)}>{order.status.replaceAll('_', ' ')}</Badge></td>
              <td className="px-2 py-2 text-faint">{new Date(order.createdAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </Table>
      </Panel>

      <div className="grid gap-3 md:grid-cols-3">
        <Stat label="Products" value={state.products.length} note={`${state.products.filter((p) => p.resaleEnabled).length} open to resale`} />
        <Stat label="Storefronts" value={state.stores.length} note={`${state.stores.filter((s) => s.published).length} published`} />
        <Stat label="Landing pages" value={state.landingPages.length} note={`${state.landingPages.filter((p) => p.published).length} live`} />
      </div>
    </div>
  )
}

function Attention({ label, count, to }: { label: string; count: number; to: string }) {
  return (
    <Link to={to} className="flex items-center justify-between rounded-[8px] border border-line bg-surface px-2.5 py-2 text-[12px] hover:border-line-strong">
      <span>{label}</span>
      <span className={count ? 'rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-white' : 'text-[10px] text-faint'}>{count}</span>
    </Link>
  )
}

function AdminOrders() {
  const { state } = useSaas()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [selected, setSelected] = useState(state.orders[0]?.id ?? '')
  const filtered = state.orders.filter((order) => {
    if (status !== 'all' && order.status !== status) return false
    const needle = query.toLowerCase()
    return !needle || order.number.toLowerCase().includes(needle) || order.customerName.toLowerCase().includes(needle) || order.customerPhone.includes(needle)
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const active = filtered.find((o) => o.id === selected) ?? filtered[0]

  return (
    <div className="space-y-3">
      <Panel>
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Search" value={query} onChange={setQuery} placeholder="Order number, customer, phone" className="min-w-[200px] flex-1" />
          <SelectField label="Status" value={status} onChange={setStatus} className="w-[170px]" options={[
            { value: 'all', label: 'All statuses' },
            ...['pending', 'confirmed', 'processing', 'ready_to_ship', 'shipped', 'delivered', 'cancelled', 'returned', 'refunded'].map((s) => ({ value: s, label: s.replaceAll('_', ' ') })),
          ]} />
        </div>
        <div className="mt-3">
          <Table head={['Order', 'Customer', 'Store', 'Total', 'Payment', 'Status', '']}>
            {filtered.map((order) => (
              <tr key={order.id} className={active?.id === order.id ? 'bg-accent-soft/40' : ''}>
                <td className="px-2 py-2 font-medium">{order.number}<span className="block text-[10px] font-normal text-faint">{new Date(order.createdAt).toLocaleDateString()}</span></td>
                <td className="px-2 py-2">{order.customerName}<span className="block text-[10px] text-faint">{order.customerPhone}</span></td>
                <td className="px-2 py-2">{state.stores.find((s) => s.id === order.storeId)?.name}</td>
                <td className="px-2 py-2"><Money value={order.total} /></td>
                <td className="px-2 py-2"><Badge tone={statusTone(order.paymentStatus)}>{order.paymentStatus.replaceAll('_', ' ')}</Badge></td>
                <td className="px-2 py-2"><Badge tone={statusTone(order.status)}>{order.status.replaceAll('_', ' ')}</Badge></td>
                <td className="px-2 py-2 text-right"><Button size="sm" variant="ghost" onClick={() => setSelected(order.id)}>Open</Button></td>
              </tr>
            ))}
          </Table>
          {filtered.length === 0 && <Empty title="No matching orders" body="Try a different status, order number or customer." />}
        </div>
      </Panel>
      {active && <OrderDetail orderId={active.id} view="admin" />}
    </div>
  )
}

function AdminPeople() {
  const { state, actions } = useSaas()
  return (
    <div className="space-y-3">
      <Panel title="Seller applications" subtitle="A seller cannot publish products until approved">
        <Table head={['Business', 'Contact', 'City', 'Payout', 'Status', 'Action']}>
          {state.sellers.map((seller) => (
            <tr key={seller.id}>
              <td className="px-2 py-2 font-medium">{seller.businessName}<span className="block text-[10px] text-faint">{seller.email}</span></td>
              <td className="px-2 py-2">{seller.phone}</td>
              <td className="px-2 py-2">{seller.city}</td>
              <td className="px-2 py-2 text-[11px] text-muted">{seller.payout || 'Not provided'}</td>
              <td className="px-2 py-2"><Badge tone={statusTone(seller.status)}>{seller.status}</Badge></td>
              <td className="px-2 py-2">
                <div className="flex gap-1">
                  {seller.status !== 'approved' && <Button size="sm" onClick={() => actions.approveSeller(seller.id, 'approved')}>Approve</Button>}
                  {seller.status !== 'rejected' && <Button size="sm" variant="secondary" onClick={() => actions.approveSeller(seller.id, 'rejected')}>Reject</Button>}
                  {seller.status === 'approved' && <Button size="sm" variant="danger" onClick={() => actions.approveSeller(seller.id, 'suspended')}>Suspend</Button>}
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </Panel>

      <Panel title="Resellers & storefronts" subtitle="Approval publishes the store; payout data stays private">
        <Table head={['Store', 'Reseller', 'Plan', 'Referral', 'Status', 'Action']}>
          {state.resellers.map((reseller) => {
            const store = state.stores.find((s) => s.resellerId === reseller.id)
            const plan = state.plans.find((p) => p.id === reseller.planId)
            return (
              <tr key={reseller.id}>
                <td className="px-2 py-2 font-medium">{reseller.storeName}<span className="block text-[10px] text-faint">/s/{store?.slug}</span></td>
                <td className="px-2 py-2">{reseller.fullName}<span className="block text-[10px] text-faint">{reseller.phone}</span></td>
                <td className="px-2 py-2">{plan?.name ?? '—'}</td>
                <td className="px-2 py-2 text-[11px]">{reseller.referralCode}{reseller.referrerId && <span className="block text-[10px] text-faint">referred by {state.resellers.find((r) => r.id === reseller.referrerId)?.storeName}</span>}</td>
                <td className="px-2 py-2"><Badge tone={statusTone(reseller.status)}>{reseller.status}</Badge></td>
                <td className="px-2 py-2">
                  <div className="flex flex-wrap gap-1">
                    {reseller.status !== 'approved' && <Button size="sm" onClick={() => actions.approveReseller(reseller.id, 'approved')}>Approve</Button>}
                    {reseller.status !== 'rejected' && <Button size="sm" variant="secondary" onClick={() => actions.approveReseller(reseller.id, 'rejected')}>Reject</Button>}
                    {reseller.status === 'approved' && <Button size="sm" variant="danger" onClick={() => actions.approveReseller(reseller.id, 'suspended')}>Suspend</Button>}
                  </div>
                </td>
              </tr>
            )
          })}
        </Table>
      </Panel>

      <Panel title="Customers" subtitle="Customers shop without a subscription">
        <Table head={['Name', 'Email', 'Role']}>
          {state.users.filter((u) => u.role === 'customer').map((customer) => (
            <tr key={customer.id}><td className="px-2 py-2">{customer.name}</td><td className="px-2 py-2">{customer.email}</td><td className="px-2 py-2"><Badge>customer</Badge></td></tr>
          ))}
        </Table>
      </Panel>
    </div>
  )
}

function AdminCatalogue() {
  const { state, actions } = useSaas()
  const [editing, setEditing] = useState<Product | null>(null)
  const sellerName = (id: string) => state.sellers.find((s) => s.id === id)?.businessName ?? '—'

  return (
    <div className="space-y-3">
      <Panel title="Reseller Product Center" subtitle="Master stock and pricing stay with the supplier; resellers add their own listing price">
        <Table head={['Product', 'Supplier', 'Base', 'Stock', 'Resale', 'Edit']}>
          {state.products.map((product) => (
            <tr key={product.id}>
              <td className="px-2 py-2">
                <div className="flex items-center gap-2">
                  <img src={product.image} alt="" className="size-9 rounded-[6px] object-cover" />
                  <span><span className="block font-medium">{product.name.en}</span><span className="text-[10px] text-faint">{product.category}</span></span>
                </div>
              </td>
              <td className="px-2 py-2">{sellerName(product.sellerId)}</td>
              <td className="px-2 py-2"><Money value={product.basePrice} /></td>
              <td className="px-2 py-2 tabular-nums">{product.stock}</td>
              <td className="px-2 py-2"><Badge tone={product.resaleEnabled && product.active ? 'good' : 'neutral'}>{product.resaleEnabled && product.active ? 'open' : 'closed'}</Badge></td>
              <td className="px-2 py-2"><Button size="sm" variant="ghost" onClick={() => setEditing(structuredClone(product))}>Edit</Button></td>
            </tr>
          ))}
        </Table>
      </Panel>
      <Panel title="Distribution rules" subtitle="Configured per product; prices are validated at order placement">
        <Table head={['Product', 'Min selling', 'Max selling', 'Fixed platform fee', 'Markup override']}>
          {state.products.map((product) => (
            <tr key={product.id}>
              <td className="px-2 py-2">{product.name.en}</td>
              <td className="px-2 py-2">{product.minSellingPrice ? <Money value={product.minSellingPrice} /> : '—'}</td>
              <td className="px-2 py-2">{product.maxSellingPrice ? <Money value={product.maxSellingPrice} /> : '—'}</td>
              <td className="px-2 py-2"><Money value={product.fixedFee} /></td>
              <td className="px-2 py-2">{product.markupPercent != null ? `${product.markupPercent}%` : 'Global'}</td>
            </tr>
          ))}
        </Table>
      </Panel>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit catalogue product" wide>
        {editing && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="English name" value={editing.name.en} onChange={(value) => setEditing({ ...editing, name: { ...editing.name, en: value } })} />
            <Field label="Bengali name" value={editing.name.bn} onChange={(value) => setEditing({ ...editing, name: { ...editing.name, bn: value } })} />
            <Field label="Base price (BDT)" type="number" value={taka(editing.basePrice)} onChange={(value) => setEditing({ ...editing, basePrice: bdt(Number(value)) })} />
            <Field label="Stock" type="number" value={editing.stock} onChange={(value) => setEditing({ ...editing, stock: Number(value) })} />
            <Field label="Minimum selling price (BDT, blank = none)" type="number" value={editing.minSellingPrice ? taka(editing.minSellingPrice) : ''} onChange={(value) => setEditing({ ...editing, minSellingPrice: value ? bdt(Number(value)) : undefined })} />
            <Field label="Maximum selling price (BDT, blank = none)" type="number" value={editing.maxSellingPrice ? taka(editing.maxSellingPrice) : ''} onChange={(value) => setEditing({ ...editing, maxSellingPrice: value ? bdt(Number(value)) : undefined })} />
            <Field label="Fixed platform fee (BDT)" type="number" value={taka(editing.fixedFee)} onChange={(value) => setEditing({ ...editing, fixedFee: bdt(Number(value)) })} />
            <Field label="Markup override (%, blank = global)" type="number" value={editing.markupPercent ?? ''} onChange={(value) => setEditing({ ...editing, markupPercent: value ? Number(value) : undefined })} />
            <div className="sm:col-span-2 grid gap-2 sm:grid-cols-2">
              <Toggle label="Product active" checked={editing.active} onChange={(active) => setEditing({ ...editing, active })} />
              <Toggle label="Available to resellers" checked={editing.resaleEnabled} onChange={(resaleEnabled) => setEditing({ ...editing, resaleEnabled })} />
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

function AdminFinance() {
  const { state, actions } = useSaas()
  const totals = platformTotals(state)
  const [reason, setReason] = useState('')
  const [reconOrder, setReconOrder] = useState('')
  const [recon, setRecon] = useState({ reference: '', collected: '', remitted: '', fees: '' })
  const [error, setError] = useState('')
  const delivered = state.orders.filter((o) => o.status === 'delivered')

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Stat label="Collected" value={<Money value={totals.collected} />} note="Cash actually received" tone="positive" />
        <Stat label="Platform markup" value={<Money value={totals.markup} />} />
        <Stat label="Gateway fees" value={<Money value={totals.gatewayFees} />} />
        <Stat label="Refund liability" value={<Money value={totals.refunds} />} note="Paid orders later refunded" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Withdrawal queue" subtitle="Approval moves reserved funds out; rejection restores the source wallets">
          {state.withdrawals.length === 0 ? <Empty title="No withdrawal requests" body="Seller and reseller requests appear here." /> : (
            <div className="space-y-2">
              {state.withdrawals.map((withdrawal) => {
                const user = state.users.find((u) => u.id === withdrawal.userId)
                return (
                  <div key={withdrawal.id} className="rounded-[10px] border border-line bg-surface p-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[12.5px] font-medium">{user?.name} <Badge tone={statusTone(withdrawal.status)}>{withdrawal.status}</Badge></p>
                        <p className="text-[10.5px] text-faint">{withdrawal.role} · {withdrawal.method} · {new Date(withdrawal.requestedAt).toLocaleDateString()}</p>
                      </div>
                      <Money value={withdrawal.amount} className="font-semibold" />
                    </div>
                    {withdrawal.status === 'pending' && (
                      <div className="mt-2 flex flex-wrap items-end gap-2">
                        <Field label="Rejection reason" value={reason} onChange={setReason} placeholder="Required to reject" className="min-w-[160px] flex-1" />
                        <Button size="sm" onClick={() => actions.decideWithdrawal(withdrawal.id, true)}>Approve payout</Button>
                        <Button size="sm" variant="danger" disabled={reason.trim().length < 3} onClick={() => { actions.decideWithdrawal(withdrawal.id, false, reason); setReason('') }}>Reject</Button>
                      </div>
                    )}
                    {withdrawal.reason && <p className="mt-1 text-[10.5px] text-[#8d3f27]">{withdrawal.reason}</p>}
                  </div>
                )
              })}
            </div>
          )}
        </Panel>

        <Panel title="Courier reconciliation" subtitle="Match a courier report against one delivered shipment">
          <div className="space-y-2">
            <SelectField label="Delivered order" value={reconOrder} onChange={setReconOrder} options={[{ value: '', label: 'Select an order' }, ...delivered.map((o) => ({ value: o.id, label: `${o.number} · ${o.customerName}` }))]} />
            <div className="grid grid-cols-2 gap-2">
              <Field label="Courier report ref" value={recon.reference} onChange={(value) => setRecon({ ...recon, reference: value })} />
              <Field label="Collected (BDT)" type="number" value={recon.collected} onChange={(value) => setRecon({ ...recon, collected: value })} />
              <Field label="Remitted (BDT)" type="number" value={recon.remitted} onChange={(value) => setRecon({ ...recon, remitted: value })} />
              <Field label="Courier fees (BDT)" type="number" value={recon.fees} onChange={(value) => setRecon({ ...recon, fees: value })} />
            </div>
            {error && <p className="text-[11px] text-[#8d3f27]">{error}</p>}
            <Button size="sm" onClick={() => {
              setError('')
              try {
                actions.reconcileCourier({
                  orderId: reconOrder, reference: recon.reference,
                  collected: bdt(Number(recon.collected)), remitted: bdt(Number(recon.remitted)), fees: bdt(Number(recon.fees)),
                })
                setRecon({ reference: '', collected: '', remitted: '', fees: '' })
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Could not reconcile.')
              }
            }}>Save reconciliation</Button>
            <div className="mt-2 space-y-1">
              {state.reconciliations.slice(0, 4).map((row) => (
                <div key={row.id} className="flex items-center justify-between rounded-[7px] bg-surface-2/60 px-2 py-1.5 text-[11px]">
                  <span>{row.reference}</span>
                  <span className={row.status === 'matched' ? 'text-positive' : 'text-accent-ink'}>{row.status} · <Money value={row.difference} /></span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="Immutable ledger" subtitle="Every entry balances; reversals are new entries, never deletions">
        <Table head={['When', 'Type', 'Memo', 'Debits', 'Credits', 'Order']}>
          {state.ledger.slice().reverse().slice(0, 16).map((entry) => {
            const debit = entry.lines.reduce((s, l) => s + (l.debit ?? 0), 0)
            const credit = entry.lines.reduce((s, l) => s + (l.credit ?? 0), 0)
            return (
              <tr key={entry.id}>
                <td className="px-2 py-2 text-faint">{new Date(entry.createdAt).toLocaleDateString()}</td>
                <td className="px-2 py-2">{entry.type.replaceAll('_', ' ')}</td>
                <td className="px-2 py-2">{entry.memo}</td>
                <td className="px-2 py-2"><Money value={debit} /></td>
                <td className="px-2 py-2"><Money value={credit} /></td>
                <td className="px-2 py-2 text-[10.5px] text-faint">{state.orders.find((o) => o.id === entry.orderId)?.number ?? '—'}</td>
              </tr>
            )
          })}
        </Table>
        <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-faint"><CheckCircle2 className="size-3.5 text-positive" /> {state.ledger.length} balanced entries · wallet balances are derived, never stored</p>
      </Panel>

      <Panel title="Payment mode" subtitle="Persisted on every new order as a pricing/payment snapshot">
        <div className="grid gap-2 sm:grid-cols-2">
          {(['centralized', 'direct'] as const).map((mode) => (
            <button key={mode} type="button" onClick={() => actions.updateSettings({ defaultPaymentMode: mode })} className={`rounded-[10px] border p-3 text-left text-[12px] ${state.settings.defaultPaymentMode === mode ? 'border-accent bg-accent-soft/50' : 'border-line bg-surface'}`}>
              <span className="font-semibold capitalize">{mode === 'centralized' ? 'Centralized collection' : 'Seller direct settlement'}</span>
              <span className="mt-1 block leading-relaxed text-muted">{mode === 'centralized' ? 'Platform merchant account collects; seller and reseller ledgers are settled separately.' : 'Only enable for a gateway/merchant setup that supports split settlement. The platform still records fees and earnings.'}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-faint">No gateway is connected in preview. Real collection requires a verified provider with signed webhooks.</p>
      </Panel>
    </div>
  )
}

function AdminPlans() {
  const { state, actions } = useSaas()
  const [editing, setEditing] = useState<Plan | null>(null)
  const [verifying, setVerifying] = useState<{ userId: string; planId: string; cycle: 'monthly' | 'yearly'; label: string } | null>(null)
  const [reference, setReference] = useState('')
  const [activationError, setActivationError] = useState('')
  const blank: Plan = {
    id: uid('plan'), code: 'new_plan', name: 'New plan', description: '', audience: 'reseller',
    monthly: 0, yearly: 0, productLimit: 10, orderLimit: 100, storeLimit: 1, landingPageLimit: 1,
    themeLimit: 2, storageMb: 100, customDomain: false, adsEnabled: false, analyticsEnabled: false,
    trainingLevel: 'free', prioritySupport: false, storeCustomization: false, active: true, archived: false,
  }
  return (
    <div className="space-y-3">
      <Panel title="Plan builder" subtitle="Products, orders, pages, themes, domains, ads, training and media storage are enforced today; analytics and extra stores remain stored for a later release" action={<Button size="sm" onClick={() => setEditing(blank)}><Plus className="size-3.5" /> New plan</Button>}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {state.plans.map((plan) => (
            <div key={plan.id} className="space-y-2">
              <PlanCard plan={plan} current={false} onSelect={() => setEditing(structuredClone(plan))} actionLabel="Edit plan" />
              {!plan.archived && <Button size="sm" variant="ghost" className="w-full" onClick={() => actions.archivePlan(plan.id)}>Archive</Button>}
              {plan.archived && <Badge>Archived</Badge>}
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Subscription payments to verify" subtitle="Never activate a paid plan without a verified reference">
        <Table head={['User', 'Plan', 'Cycle', 'Price', 'Status', 'Action']}>
          {state.subscriptions.map((sub) => {
            const plan = state.plans.find((p) => p.id === sub.planId)
            const user = state.users.find((u) => u.id === sub.userId)
            return (
              <tr key={sub.id}>
                <td className="px-2 py-2">{user?.name}<span className="block text-[10px] text-faint">{user?.email}</span></td>
                <td className="px-2 py-2">{plan?.name}</td>
                <td className="px-2 py-2">{sub.cycle}</td>
                <td className="px-2 py-2"><Money value={sub.price} /></td>
                <td className="px-2 py-2"><Badge tone={statusTone(sub.status)}>{sub.status.replaceAll('_', ' ')}</Badge></td>
                <td className="px-2 py-2">
                  {sub.status === 'pending_payment' && plan && (
                    <Button size="sm" onClick={() => { setReference(''); setActivationError(''); setVerifying({ userId: sub.userId, planId: plan.id, cycle: sub.cycle, label: `${user?.name ?? 'User'} · ${plan.name}` }) }}>Verify payment</Button>
                  )}
                </td>
              </tr>
            )
          })}
        </Table>
      </Panel>

      <Modal open={Boolean(verifying)} onClose={() => setVerifying(null)} title="Verify subscription payment">
        {verifying && (
          <div className="space-y-3">
            <div className="rounded-[8px] bg-surface-2/60 p-2.5 text-[11.5px]">
              <p className="font-medium">{verifying.label}</p>
              <p className="text-muted">Enter the bKash, bank or gateway reference you actually verified. This is written to the invoice and audit trail.</p>
            </div>
            <Field label="Verified payment reference" value={reference} onChange={setReference} placeholder="bKash / bank transaction ID" />
            {activationError && <p className="rounded-[7px] bg-[#fbeee8] px-2.5 py-2 text-[11px] text-[#8d3f27]">{activationError}</p>}
            <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setVerifying(null)}>Cancel</Button><Button onClick={() => {
              try {
                setActivationError('')
                actions.activateSubscription(verifying.userId, verifying.planId, verifying.cycle, reference)
                setVerifying(null)
              } catch (err) { setActivationError(err instanceof Error ? err.message : 'Could not activate plan') }
            }}>Activate plan</Button></div>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.name ?? 'Plan'} wide>
        {editing && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name" value={editing.name} onChange={(value) => setEditing({ ...editing, name: value })} />
            <Field label="Code (unique)" value={editing.code} onChange={(value) => setEditing({ ...editing, code: value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })} />
            <Field label="Description" value={editing.description} onChange={(value) => setEditing({ ...editing, description: value })} className="sm:col-span-2" />
            <SelectField label="Audience" value={editing.audience} onChange={(value) => setEditing({ ...editing, audience: value as Plan['audience'] })} options={[{ value: 'reseller', label: 'Resellers' }, { value: 'seller', label: 'Sellers' }, { value: 'both', label: 'Both' }]} />
            <SelectField label="Training level" value={editing.trainingLevel} onChange={(value) => setEditing({ ...editing, trainingLevel: value as Plan['trainingLevel'] })} options={['free', 'pro', 'premium'].map((v) => ({ value: v, label: v }))} />
            <Field label="Monthly price (BDT)" type="number" value={taka(editing.monthly)} onChange={(value) => setEditing({ ...editing, monthly: bdt(Number(value)) })} />
            <Field label="Yearly price (BDT)" type="number" value={taka(editing.yearly)} onChange={(value) => setEditing({ ...editing, yearly: bdt(Number(value)) })} />
            <Field label="Product limit" type="number" value={editing.productLimit} onChange={(value) => setEditing({ ...editing, productLimit: Number(value) })} />
            <Field label="Monthly order limit" type="number" value={editing.orderLimit} onChange={(value) => setEditing({ ...editing, orderLimit: Number(value) })} />
            <Field label="Store limit" type="number" value={editing.storeLimit} onChange={(value) => setEditing({ ...editing, storeLimit: Number(value) })} />
            <Field label="Landing page limit" type="number" value={editing.landingPageLimit} onChange={(value) => setEditing({ ...editing, landingPageLimit: Number(value) })} />
            <Field label="Theme limit" type="number" value={editing.themeLimit} onChange={(value) => setEditing({ ...editing, themeLimit: Number(value) })} />
            <Field label="Storage (MB)" type="number" value={editing.storageMb} onChange={(value) => setEditing({ ...editing, storageMb: Number(value) })} />
            <div className="sm:col-span-2 grid gap-2 sm:grid-cols-2">
              {([
                ['customDomain', 'Custom domain'], ['adsEnabled', 'Advertising tools'],
                ['analyticsEnabled', 'Analytics'], ['prioritySupport', 'Priority support'],
                ['storeCustomization', 'Store customisation'], ['active', 'Plan active'],
              ] as [keyof Plan, string][]).map(([key, label]) => (
                <Toggle key={key} label={label} checked={Boolean(editing[key])} onChange={(value) => setEditing({ ...editing, [key]: value })} />
              ))}
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={() => { actions.savePlan(editing); setEditing(null) }}>Save plan</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function AdminStorefront() {
  const { state, actions } = useSaas()
  const [editing, setEditing] = useState<Theme | null>(null)
  return (
    <div className="space-y-3">
      <Panel title="Theme library" subtitle="Only published themes can be activated; plan tier limits are enforced for resellers" action={<Button size="sm" onClick={() => setEditing({ id: uid('theme'), name: 'New theme', description: '', category: 'general', tier: 'free', colors: { primary: '#8a4b3f', accent: '#1d2a26', surface: '#fbf6ee' }, typography: 'editorial', published: false, active: true })}><Plus className="size-3.5" /> New theme</Button>}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {state.themes.map((theme) => (
            <div key={theme.id} className="overflow-hidden rounded-[12px] border border-line bg-surface">
              <div className="h-20 p-3" style={{ background: theme.colors.surface }}>
                <div className="flex h-full items-end gap-2 rounded-[6px] p-2" style={{ background: `linear-gradient(120deg, ${theme.colors.accent}, ${theme.colors.primary})` }}>
                  <span className="font-display text-[19px] text-white">{theme.name}</span>
                </div>
              </div>
              <div className="p-3">
                <div className="flex items-center justify-between gap-2"><p className="text-[12.5px] font-medium">{theme.name}</p><Badge tone={theme.published ? 'good' : 'neutral'}>{theme.tier}</Badge></div>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{theme.description}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(structuredClone(theme))}>Customise</Button>
                  <Button size="sm" variant="secondary" onClick={() => actions.saveTheme({ ...theme, published: !theme.published })}>{theme.published ? 'Unpublish' : 'Publish'}</Button>
                  <Button size="sm" variant="ghost" onClick={() => actions.saveTheme({ ...theme, active: !theme.active })}>{theme.active ? 'Disable' : 'Enable'}</Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Tenant domains" subtitle="Path routing works now; custom domains require DNS + TLS at the host (see README)">
        <Table head={['Store', 'Domain', 'Status', 'Verification token', 'Action']}>
          {state.stores.map((store) => {
            const domain = state.domains.find((d) => d.storeId === store.id)
            return (
              <tr key={store.id}>
                <td className="px-2 py-2 font-medium">{store.name}<span className="block text-[10px] text-faint">/s/{store.slug}</span></td>
                <td className="px-2 py-2">{domain?.domain ?? '—'}</td>
                <td className="px-2 py-2">{domain ? <Badge tone={statusTone(domain.status)}>{domain.status}</Badge> : <Badge>none</Badge>}</td>
                <td className="px-2 py-2 font-mono text-[10px] text-faint">{domain?.token ?? '—'}</td>
                <td className="px-2 py-2">
                  {domain && domain.status === 'pending' && (
                    <div className="flex gap-1">
                      <Button size="sm" onClick={() => actions.verifyDomain(domain.id, 'verified')}>Mark verified</Button>
                      <Button size="sm" variant="secondary" onClick={() => actions.verifyDomain(domain.id, 'failed')}>Fail</Button>
                    </div>
                  )}
                </td>
              </tr>
            )
          })}
        </Table>
        <p className="mt-2 text-[10.5px] leading-relaxed text-faint">Marking verified is a manual admin action after confirming the DNS TXT record. It does not provision TLS by itself.</p>
      </Panel>

      <Panel title="Public storefronts" subtitle="Tenant isolation: each store only shows its own listings">
        <Table head={['Store', 'Reseller', 'Products', 'Published', 'Open']}>
          {state.stores.map((store) => (
            <tr key={store.id}>
              <td className="px-2 py-2 font-medium">{store.name}</td>
              <td className="px-2 py-2">{state.resellers.find((r) => r.id === store.resellerId)?.fullName}</td>
              <td className="px-2 py-2">{state.resellerProducts.filter((rp) => rp.storeId === store.id && rp.active).length}</td>
              <td className="px-2 py-2"><Badge tone={store.published ? 'good' : 'neutral'}>{store.published ? 'live' : 'draft'}</Badge></td>
              <td className="px-2 py-2"><Link to={`/s/${store.slug}`} className="inline-flex items-center gap-1 text-[11px] text-accent">Visit <ExternalLink className="size-3" /></Link></td>
            </tr>
          ))}
        </Table>
      </Panel>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Customise theme">
        {editing && (
          <div className="grid gap-3">
            <Field label="Name" value={editing.name} onChange={(value) => setEditing({ ...editing, name: value })} />
            <Field label="Description" value={editing.description} onChange={(value) => setEditing({ ...editing, description: value })} />
            <SelectField label="Tier" value={editing.tier} onChange={(value) => setEditing({ ...editing, tier: value as Theme['tier'] })} options={['free', 'pro', 'premium'].map((t) => ({ value: t, label: t }))} />
            <div className="grid grid-cols-3 gap-2">
              <Field label="Primary" value={editing.colors.primary} onChange={(value) => setEditing({ ...editing, colors: { ...editing.colors, primary: value } })} />
              <Field label="Accent" value={editing.colors.accent} onChange={(value) => setEditing({ ...editing, colors: { ...editing.colors, accent: value } })} />
              <Field label="Surface" value={editing.colors.surface} onChange={(value) => setEditing({ ...editing, colors: { ...editing.colors, surface: value } })} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={() => { actions.saveTheme(editing); setEditing(null) }}>Save theme</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function AdminMarketing() {
  const { state, actions } = useSaas()
  const [note, setNote] = useState('')
  return (
    <div className="space-y-3">
      <Panel title="Campaign review" subtitle="A campaign does not serve until an admin approves it; metrics are tracked events, not promises">
        <div className="space-y-2">
          {state.ads.map((ad) => (
            <div key={ad.id} className="rounded-[10px] border border-line bg-surface p-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[12.5px] font-medium">{ad.title} <Badge tone={statusTone(ad.status)}>{ad.status}</Badge></p>
                  <p className="mt-0.5 text-[10.5px] text-muted">{ad.placement.replaceAll('_', ' ')} · {ad.resellerId ? state.resellers.find((r) => r.id === ad.resellerId)?.storeName : 'Platform'} · {new Date(ad.startsAt).toLocaleDateString()} → {new Date(ad.endsAt).toLocaleDateString()}</p>
                  <p className="mt-1 text-[10.5px] text-faint">{ad.impressions} impressions · {ad.clicks} clicks · {ad.conversions} conversions</p>
                </div>
                <Link to={ad.targetUrl} className="text-[11px] text-accent">Target ↗</Link>
              </div>
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <Field label="Review note" value={note} onChange={setNote} placeholder="Optional note to the reseller" className="min-w-[180px] flex-1" />
                {ad.status === 'pending' && <Button size="sm" onClick={() => actions.reviewAd(ad.id, 'active', note)}>Approve & activate</Button>}
                {ad.status === 'pending' && <Button size="sm" variant="danger" onClick={() => actions.reviewAd(ad.id, 'rejected', note || 'Does not meet advertising guidelines')}>Reject</Button>}
                {ad.status === 'active' && <Button size="sm" variant="secondary" onClick={() => actions.reviewAd(ad.id, 'paused', note)}>Pause</Button>}
                {ad.status === 'paused' && <Button size="sm" onClick={() => actions.reviewAd(ad.id, 'active', note)}>Resume</Button>}
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}

function AdminTraining() {
  const { state, actions } = useSaas()
  const [courseId, setCourseId] = useState(state.courses[0]?.id ?? '')
  const [form, setForm] = useState({ title: '', description: '', youtubeUrl: '', accessLevel: 'free' as 'free' | 'pro' | 'premium' })
  const [error, setError] = useState('')
  return (
    <div className="space-y-3">
      <Panel title="Courses" subtitle="Access levels are enforced by RLS on lessons and courses">
        <div className="grid gap-3 md:grid-cols-3">
          {state.courses.map((course) => (
            <div key={course.id} className="rounded-[11px] border border-line bg-surface p-3">
              <div className="flex items-start justify-between gap-2"><p className="font-medium text-[12.5px]">{course.title}</p><Badge>{course.accessLevel}</Badge></div>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{course.description}</p>
              <p className="mt-1.5 text-[10.5px] text-faint">{course.lessons.length} lessons · {course.category}</p>
              <div className="mt-2 flex gap-1">
                <Button size="sm" variant="secondary" onClick={() => actions.saveCourse({ ...course, published: !course.published })}>{course.published ? 'Unpublish' : 'Publish'}</Button>
                <Button size="sm" variant="ghost" onClick={() => setCourseId(course.id)}>Add lesson</Button>
              </div>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Add a YouTube lesson" subtitle="Only the validated 11-character video ID is embedded; arbitrary scripts are never accepted">
        <div className="grid gap-2 sm:grid-cols-2">
          <SelectField label="Course" value={courseId} onChange={setCourseId} options={state.courses.map((c) => ({ value: c.id, label: c.title }))} />
          <Field label="Lesson title" value={form.title} onChange={(value) => setForm({ ...form, title: value })} />
          <Field label="YouTube URL" value={form.youtubeUrl} onChange={(value) => setForm({ ...form, youtubeUrl: value })} placeholder="https://www.youtube.com/watch?v=..." />
          <SelectField label="Access" value={form.accessLevel} onChange={(value) => setForm({ ...form, accessLevel: value as typeof form.accessLevel })} options={['free', 'pro', 'premium'].map((v) => ({ value: v, label: v }))} />
          <TextArea label="Description" value={form.description} onChange={(value) => setForm({ ...form, description: value })} />
          <div className="flex items-end">
            <Button size="sm" onClick={() => {
              setError('')
              if (!form.title.trim() || !youtubeId(form.youtubeUrl)) { setError('Add a title and a valid YouTube URL.'); return }
              actions.addLesson(courseId, { title: form.title, description: form.description, youtubeUrl: form.youtubeUrl, accessLevel: form.accessLevel, published: true })
              setForm({ title: '', description: '', youtubeUrl: '', accessLevel: 'free' })
            }}>Publish lesson</Button>
          </div>
          {error && <p className="text-[11px] text-[#8d3f27] sm:col-span-2">{error}</p>}
        </div>
        <div className="mt-3 space-y-1">
          {state.courses.flatMap((c) => c.lessons.map((lesson) => ({ ...lesson, course: c.title }))).map((lesson) => (
            <div key={lesson.id} className="flex items-center justify-between rounded-[7px] bg-surface-2/60 px-2 py-1.5 text-[11px]">
              <span>{lesson.title} <span className="text-faint">· {lesson.course}</span></span>
              <a href={lesson.youtubeUrl} target="_blank" rel="noreferrer" className="text-accent">Video ↗</a>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}

function AdminSupport() {
  const { state, actions } = useSaas()
  const [selectedId, setSelectedId] = useState(state.tickets[0]?.id ?? '')
  const [reply, setReply] = useState('')
  const [internal, setInternal] = useState(false)
  const ticket = state.tickets.find((t) => t.id === selectedId)
  return (
    <div className="grid gap-3 lg:grid-cols-[300px_1fr]">
      <Panel title="Tickets">
        {state.tickets.length === 0 ? <Empty title="No tickets" body="Reseller and seller requests appear here." /> : (
          <div className="space-y-1.5">
            {state.tickets.map((t) => (
              <button key={t.id} type="button" onClick={() => setSelectedId(t.id)} className={`w-full rounded-[8px] border p-2 text-left ${selectedId === t.id ? 'border-accent bg-accent-soft/40' : 'border-line bg-surface'}`}>
                <p className="text-[12px] font-medium">{t.subject}</p>
                <p className="mt-0.5 text-[10px] text-faint">{t.category} · {t.status} · {t.priority}</p>
              </button>
            ))}
          </div>
        )}
      </Panel>
      {ticket ? (
        <Panel title={ticket.subject} subtitle={`${state.users.find((u) => u.id === ticket.userId)?.name} · ${ticket.category}`} action={<Badge tone={statusTone(ticket.status)}>{ticket.status}</Badge>}>
          <div className="max-h-[360px] space-y-2 overflow-y-auto">
            {ticket.messages.map((message) => (
              <div key={message.id} className={`rounded-[9px] p-2.5 text-[12px] ${['super_admin', 'admin', 'staff'].includes(message.senderRole) ? 'ml-6 bg-accent-soft/50' : 'mr-6 bg-surface-2/60'}`}>
                <p className="text-[10px] font-medium text-faint">{message.senderRole} · {new Date(message.at).toLocaleString()}</p>
                <p className="mt-1 leading-relaxed">{message.body}</p>
                {message.internal && <Badge tone="warn">internal</Badge>}
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-2 border-t border-line pt-3">
            <TextArea label="Reply" value={reply} onChange={setReply} />
            <div className="flex flex-wrap items-center gap-2">
              <Toggle label="Internal note" checked={internal} onChange={setInternal} />
              <Button size="sm" onClick={() => { actions.replyTicket(ticket.id, reply, internal); setReply('') }}>Send reply</Button>
              <SelectField label="Status" value={ticket.status} onChange={(value) => actions.setTicketStatus(ticket.id, value as Ticket['status'])} options={['open', 'in_progress', 'waiting', 'resolved', 'closed'].map((s) => ({ value: s, label: s.replaceAll('_', ' ') }))} />
            </div>
          </div>
        </Panel>
      ) : <Panel><Empty title="Select a ticket" body="Choose a ticket to read the private conversation." /></Panel>}
    </div>
  )
}

function AdminSettings() {
  const { state, actions } = useSaas()
  const [form, setForm] = useState(state.settings)
  const [markup, setMarkup] = useState({ scope: 'global' as 'global' | 'product' | 'seller' | 'reseller', targetId: '', percent: String(state.settings.markupPercent) })
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const targets = useMemo(() => {
    if (markup.scope === 'product') return state.products.map((p) => ({ value: p.id, label: p.name.en }))
    if (markup.scope === 'seller') return state.sellers.map((s) => ({ value: s.id, label: s.businessName }))
    if (markup.scope === 'reseller') return state.resellers.map((r) => ({ value: r.id, label: r.storeName }))
    return []
  }, [markup.scope, state.products, state.resellers, state.sellers])

  return (
    <div className="space-y-3">
      <Panel title="Commerce rules" subtitle="Saved server-side in production; percent fields cannot exceed 100">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Platform markup (%)" type="number" value={form.markupPercent} onChange={(value) => setForm({ ...form, markupPercent: Number(value) })} />
          <Field label="Referral reward (%)" type="number" value={form.referralPercent} onChange={(value) => setForm({ ...form, referralPercent: Number(value) })} />
          <Field label="Gateway fee (%)" type="number" value={form.gatewayFeePercent} onChange={(value) => setForm({ ...form, gatewayFeePercent: Number(value) })} />
          <Field label="Return window (days)" type="number" value={form.returnWindowDays} onChange={(value) => setForm({ ...form, returnWindowDays: Number(value) })} />
          <Field label="Minimum withdrawal (BDT)" type="number" value={taka(form.minWithdrawal)} onChange={(value) => setForm({ ...form, minWithdrawal: bdt(Number(value)) })} />
          <Field label="Delivery inside Dhaka (BDT)" type="number" value={taka(form.deliveryDhaka)} onChange={(value) => setForm({ ...form, deliveryDhaka: bdt(Number(value)) })} />
          <Field label="Delivery outside Dhaka (BDT)" type="number" value={taka(form.deliveryOutside)} onChange={(value) => setForm({ ...form, deliveryOutside: bdt(Number(value)) })} />
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Toggle label="Reseller distribution" hint="When off, public reseller storefronts cannot take orders." checked={form.distributionEnabled} onChange={(value) => setForm({ ...form, distributionEnabled: value })} />
          <Toggle label="Referral rewards" hint="1% default, always calculated on eligible realised profit." checked={form.referralEnabled} onChange={(value) => setForm({ ...form, referralEnabled: value })} />
          <Toggle label="Resellers may confirm orders" checked={form.allowResellerConfirm} onChange={(value) => setForm({ ...form, allowResellerConfirm: value })} />
          <Toggle label="Resellers may request cancellation" checked={form.allowResellerCancel} onChange={(value) => setForm({ ...form, allowResellerCancel: value })} />
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Button onClick={() => { setError(''); try { actions.updateSettings(form); setSaved(true); window.setTimeout(() => setSaved(false), 1800) } catch (err) { setError(err instanceof Error ? err.message : 'Save failed') } }}>Save settings</Button>
          {saved && <span className="text-[11px] text-positive">Saved.</span>}
          {error && <span className="text-[11px] text-[#8d3f27]">{error}</span>}
        </div>
      </Panel>

      <Panel title="Markup exceptions" subtitle="Precedence: reseller → product → seller → global. A single rule applies once per order.">
        <div className="grid gap-2 sm:grid-cols-4">
          <SelectField label="Scope" value={markup.scope} onChange={(value) => setMarkup({ scope: value as typeof markup.scope, targetId: '', percent: markup.percent })} options={[{ value: 'global', label: 'Global default' }, { value: 'product', label: 'Product' }, { value: 'seller', label: 'Seller' }, { value: 'reseller', label: 'Reseller exception' }]} />
          {markup.scope !== 'global' && <SelectField label="Target" value={markup.targetId} onChange={(value) => setMarkup({ ...markup, targetId: value })} options={[{ value: '', label: 'Select target' }, ...targets]} />}
          <Field label="Markup (%)" type="number" value={markup.percent} onChange={(value) => setMarkup({ ...markup, percent: value })} />
          <div className="flex items-end">
            <Button size="sm" onClick={() => {
              setError('')
              if (markup.scope !== 'global' && !markup.targetId) { setError('Choose a target for this rule.'); return }
              try {
                actions.saveMarkupRule(markup.scope, markup.scope === 'global' ? undefined : markup.targetId, Number(markup.percent))
              } catch (err) { setError(err instanceof Error ? err.message : 'Could not save') }
            }}>Save rule</Button>
          </div>
        </div>
        <div className="mt-3 grid gap-1 sm:grid-cols-2">
          {state.markupRules.map((rule) => (
            <div key={rule.id} className="flex items-center justify-between gap-2 rounded-[7px] bg-surface-2/60 px-2 py-1.5 text-[11px]">
              <span className="min-w-0 flex-1 capitalize">{rule.scope} {rule.targetId ? `· ${state.products.find((p) => p.id === rule.targetId)?.name.en ?? state.sellers.find((s) => s.id === rule.targetId)?.businessName ?? state.resellers.find((r) => r.id === rule.targetId)?.storeName ?? rule.targetId}` : ''}<span className={rule.active ? 'ml-1 text-positive' : 'ml-1 text-faint'}>{rule.active ? 'active' : 'disabled'}</span></span>
              <span className="font-semibold">{rule.percent}%</span>
              <Button size="sm" variant="ghost" onClick={() => actions.toggleMarkupRule(rule.id)}>{rule.active ? 'Disable' : 'Enable'}</Button>
            </div>
          ))}
          {state.markupRules.length === 0 && <p className="text-[11px] text-muted">No exceptions yet; the global {state.settings.markupPercent}% applies.</p>}
        </div>
      </Panel>

      <Panel title="Audit trail" subtitle="Every privileged action is recorded">
        <Table head={['When', 'Actor', 'Action', 'Entity', 'Meta']}>
          {state.audit.slice(0, 20).map((entry) => (
            <tr key={entry.id}>
              <td className="px-2 py-2 text-faint">{new Date(entry.at).toLocaleString()}</td>
              <td className="px-2 py-2">{state.users.find((u) => u.id === entry.actorId)?.name ?? entry.actorId}</td>
              <td className="px-2 py-2">{entry.action}</td>
              <td className="px-2 py-2">{entry.entity}</td>
              <td className="px-2 py-2 text-[10.5px] text-faint">{entry.meta}</td>
            </tr>
          ))}
        </Table>
      </Panel>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="card-surface flex items-center gap-2 p-3 text-[11.5px] text-muted"><Building2 className="size-4 text-accent" /> Tenant isolation enforced by RLS</div>
        <div className="card-surface flex items-center gap-2 p-3 text-[11.5px] text-muted"><Wallet className="size-4 text-accent" /> Wallets derived from ledger</div>
        <div className="card-surface flex items-center gap-2 p-3 text-[11.5px] text-muted"><BadgeCheck className="size-4 text-accent" /> Immutable entries and audit log</div>
      </div>
    </div>
  )
}

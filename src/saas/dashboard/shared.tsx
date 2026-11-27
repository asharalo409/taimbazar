import { ArrowRight, Check, PackageCheck, ShieldAlert, Truck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'

import { useSaas } from '../context'
import { type Order, type OrderStatus, type Plan } from '../engine'
import { Badge, Button, Field, Money, Panel, SelectField, Table, statusTone } from '../ui'

export function AccessDenied({ workspace, allowed }: { workspace: string; allowed: 'admin' | 'seller' | 'reseller' }) {
  const { user, actions, state } = useSaas()
  const options = state.users.filter((u) =>
    allowed === 'admin' ? ['super_admin', 'admin', 'staff'].includes(u.role) : u.role === allowed,
  )
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <div className="card-surface p-6 text-center">
        <ShieldAlert className="mx-auto size-8 text-accent" />
        <h1 className="font-display mt-3 text-[30px] leading-tight">This is the {workspace} workspace</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          You are signed in as {user.name} ({user.role.replace('_', ' ')}). Role permissions are enforced, so this dashboard is not available to your account.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {options.slice(0, 3).map((option) => (
            <Button key={option.id} variant="secondary" onClick={() => actions.switchRole(option.id)}>
              Preview as {option.name}
            </Button>
          ))}
          <Link to="/login"><Button variant="ghost">Switch role</Button></Link>
        </div>
      </div>
    </div>
  )
}

const NEXT: Partial<Record<OrderStatus, OrderStatus[]>> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['ready_to_ship'],
  ready_to_ship: ['shipped'],
  shipped: ['delivered', 'returned'],
  delivered: ['returned'],
}

export function OrderDetail({ orderId, view: _view }: { orderId: string; view: 'admin' | 'seller' | 'reseller' | 'customer' }) {
  const { state, session, actions } = useSaas()
  const order = state.orders.find((o) => o.id === orderId)
  const [courierName, setCourierName] = useState('')
  const [tracking, setTracking] = useState('')
  const [reference, setReference] = useState('')
  const [reason, setReason] = useState('')
  const [next, setNext] = useState<OrderStatus | ''>('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!order) return <p className="text-[13px] text-muted">Order not found.</p>
  const isAdmin = ['super_admin', 'admin', 'staff'].includes(session.role)
  const isSeller = state.sellers.some((s) => s.userId === session.userId && order.sellerIds.includes(s.id))
  const isReseller = state.resellers.some((r) => r.userId === session.userId && r.id === order.resellerId)
  const store = state.stores.find((s) => s.id === order.storeId)
  const reseller = state.resellers.find((r) => r.id === order.resellerId)
  const nextOptions = NEXT[order.status] ?? []
  const returnOpen = order.deliveredAt
    ? new Date(order.deliveredAt).getTime() + state.settings.returnWindowDays * 86400_000 > Date.now()
    : true
  const showCost = isAdmin || isSeller
  const showProfit = isAdmin || isReseller

  const run = (fn: () => void) => {
    setBusy(true)
    setError('')
    try {
      fn()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <Panel
        title={`Order ${order.number}`}
        subtitle={`${store?.name ?? 'Store'} · ${new Date(order.createdAt).toLocaleString()} · ${order.paymentMode === 'direct' ? 'Seller direct settlement' : 'Centralized collection'}`}
        action={<div className="flex flex-wrap gap-1.5"><Badge tone={statusTone(order.status)}>{order.status.replaceAll('_', ' ')}</Badge><Badge tone={statusTone(order.paymentStatus)}>{order.paymentStatus.replaceAll('_', ' ')}</Badge></div>}
      >
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <Table head={['Product', 'Qty', 'Selling', ...(showProfit ? ['Profit'] : []), ...(showCost ? ['Seller cost'] : []), ...(isAdmin ? ['Markup', 'Referral'] : [])]}>
              {order.items.map((item) => (
                <tr key={item.id} className="align-top">
                  <td className="px-2 py-2">
                    <p className="font-medium">{item.name.en}</p>
                    <p className="text-[10.5px] text-faint">{item.name.bn}</p>
                  </td>
                  <td className="px-2 py-2 tabular-nums">{item.quantity}</td>
                  <td className="px-2 py-2"><Money value={item.sellingPrice * item.quantity} /></td>
                  {showProfit && <td className="px-2 py-2"><Money value={(item.profit - item.referralCommission) * item.quantity} className="text-positive" /></td>}
                  {showCost && <td className="px-2 py-2"><Money value={item.sellerCost * item.quantity} /></td>}
                  {isAdmin && <td className="px-2 py-2"><Money value={item.platformMarkup * item.quantity} /></td>}
                  {isAdmin && <td className="px-2 py-2"><Money value={item.referralCommission * item.quantity} /></td>}
                </tr>
              ))}
            </Table>
            <dl className="mt-3 space-y-1 border-t border-line pt-2 text-[12px]">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd><Money value={order.subtotal} /></dd></div>
              <div className="flex justify-between"><dt className="text-muted">Delivery ({order.zone})</dt><dd><Money value={order.delivery} /></dd></div>
              <div className="flex justify-between font-semibold"><dt>Customer total</dt><dd><Money value={order.total} /></dd></div>
            </dl>
          </div>
          <div className="space-y-3">
            <div className="rounded-[10px] border border-line bg-surface-2/50 p-3 text-[12px]">
              <p className="text-[10px] uppercase tracking-[0.1em] text-faint">Deliver to</p>
              <p className="mt-1 font-medium">{order.customerName}</p>
              <p className="text-muted">{order.customerPhone}</p>
              <p className="mt-1 leading-relaxed text-muted">{order.address}, {order.city}</p>
              {order.customerEmail && <p className="mt-1 text-[11px] text-faint">{order.customerEmail}</p>}
            </div>
            {reseller && (
              <div className="rounded-[10px] border border-line bg-surface-2/50 p-3 text-[12px]">
                <p className="text-[10px] uppercase tracking-[0.1em] text-faint">Attribution</p>
                <p className="mt-1 font-medium">{reseller.storeName}</p>
                <p className="text-muted">{reseller.fullName} · {reseller.referralCode}</p>
                <p className="mt-1 text-[11px] text-faint">Supplier {order.sellerIds.length > 1 ? 'split across' : ''}: {order.sellerIds.map((id) => state.sellers.find((s) => s.id === id)?.businessName).filter(Boolean).join(', ')}</p>
              </div>
            )}
            {order.courier && (
              <div className="rounded-[10px] border border-line bg-surface-2/50 p-3 text-[12px]">
                <p className="text-[10px] uppercase tracking-[0.1em] text-faint">Courier</p>
                <p className="mt-1 flex items-center gap-1.5 font-medium"><Truck className="size-3.5" />{order.courier.name}</p>
                <p className="text-muted">Tracking {order.courier.tracking}</p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 grid gap-2 border-t border-line pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[8px] bg-surface-2/60 px-2.5 py-2"><p className="text-[9.5px] uppercase tracking-[0.08em] text-faint">Confirmed</p><p className="text-[12px]">{order.confirmedAt ? new Date(order.confirmedAt).toLocaleDateString() : '—'}</p></div>
          <div className="rounded-[8px] bg-surface-2/60 px-2.5 py-2"><p className="text-[9.5px] uppercase tracking-[0.08em] text-faint">Delivered</p><p className="text-[12px]">{order.deliveredAt ? new Date(order.deliveredAt).toLocaleDateString() : '—'}</p></div>
          <div className="rounded-[8px] bg-surface-2/60 px-2.5 py-2"><p className="text-[9.5px] uppercase tracking-[0.08em] text-faint">Settled</p><p className="text-[12px]">{order.settledAt ? new Date(order.settledAt).toLocaleDateString() : '—'}</p></div>
          <div className="rounded-[8px] bg-surface-2/60 px-2.5 py-2"><p className="text-[9.5px] uppercase tracking-[0.08em] text-faint">Return window</p><p className="text-[12px]">{order.settledAt ? 'Closed' : returnOpen ? `${state.settings.returnWindowDays} days` : 'Eligible'}</p></div>
        </div>

        {error && <p className="mt-3 rounded-[8px] bg-[#fbeee8] px-3 py-2 text-[12px] text-[#8d3f27]">{error}</p>}

        {(isAdmin || isSeller || isReseller) && (
          <div className="mt-4 space-y-3 border-t border-line pt-3">
            <div className="flex flex-wrap gap-2">
              {(order.status === 'pending' || order.status === 'confirmed') && (isAdmin || isSeller) && (
                <Button size="sm" disabled={busy || order.confirmations.some((c) => c.role === (isAdmin ? 'admin' : 'seller'))} onClick={() => run(() => actions.confirmOrder(order.id, 'confirmed', 'Availability confirmed'))}>
                  <Check className="size-3.5" /> Confirm availability
                </Button>
              )}
              {(order.status === 'pending' || order.status === 'confirmed') && isReseller && state.settings.allowResellerConfirm && (
                <>
                  <Button size="sm" disabled={busy || order.confirmations.some((c) => c.role === 'reseller')} onClick={() => run(() => actions.confirmOrder(order.id, 'confirmed', 'Customer confirmed'))}>
                    <Check className="size-3.5" /> Confirm customer order
                  </Button>
                  <Button size="sm" variant="secondary" disabled={busy || !state.settings.allowResellerCancel} onClick={() => run(() => actions.confirmOrder(order.id, 'cancellation_requested', 'Requested by reseller'))}>
                    Request cancellation
                  </Button>
                </>
              )}
              {isReseller && !state.settings.allowResellerConfirm && <p className="text-[11px] text-muted">Reseller confirmation is disabled by the admin.</p>}
            </div>

            {(isAdmin || isSeller) && nextOptions.length > 0 && (
              <div className="flex flex-wrap items-end gap-2 rounded-[10px] border border-line bg-surface-2/40 p-2.5">
                <SelectField label="Move status" value={next} onChange={(value) => setNext(value as OrderStatus)} className="min-w-[150px] flex-1" options={[{ value: '', label: 'Choose next status' }, ...nextOptions.map((status) => ({ value: status, label: status.replaceAll('_', ' ') }))]} />
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" disabled={!next || busy} onClick={() => {
                    if (!next) return
                    run(() => {
                      actions.advanceOrder(order.id, next, next === 'shipped' ? { name: courierName, tracking } : undefined)
                      setNext('')
                    })
                  }}>Update order <ArrowRight className="size-3.5" /></Button>
                </div>
                {next === 'shipped' && (
                  <div className="grid w-full gap-2 sm:grid-cols-2">
                    <Field label="Courier" value={courierName} onChange={setCourierName} placeholder="Pathao / Steadfast" />
                    <Field label="Tracking ID" value={tracking} onChange={setTracking} placeholder="PAT-..." />
                  </div>
                )}
              </div>
            )}

            {isAdmin && order.status === 'delivered' && order.paymentStatus !== 'paid' && (
              <div className="flex flex-wrap items-end gap-2 rounded-[10px] border border-line bg-surface-2/40 p-2.5">
                <Field label="COD remittance reference" value={reference} onChange={setReference} placeholder="Courier settlement ID" className="min-w-[220px] flex-1" />
                <Button size="sm" disabled={busy || reference.trim().length < 3} onClick={() => run(() => { actions.remitCod(order.id, reference); setReference('') })}>
                  <PackageCheck className="size-3.5" /> Record COD remittance
                </Button>
              </div>
            )}

            {isAdmin && order.paymentStatus === 'paid' && !order.settledAt && (
              <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-line bg-surface-2/40 p-2.5">
                <p className="flex-1 text-[11.5px] text-muted">
                  {returnOpen ? `Return window closes ${new Date(new Date(order.deliveredAt ?? Date.now()).getTime() + state.settings.returnWindowDays * 86400_000).toLocaleDateString()}.` : 'Return window closed; pending earnings can be released.'}
                </p>
                <Button size="sm" disabled={busy || returnOpen} onClick={() => run(() => actions.settleOrder(order.id))}>Release earnings</Button>
              </div>
            )}

            {isAdmin && order.paymentStatus === 'paid' && (
              <div className="flex flex-wrap items-end gap-2">
                <Field label="Refund / reversal reason" value={reason} onChange={setReason} placeholder="Required for audit" className="min-w-[220px] flex-1" />
                <Button size="sm" variant="danger" disabled={busy || reason.trim().length < 3} onClick={() => run(() => { actions.refundOrder(order.id, reason); setReason('') })}>Refund & reverse ledger</Button>
              </div>
            )}
          </div>
        )}

        <div className="mt-4 border-t border-line pt-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-faint">Activity</p>
          <ol className="mt-2 space-y-1.5">
            {order.activity.slice().reverse().map((event, index) => (
              <li key={`${event.at}-${index}`} className="flex gap-2 text-[11.5px]">
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-accent" />
                <span className="text-muted"><span className="font-medium text-fg">{event.action}</span> · {new Date(event.at).toLocaleString()}{event.meta ? ` · ${event.meta}` : ''}</span>
              </li>
            ))}
          </ol>
        </div>
      </Panel>
    </div>
  )
}

export function PlanCard({ plan, current, onSelect, actionLabel = 'Choose plan' }: { plan: Plan; current?: boolean; onSelect?: () => void; actionLabel?: string }) {
  return (
    <div className={current ? 'rounded-[14px] border-2 border-accent bg-surface p-4' : 'rounded-[14px] border border-line bg-surface p-4'}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[14px] font-semibold">{plan.name}</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{plan.description}</p>
        </div>
        {current && <Badge tone="good">Current</Badge>}
      </div>
      <p className="mt-3 text-[24px] font-semibold tabular-nums">{plan.monthly === 0 ? 'Free' : <><Money value={plan.monthly} /><span className="text-[11px] font-normal text-muted"> / month</span></>}</p>
      {plan.yearly > 0 && <p className="text-[10.5px] text-faint">Yearly <Money value={plan.yearly} /></p>}
      <ul className="mt-3 space-y-1 border-t border-line pt-2 text-[11px] text-muted">
        <li>{plan.productLimit} active products · {plan.orderLimit} orders / month</li>
        <li>{plan.landingPageLimit} landing pages · {plan.customDomain ? 'Custom domain' : 'Store subdomain only'}</li>
        <li>{plan.adsEnabled ? 'Advertising tools' : 'No advertising'} · {plan.trainingLevel} training</li>
      </ul>
      {onSelect && <Button className="mt-3 w-full" size="sm" variant={current ? 'secondary' : 'primary'} onClick={onSelect} disabled={current}>{current ? 'Active plan' : actionLabel}</Button>}
    </div>
  )
}

export function orderProfit(order: Order): number {
  return order.items.reduce((sum, item) => sum + (item.profit - item.referralCommission) * item.quantity, 0)
}

export function orderPending(order: Order): boolean {
  return order.paymentStatus === 'paid' && !order.settledAt && order.status !== 'refunded'
}

export function ShareLink({ path, label }: { path: string; label: string }) {
  const [copied, setCopied] = useState(false)
  const url = `${window.location.origin}${path}`
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url)
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1600)
        } catch {
          setCopied(false)
        }
      }}
      className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-line bg-surface px-2.5 text-[11px] hover:border-fg"
      title={url}
    >
      {copied ? <Check className="size-3.5 text-positive" /> : null}
      {copied ? 'Copied' : label}
    </button>
  )
}

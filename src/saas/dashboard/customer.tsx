import { LayoutDashboard, LifeBuoy, ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'

import { useSaas } from '../context'
import { Badge, Button, DashShell, Empty, Field, Money, Panel, Table, TextArea, statusTone } from '../ui'
import { orderProfit } from './shared'

const nav = [
  { key: 'overview', label: 'Overview', href: '/account', icon: LayoutDashboard },
  { key: 'orders', label: 'My orders', href: '/account/orders', icon: ShoppingBag },
  { key: 'support', label: 'Support', href: '/account/support', icon: LifeBuoy },
]

const titles: Record<string, [string, string]> = {
  overview: ['Your account', 'Orders, deliveries and support'],
  orders: ['My orders', 'Cash-on-delivery orders and their real status'],
  support: ['Support', 'Questions about an order or the marketplace'],
}

export function CustomerDashboard() {
  const { section = 'overview' } = useParams()
  const { state, session, user } = useSaas()
  const [title, subtitle] = titles[section] ?? titles.overview
  if (session.role !== 'customer') {
    return (
      <DashShell role={session.role} roleLabel="Account" nav={nav} active={section} title={title} subtitle={subtitle}>
        <Panel title="Sign in as a customer">
          <p className="text-[12.5px] leading-relaxed text-muted">You are previewing a {session.role.replace('_', ' ')} workspace. Use the account menu or the sign-in page to switch to a customer account.</p>
        </Panel>
      </DashShell>
    )
  }
  return (
    <DashShell role={session.role} roleLabel="Customer account" nav={nav} active={section} title={title} subtitle={subtitle}>
      {section === 'overview' && <CustomerOverview userId={user.id} />}
      {section === 'orders' && <CustomerOrders userId={user.id} />}
      {section === 'support' && <CustomerSupport userId={user.id} />}
      {!titles[section] && <Empty title="Section not found" body="Choose a section from the navigation." />}
      <span className="hidden">{state.orders.length}</span>
    </DashShell>
  )
}

function CustomerOverview({ userId }: { userId: string }) {
  const { state, user } = useSaas()
  const orders = state.orders.filter((o) => o.customerId === userId)
  return (
    <div className="space-y-3">
      <Panel title={`Hello, ${user.name}`} subtitle={user.email}>
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-[9px] border border-line bg-surface-2/40 p-3"><p className="text-[10px] uppercase tracking-[0.08em] text-faint">Orders</p><p className="mt-1 text-[20px] font-semibold">{orders.length}</p></div>
          <div className="rounded-[9px] border border-line bg-surface-2/40 p-3"><p className="text-[10px] uppercase tracking-[0.08em] text-faint">Paid</p><p className="mt-1 text-[20px] font-semibold">{orders.filter((o) => o.paymentStatus === 'paid').length}</p></div>
          <div className="rounded-[9px] border border-line bg-surface-2/40 p-3"><p className="text-[10px] uppercase tracking-[0.08em] text-faint">Open tickets</p><p className="mt-1 text-[20px] font-semibold">{state.tickets.filter((t) => t.userId === userId && !['resolved', 'closed'].includes(t.status)).length}</p></div>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-muted">Customer accounts do not need a subscription. Orders placed while signed in appear here; guest orders remain tied to the phone number you used at checkout.</p>
      </Panel>
      <Panel title="Recent orders">
        {orders.length === 0 ? <Empty title="No orders yet" body="Orders placed with this signed-in account appear here." /> : (
          <Table head={['Order', 'Store', 'Total', 'Status', 'Payment']}>
            {orders.slice().reverse().slice(0, 5).map((order) => (
              <tr key={order.id}>
                <td className="px-2 py-2 font-medium">{order.number}</td>
                <td className="px-2 py-2">{state.stores.find((s) => s.id === order.storeId)?.name}</td>
                <td className="px-2 py-2"><Money value={order.total} /></td>
                <td className="px-2 py-2"><Badge tone={statusTone(order.status)}>{order.status.replaceAll('_', ' ')}</Badge></td>
                <td className="px-2 py-2"><Badge tone={statusTone(order.paymentStatus)}>{order.paymentStatus.replaceAll('_', ' ')}</Badge></td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  )
}

function CustomerOrders({ userId }: { userId: string }) {
  const { state } = useSaas()
  const orders = state.orders.filter((o) => o.customerId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  if (orders.length === 0) return <Empty title="No orders" body="When you check out while signed in, the order and its delivery status appear here." />
  return (
    <div className="space-y-3">
      {orders.map((order) => (
        <Panel key={order.id} title={order.number} subtitle={`${state.stores.find((s) => s.id === order.storeId)?.name} · ${new Date(order.createdAt).toLocaleDateString()}`} action={<Badge tone={statusTone(order.status)}>{order.status.replaceAll('_', ' ')}</Badge>}>
          <div className="space-y-1 text-[12px]">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-2"><span>{item.name.en} × {item.quantity}</span><Money value={item.sellingPrice * item.quantity} /></div>
            ))}
            <div className="flex justify-between border-t border-line pt-1 font-semibold"><span>Cash on delivery</span><Money value={order.total} /></div>
            <p className="text-[10.5px] text-muted">Deliver to {order.customerName}, {order.address}, {order.city}. {order.courier ? `Courier ${order.courier.name}, tracking ${order.courier.tracking}.` : 'Courier details appear after dispatch.'}</p>
            {order.paymentStatus === 'paid' && <p className="text-[10.5px] text-positive">Payment verified by the platform.</p>}
          </div>
          <span className="hidden">{orderProfit(order)}</span>
        </Panel>
      ))}
    </div>
  )
}

function CustomerSupport({ userId }: { userId: string }) {
  const { state, actions } = useSaas()
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [openId, setOpenId] = useState('')
  const tickets = state.tickets.filter((t) => t.userId === userId)
  return (
    <div className="space-y-3">
      <Panel title="Contact support" subtitle="Your conversation is private to you and platform staff">
        <div className="grid gap-2">
          <Field label="Subject" value={subject} onChange={setSubject} />
          <TextArea label="Message" value={body} onChange={setBody} />
          {error && <p className="text-[11px] text-[#8d3f27]">{error}</p>}
          <Button size="sm" onClick={() => {
            setError('')
            try { const ticket = actions.createTicket({ subject, category: 'order', priority: 'normal', body }); setSubject(''); setBody(''); setOpenId(ticket.id) }
            catch (err) { setError(err instanceof Error ? err.message : 'Could not create ticket') }
          }}>Send request</Button>
        </div>
      </Panel>
      {tickets.length === 0 ? <Empty title="No tickets" body="Order questions and support replies appear here." /> : tickets.map((ticket) => (
        <Panel key={ticket.id} title={ticket.subject} subtitle={`${ticket.status} · ${new Date(ticket.createdAt).toLocaleDateString()}`} action={<Button size="sm" variant="ghost" onClick={() => setOpenId(openId === ticket.id ? '' : ticket.id)}>{openId === ticket.id ? 'Hide' : 'Open'}</Button>}>
          {openId === ticket.id && (
            <>
              <div className="space-y-2">
                {ticket.messages.filter((m) => !m.internal).map((message) => (
                  <div key={message.id} className={`rounded-[8px] p-2.5 text-[12px] ${['admin', 'super_admin', 'staff'].includes(message.senderRole) ? 'bg-accent-soft/40' : 'bg-surface-2/60'}`}>
                    <p className="text-[9.5px] text-faint">{message.senderRole} · {new Date(message.at).toLocaleString()}</p>
                    <p className="mt-1">{message.body}</p>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex gap-2"><Field label="Reply" value={body} onChange={setBody} className="flex-1" /><div className="flex items-end"><Button size="sm" onClick={() => { actions.replyTicket(ticket.id, body); setBody('') }}>Send</Button></div></div>
            </>
          )}
        </Panel>
      ))}
    </div>
  )
}

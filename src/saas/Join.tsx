import { ArrowRight, BadgeCheck, Check, ShieldCheck, Store, UserRound, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'

import { useSaas } from './context'
import type { Role } from './engine'
import { useI18n } from '../app/lib/i18n'
import { Button, Field, Money, Panel } from './ui'

export function Join() {
  const { state, actions } = useSaas()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const initialRole = (params.get('role') as Role | null) ?? 'reseller'
  const [role, setRole] = useState<'reseller' | 'seller' | 'customer'>(initialRole === 'seller' || initialRole === 'customer' ? initialRole : 'reseller')
  const [error, setError] = useState('')
  const [reseller, setReseller] = useState({
    name: '', email: '', phone: '', address: '', storeName: '', slug: '',
    planId: params.get('plan') ?? 'plan_pro', referralCode: params.get('ref') ?? '',
  })
  const [seller, setSeller] = useState({ name: '', email: '', phone: '', businessName: '', address: '', city: 'Dhaka' })
  const [customer, setCustomer] = useState({ name: '', email: '', phone: '' })
  const plans = state.plans.filter((p) => p.active && !p.archived && p.audience !== 'seller')
  const referral = reseller.referralCode
    ? state.resellers.find((r) => r.referralCode.toUpperCase() === reseller.referralCode.trim().toUpperCase())
    : null

  const submit = () => {
    setError('')
    try {
      if (role === 'reseller') {
        actions.registerReseller(reseller)
        navigate('/reseller/dashboard')
      } else if (role === 'seller') {
        actions.registerSeller(seller)
        navigate('/seller')
      } else {
        actions.registerCustomer(customer)
        navigate('/account')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.')
    }
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="grid min-h-screen lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="relative hidden overflow-hidden bg-ink p-10 text-[#eee5d7] lg:flex lg:flex-col">
          <Link to="/" className="font-display text-[30px] leading-none">Bazario</Link>
          <div className="my-auto max-w-md">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#b9a98f]">The reseller marketplace</p>
            <h1 className="font-display mt-3 text-[52px] leading-[0.98] text-balance">Your own store. Real products. Honest money.</h1>
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-[#b9ae9e]">Approved suppliers hold the stock. You choose the products and the selling price. The ledger tracks every taka — including the 5% platform markup and 1% referral reward.</p>
            <div className="mt-7 space-y-2.5">
              {[
                ['Supplier-backed inventory', 'No need to buy stock upfront.'],
                ['A store that is yours', 'Slug, theme, landing pages and custom domain on Pro.'],
                ['Withdraw only what cleared', 'Profit becomes available after delivery and the return window.'],
              ].map(([title, body]) => (
                <div key={title} className="flex items-start gap-2.5 text-[11.5px]"><Check className="mt-0.5 size-4 shrink-0 text-[#c9a06b]" /><span><strong className="block font-medium text-white">{title}</strong><span className="text-[#b9ae9e]">{body}</span></span></div>
              ))}
            </div>
          </div>
          <p className="text-[10px] text-[#8f8474]">Bazario · Built for Bangladesh · BDT</p>
        </aside>

        <main className="px-4 py-6 sm:px-8 sm:py-10">
          <div className="mx-auto max-w-[660px]">
            <div className="flex items-center justify-between gap-3">
              <Link to="/" className="font-display text-[26px] text-fg lg:hidden">Bazario</Link>
              <Link to="/login" className="ml-auto text-[11.5px] text-accent hover:underline">Already have an account? Sign in</Link>
            </div>
            <h1 className="font-display mt-6 text-[34px] leading-tight sm:text-[42px]">Create your account</h1>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">Choose how you want to use Bazario. Customers never need a subscription.</p>

            <div className="mt-5 grid grid-cols-3 gap-2">
              {([
                ['reseller', 'Reseller', Wallet],
                ['seller', 'Seller', Store],
                ['customer', 'Customer', UserRound],
              ] as const).map(([value, label, Icon]) => (
                <button key={value} type="button" onClick={() => setRole(value)} className={`flex items-center gap-2 rounded-[10px] border p-2.5 text-left text-[12px] ${role === value ? 'border-accent bg-accent-soft/40 font-medium' : 'border-line bg-surface'}`}>
                  <Icon className="size-4 text-accent" /> {label}
                </button>
              ))}
            </div>

            {role === 'reseller' && (
              <div className="mt-4 space-y-3">
                <Panel title="Reseller account" subtitle="Requires account creation and a plan. Admin approval publishes the store.">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <Field label="Full name" value={reseller.name} onChange={(value) => setReseller({ ...reseller, name: value })} />
                    <Field label="Email" type="email" value={reseller.email} onChange={(value) => setReseller({ ...reseller, email: value })} />
                    <Field label="Mobile number" value={reseller.phone} onChange={(value) => setReseller({ ...reseller, phone: value })} placeholder="01XXXXXXXXX" />
                    <Field label="Business address" value={reseller.address} onChange={(value) => setReseller({ ...reseller, address: value })} />
                    <Field label="Store name" value={reseller.storeName} onChange={(value) => setReseller({ ...reseller, storeName: value, slug: value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) })} />
                    <Field label="Store slug" value={reseller.slug} onChange={(value) => setReseller({ ...reseller, slug: value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} hint={`bazario.app/s/${reseller.slug || 'your-store'}`} />
                    <Field label="Referral code (optional)" value={reseller.referralCode} onChange={(value) => setReseller({ ...reseller, referralCode: value.toUpperCase() })} />
                  </div>
                  {referral && <p className="mt-2 rounded-[7px] bg-[#e5f0e8] px-2.5 py-1.5 text-[10.5px] text-[#2f6b4f]">Referred by {referral.storeName} · reward applies to eligible realised profit only.</p>}
                  {reseller.referralCode && !referral && <p className="mt-2 text-[10.5px] text-[#8d3f27]">That referral code is not recognised. You can continue without one.</p>}
                </Panel>
                <Panel title="Choose a plan" subtitle="Paid plans stay pending until an admin verifies payment. Free activates immediately.">
                  <div className="grid gap-2 sm:grid-cols-3">
                    {plans.map((plan) => (
                      <button key={plan.id} type="button" onClick={() => setReseller({ ...reseller, planId: plan.id })} className={`rounded-[10px] border p-3 text-left ${reseller.planId === plan.id ? 'border-accent bg-accent-soft/40' : 'border-line bg-surface'}`}>
                        <span className="flex items-center justify-between text-[12.5px] font-medium">{plan.name}{reseller.planId === plan.id && <BadgeCheck className="size-4 text-accent" />}</span>
                        <span className="mt-1 block text-[18px] font-semibold">{plan.monthly === 0 ? 'Free' : <Money value={plan.monthly} />}</span>
                        <span className="mt-1 block text-[10px] leading-relaxed text-muted">{plan.productLimit} products · {plan.landingPageLimit} pages · {plan.customDomain ? 'custom domain' : 'storefront only'}</span>
                      </button>
                    ))}
                  </div>
                </Panel>
              </div>
            )}

            {role === 'seller' && (
              <div className="mt-4">
                <Panel title="Seller application" subtitle="Seller registration requires Super Admin approval before products go live.">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <Field label="Full name" value={seller.name} onChange={(value) => setSeller({ ...seller, name: value })} />
                    <Field label="Email" type="email" value={seller.email} onChange={(value) => setSeller({ ...seller, email: value })} />
                    <Field label="Mobile number" value={seller.phone} onChange={(value) => setSeller({ ...seller, phone: value })} />
                    <Field label="Business name" value={seller.businessName} onChange={(value) => setSeller({ ...seller, businessName: value })} />
                    <Field label="Business address" value={seller.address} onChange={(value) => setSeller({ ...seller, address: value })} />
                    <Field label="City" value={seller.city} onChange={(value) => setSeller({ ...seller, city: value })} />
                  </div>
                  <p className="mt-3 rounded-[8px] bg-surface-2/60 px-2.5 py-2 text-[10.5px] leading-relaxed text-muted">Payout and verification details are added after review. Supplier payables are created only when COD is recorded and released after the return window.</p>
                </Panel>
              </div>
            )}

            {role === 'customer' && (
              <div className="mt-4">
                <Panel title="Customer account" subtitle="Shop any store without a subscription. Guest checkout is also available.">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <Field label="Full name" value={customer.name} onChange={(value) => setCustomer({ ...customer, name: value })} />
                    <Field label="Email" type="email" value={customer.email} onChange={(value) => setCustomer({ ...customer, email: value })} />
                    <Field label="Mobile number" value={customer.phone} onChange={(value) => setCustomer({ ...customer, phone: value })} />
                  </div>
                </Panel>
              </div>
            )}

            {error && <p className="mt-3 rounded-[8px] bg-[#fbeee8] px-3 py-2 text-[11.5px] text-[#8d3f27]">{error}</p>}
            <Button className="mt-4 w-full" onClick={submit}>Create {role} account <ArrowRight className="size-3.5" /></Button>
            <p className="mt-2 text-center text-[10px] leading-relaxed text-faint">
              Local preview: this creates a demo account in this browser only. No request is sent to Supabase and no real identity is verified. Never enter a real password here.
            </p>
            <p className="mt-4 text-center text-[10.5px] text-muted">{t('By continuing you agree to marketplace conduct, honest pricing and the return policy.', 'চালিয়ে যাওয়ার মাধ্যমে আপনি মার্কেটপ্লেসের নীতিমালা ও রিটার্ন পলিসিতে সম্মত হচ্ছেন।')}</p>
          </div>
        </main>
      </div>
    </div>
  )
}

export function Login() {
  const { state, actions } = useSaas()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const users = state.users.filter((u) => ['super_admin', 'admin', 'seller', 'reseller', 'customer'].includes(u.role))

  const open = (userId: string) => {
    const user = state.users.find((u) => u.id === userId)
    if (!user) return
    actions.switchRole(user.id)
    navigate(user.role === 'seller' ? '/seller' : user.role === 'reseller' ? '/reseller/dashboard' : ['super_admin', 'admin', 'staff'].includes(user.role) ? '/admin' : '/account')
  }

  return (
    <div className="min-h-screen bg-bg px-4 py-8 sm:py-14">
      <div className="mx-auto max-w-[760px]">
        <Link to="/" className="font-display text-[28px]">Bazario</Link>
        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <h1 className="font-display text-[42px] leading-[1.02]">Welcome back.</h1>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">Switch between the local preview accounts below. This build has no live authentication: the SQL policies exist, but no session or profile is read from Supabase.</p>
            <div className="mt-4 space-y-2">
              <Field label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" />
              <div className="rounded-[9px] border border-[#e5d5b8] bg-[#f7edd8] p-3 text-[10.5px] leading-relaxed text-[#6f5521]">
                <strong>No live authentication in this build.</strong> Enter a seeded email to open that local preview, or choose a role below. Nothing is sent to Supabase and no password is requested or stored.
              </div>
              <Button className="w-full" onClick={() => {
                const user = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
                if (user) open(user.id)
                else setMessage('No preview user with that email. Choose a role below or create an account.')
              }}>Continue</Button>
              {message && <p className="text-[11px] text-[#8d3f27]">{message}</p>}
              <Link to="/join" className="block text-center text-[11px] text-accent hover:underline">Create a new account</Link>
            </div>
          </div>
          <div>
            <Panel title="Preview roles" subtitle="Switch between seeded accounts to inspect each workspace">
              <div className="space-y-1.5">
                {users.map((user) => (
                  <button key={user.id} type="button" onClick={() => open(user.id)} className="flex w-full items-center gap-2.5 rounded-[8px] border border-line bg-surface px-2.5 py-2 text-left hover:border-line-strong">
                    <span className="grid size-8 place-items-center rounded-full bg-surface-2 text-[10px] font-semibold">{user.name.slice(0, 2).toUpperCase()}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[12px] font-medium">{user.name}</span><span className="block truncate text-[10px] text-faint">{user.email} · {user.role.replace('_', ' ')}</span></span>
                    <ShieldCheck className="size-3.5 text-positive" />
                  </button>
                ))}
              </div>
              <p className="mt-2 flex items-center gap-1 text-[9.5px] text-faint"><ShieldCheck className="size-3" /> Preview sessions do not represent production authentication.</p>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  )
}

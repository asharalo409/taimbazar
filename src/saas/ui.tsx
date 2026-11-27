import { AnimatePresence, motion } from 'motion/react'
import {
  Bell, ChevronDown, LogOut, Menu, RotateCcw, ShieldCheck, X,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'

import { taka, type Role } from './engine'
import { useSaas } from './context'
import { useI18n } from '../app/lib/i18n'
import { cx } from '../app/lib/cx'

export function Money({ value, className }: { value: number; className?: string }) {
  const { money } = useI18n()
  return <span className={cx('tabular-nums', className)}>{money(taka(value))}</span>
}

export function Button({
  children, onClick, variant = 'primary', size = 'md', type = 'button', disabled, className,
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
  type?: 'button' | 'submit'
  disabled?: boolean
  className?: string
}) {
  const styles = {
    primary: 'bg-fg text-bg hover:bg-[#332f28] disabled:bg-faint',
    secondary: 'border border-line-strong bg-surface text-fg hover:border-fg',
    ghost: 'text-muted hover:bg-surface-2 hover:text-fg',
    danger: 'border border-[#c98f7d] bg-[#fbeee8] text-[#8d3f27] hover:bg-[#f6e2d9]',
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cx(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[9px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        size === 'sm' ? 'h-8 px-3 text-[12px]' : 'h-10 px-4 text-[13px]',
        styles[variant],
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Field({
  label, value, onChange, type = 'text', placeholder, min, hint, required, className,
}: {
  label: string
  value: string | number
  onChange: (value: string) => void
  type?: 'text' | 'number' | 'email' | 'url' | 'date' | 'password'
  placeholder?: string
  min?: number
  hint?: string
  required?: boolean
  className?: string
}) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block text-[11.5px] font-medium text-muted">{label}</span>
      <input
        className="field h-10 text-[13.5px]"
        type={type}
        value={value}
        min={min}
        required={required}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint && <span className="mt-1 block text-[10.5px] leading-relaxed text-faint">{hint}</span>}
    </label>
  )
}

export function TextArea({
  label, value, onChange, rows = 3, placeholder,
}: { label: string; value: string; onChange: (value: string) => void; rows?: number; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11.5px] font-medium text-muted">{label}</span>
      <textarea
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-[9px] border border-line-strong bg-surface px-3 py-2 text-[13.5px] outline-none transition-colors focus:border-fg"
      />
    </label>
  )
}

export function SelectField({
  label, value, onChange, options, className,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  className?: string
}) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block text-[11.5px] font-medium text-muted">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-[9px] border border-line-strong bg-surface px-2.5 text-[13px] outline-none focus:border-fg"
      >
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  )
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (value: boolean) => void; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 rounded-[10px] border border-line bg-surface px-3 py-2.5">
      <span>
        <span className="block text-[12.5px] font-medium">{label}</span>
        {hint && <span className="mt-0.5 block text-[10.5px] leading-relaxed text-faint">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cx('mt-0.5 h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors', checked ? 'bg-positive' : 'bg-line-strong')}
      >
        <span className={cx('block size-4 rounded-full bg-white transition-transform', checked && 'translate-x-4')} />
      </button>
    </label>
  )
}

export function Panel({
  title, subtitle, action, children, className,
}: { title?: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('card-surface overflow-hidden', className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-3.5 sm:px-5">
          <div>
            {title && <h2 className="text-[14.5px] font-semibold tracking-[-0.01em]">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  )
}

export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: string; tone?: 'positive' | 'accent' }) {
  return (
    <div className="rounded-[13px] border border-line bg-surface px-3.5 py-3">
      <p className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-faint">{label}</p>
      <p className={cx('mt-1.5 text-[20px] font-semibold tracking-[-0.02em] tabular-nums', tone === 'positive' && 'text-positive', tone === 'accent' && 'text-accent-ink')}>{value}</p>
      {note && <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{note}</p>}
    </div>
  )
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'info' }) {
  const tones = {
    neutral: 'bg-surface-2 text-muted',
    good: 'bg-[#e5f0e8] text-[#2f6b4f]',
    warn: 'bg-[#f9eed6] text-[#8a641b]',
    bad: 'bg-[#fae3db] text-[#9a3f28]',
    info: 'bg-[#e4ebf2] text-[#355a72]',
  }
  return <span className={cx('inline-flex items-center rounded-[5px] px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap capitalize', tones[tone])}>{children}</span>
}

export function statusTone(value: string): 'neutral' | 'good' | 'warn' | 'bad' | 'info' {
  if (['approved', 'active', 'paid', 'delivered', 'resolved', 'available'].includes(value)) return 'good'
  if (['pending', 'pending_payment', 'cod_pending', 'in_progress', 'shipped', 'processing', 'trialing'].includes(value)) return 'warn'
  if (['rejected', 'suspended', 'cancelled', 'refunded', 'returned', 'failed', 'disputed'].includes(value)) return 'bad'
  if (['confirmed', 'ready_to_ship', 'open', 'waiting'].includes(value)) return 'info'
  return 'neutral'
}

export function BarChart({ data, height = 140, label }: { data: { label: string; value: number }[]; height?: number; label?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div role="img" aria-label={label ?? 'Bar chart'}>
      <div className="flex items-end gap-2" style={{ height }}>
        {data.map((row) => (
          <div key={row.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className="text-[9.5px] tabular-nums text-faint opacity-0 transition-opacity group-hover:opacity-100">
              {row.value ? Math.round(taka(row.value)).toLocaleString('en-US') : ''}
            </span>
            <div
              className="w-full max-w-[38px] rounded-t-[5px] bg-accent/75 transition-colors group-hover:bg-accent"
              style={{ height: `${Math.max(row.value ? 4 : 1, (row.value / max) * 100)}%` }}
            />
            <span className="text-[9.5px] text-faint">{row.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="-mx-1 overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left text-[12.5px]">
        <thead>
          <tr className="border-b border-line text-[10px] uppercase tracking-[0.08em] text-faint">
            {head.map((cell) => <th key={cell} className="whitespace-nowrap px-2 py-2 font-medium">{cell}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-line/80">{children}</tbody>
      </table>
    </div>
  )
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-ink/45 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }}
            onClick={(event) => event.stopPropagation()}
            className={cx('my-8 w-full rounded-[18px] border border-line bg-bg shadow-lift', wide ? 'max-w-3xl' : 'max-w-lg')}
          >
            <header className="flex items-center justify-between border-b border-line px-4 py-3.5">
              <h2 className="font-display text-[22px] leading-none">{title}</h2>
              <button type="button" aria-label="Close" onClick={onClose} className="grid size-8 place-items-center rounded-full hover:bg-surface-2">
                <X className="size-4" />
              </button>
            </header>
            <div className="max-h-[75vh] overflow-y-auto p-4 sm:p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function PreviewNotice() {
  return (
    <div className="border-b border-[#e5d5b8] bg-[#f7edd8] px-4 py-2 text-center text-[11px] leading-relaxed text-[#6f5521]">
      <strong>Local preview only.</strong> Every account, order, payment and ledger entry is stored in this browser with <code>localStorage</code>; nothing is read from or written to Supabase. The SQL migrations are an unapplied production blueprint — see README before treating any screen as live.
    </div>
  )
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-[12px] border border-dashed border-line-strong bg-surface/60 px-4 py-8 text-center">
      <p className="text-[13.5px] font-medium">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-muted">{body}</p>
      {action && <div className="mt-3 flex justify-center">{action}</div>}
    </div>
  )
}

export interface ShellNav {
  key: string
  label: string
  href: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
}

export function DashShell({
  role, roleLabel, nav, active, title, subtitle, children,
}: {
  role: Role
  roleLabel: string
  nav: ShellNav[]
  active: string
  title: string
  subtitle: string
  children: ReactNode
}) {
  const { state, user, session, actions } = useSaas()
  const [mobileNav, setMobileNav] = useState(false)
  const [userMenu, setUserMenu] = useState(false)
  const [notifications, setNotifications] = useState(false)
  const navigate = useNavigate()
  const mine = state.notifications.filter((n) => n.userId === session.userId)
  const unread = mine.filter((n) => !n.read).length
  const demoUsers = state.users.filter((u) => u.role !== 'customer')

  return (
    <div className="min-h-screen bg-bg" data-workspace={role}>
      <PreviewNotice />
      <div className="mx-auto flex max-w-[1500px]">
        <aside className="sticky top-0 hidden h-screen w-[228px] shrink-0 flex-col border-r border-line bg-ink px-3 py-4 text-[#e8e0d3] lg:flex">
          <Link to="/" className="flex items-center gap-2 px-2 pb-4">
            <span className="round grid size-8 place-items-center rounded-[9px] bg-accent text-white">
              <span className="font-display text-[19px] leading-none">B</span>
            </span>
            <span>
              <span className="block font-display text-[21px] leading-none">Bazario</span>
              <span className="mt-0.5 block text-[8px] uppercase tracking-[0.2em] text-[#a99d8a]">{roleLabel}</span>
            </span>
          </Link>
          <nav className="mt-2 flex flex-1 flex-col gap-0.5 overflow-y-auto scrollbar-none">
            {nav.map((item) => (
              <Link
                key={item.key}
                to={item.href}
                className={cx(
                  'flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 text-[12.5px] transition-colors',
                  active === item.key ? 'bg-white/10 font-medium text-white' : 'text-[#b9ae9e] hover:bg-white/5 hover:text-white',
                )}
              >
                <item.icon className="size-4" strokeWidth={1.7} />
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 rounded-[10px] border border-white/10 bg-white/5 p-2.5">
            <p className="text-[10px] uppercase tracking-[0.12em] text-[#9f9382]">Signed in as</p>
            <p className="mt-1 truncate text-[12px] font-medium text-white">{user.name}</p>
            <p className="truncate text-[10px] text-[#b9ae9e]">{session.preview ? 'Preview session' : user.email}</p>
            <div className="mt-2 flex gap-1">
              <button type="button" onClick={() => navigate('/login')} className="flex h-7 flex-1 items-center justify-center gap-1 rounded-[6px] bg-white/10 text-[10px] hover:bg-white/15">
                <LogOut className="size-3" /> Switch
              </button>
              <button type="button" onClick={() => actions.resetDemo()} title="Reset demo data" className="grid size-7 place-items-center rounded-[6px] bg-white/10 hover:bg-white/15">
                <RotateCcw className="size-3" />
              </button>
            </div>
          </div>
          <Link to="/" className="mt-2 text-center text-[10px] text-[#9f9382] hover:text-white">← Back to marketplace</Link>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur-lg">
            <div className="flex min-h-[58px] items-center gap-2 px-3 sm:px-5">
              <button type="button" aria-label="Open dashboard menu" onClick={() => setMobileNav(true)} className="grid size-9 place-items-center rounded-full hover:bg-surface-2 lg:hidden">
                <Menu className="size-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-[16px] font-semibold tracking-[-0.015em] sm:text-[18px]">{title}</h1>
                <p className="truncate text-[10.5px] text-muted">{subtitle}</p>
              </div>
              <div className="ml-auto flex items-center gap-1">
                <div className="relative">
                  <button type="button" onClick={() => { setNotifications((v) => !v); if (!notifications) actions.markNotificationsRead() }} className="relative grid size-9 place-items-center rounded-full hover:bg-surface-2" aria-label="Notifications">
                    <Bell className="size-[18px]" strokeWidth={1.7} />
                    {unread > 0 && <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-accent text-[9px] font-semibold text-white">{unread}</span>}
                  </button>
                  {notifications && (
                    <div className="absolute right-0 top-[calc(100%+6px)] z-40 w-[min(340px,90vw)] overflow-hidden rounded-[12px] border border-line bg-surface shadow-lift">
                      <p className="border-b border-line px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-faint">Notifications</p>
                      <div className="max-h-72 overflow-y-auto">
                        {mine.length === 0 ? <p className="px-3 py-6 text-center text-[12px] text-muted">Nothing new.</p> : mine.slice(0, 12).map((n) => (
                          <div key={n.id} className="border-b border-line/70 px-3 py-2.5 last:border-0">
                            <p className="text-[12px] font-medium">{n.title}</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{n.body}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="relative">
                  <button type="button" onClick={() => setUserMenu((v) => !v)} className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface pl-1 pr-2">
                    <span className="grid size-7 place-items-center rounded-full bg-surface-2 text-[10px] font-semibold">{user.name.slice(0, 2).toUpperCase()}</span>
                    <ChevronDown className="size-3.5 text-muted" />
                  </button>
                  {userMenu && (
                    <div className="absolute right-0 top-[calc(100%+6px)] z-40 w-64 rounded-[12px] border border-line bg-surface p-2 shadow-lift">
                      <p className="px-2 py-1 text-[10px] uppercase tracking-[0.1em] text-faint">Preview as</p>
                      {demoUsers.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => { actions.switchRole(u.id); setUserMenu(false); navigate(u.role === 'seller' ? '/seller' : u.role === 'reseller' ? '/reseller/dashboard' : '/admin') }}
                          className={cx('flex w-full items-center justify-between gap-2 rounded-[7px] px-2 py-1.5 text-left text-[11.5px] hover:bg-surface-2', u.id === session.userId && 'bg-surface-2')}
                        >
                          <span className="truncate">{u.name}<span className="block text-[9.5px] text-faint">{u.role.replace('_', ' ')}</span></span>
                          {u.id === session.userId && <ShieldCheck className="size-3.5 text-positive" />}
                        </button>
                      ))}
                      <Link to="/login" className="mt-1 flex h-7 items-center justify-center rounded-[6px] border border-line text-[10.5px] text-muted">All roles & sign in</Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <nav className="flex gap-1 overflow-x-auto border-t border-line/70 px-2 py-1.5 scrollbar-none lg:hidden">
              {nav.map((item) => (
                <Link key={item.key} to={item.href} className={cx('flex h-7 shrink-0 items-center gap-1.5 rounded-[7px] px-2 text-[11px]', active === item.key ? 'bg-fg text-bg' : 'text-muted')}>
                  <item.icon className="size-3.5" strokeWidth={1.8} />{item.label}
                </Link>
              ))}
            </nav>
          </header>
          <main className="p-3 pb-16 sm:p-5">{children}</main>
        </div>
      </div>

      <AnimatePresence>
        {mobileNav && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] bg-ink/40 lg:hidden" onClick={() => setMobileNav(false)}>
            <motion.aside initial={{ x: -20 }} animate={{ x: 0 }} exit={{ x: -20 }} onClick={(e) => e.stopPropagation()} className="h-full w-[82%] max-w-[290px] overflow-y-auto bg-ink p-3 text-[#e8e0d3]">
              <div className="flex items-center justify-between px-1 pb-4">
                <span className="font-display text-[22px]">Bazario</span>
                <button type="button" onClick={() => setMobileNav(false)} aria-label="Close"><X className="size-5" /></button>
              </div>
              {nav.map((item) => (
                <Link key={item.key} to={item.href} onClick={() => setMobileNav(false)} className={cx('flex h-10 items-center gap-2 rounded-[8px] px-2.5 text-[13px]', active === item.key ? 'bg-white/10 text-white' : 'text-[#b9ae9e]')}>
                  <item.icon className="size-4" />{item.label}
                </Link>
              ))}
              <button type="button" onClick={() => actions.resetDemo()} className="mt-4 flex h-9 w-full items-center justify-center gap-1.5 rounded-[8px] border border-white/15 text-[11px]"><RotateCcw className="size-3.5" /> Reset preview data</button>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

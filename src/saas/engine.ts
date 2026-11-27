// Bazario SaaS financial engine.
//
// Money is held in integer poisha (1 BDT = 100 poisha). Nothing here is
// cosmetic: orders, markups, referral rewards, wallets, withdrawals and
// settlement all run through the same double-entry ledger. Balances are always
// derived from journal lines, never stored and overwritten.
//
// The SQL migration (supabase/migrations/*financial_engine.sql) implements the
// same rules inside Postgres. This module powers the clearly-labelled local
// preview workspace when no Supabase project is configured.

export type Id = string
export type Localized = { bn: string; en: string }
export type Role = 'super_admin' | 'admin' | 'staff' | 'seller' | 'reseller' | 'customer'
export type OrderStatus =
  | 'pending' | 'confirmed' | 'processing' | 'ready_to_ship' | 'shipped'
  | 'delivered' | 'cancelled' | 'returned' | 'refunded'
export type PaymentStatus = 'unpaid' | 'cod_pending' | 'paid' | 'refunded'
export type PaymentMode = 'centralized' | 'direct'
export type Verification = 'pending' | 'approved' | 'rejected' | 'suspended'

export const bdt = (taka: number) => Math.round(taka * 100)
export const taka = (poisha: number) => poisha / 100

export interface Settings {
  platformName: string
  markupPercent: number
  referralPercent: number
  referralEnabled: boolean
  distributionEnabled: boolean
  defaultPaymentMode: PaymentMode
  gatewayFeePercent: number
  returnWindowDays: number
  minWithdrawal: number
  deliveryDhaka: number
  deliveryOutside: number
  allowResellerConfirm: boolean
  allowResellerCancel: boolean
  mediaMaxUploadMb: number
  mediaRequireApproval: boolean
  adminMediaStorageMb: number
}

export interface Plan {
  id: Id
  code: string
  name: string
  description: string
  audience: 'seller' | 'reseller' | 'both'
  monthly: number
  yearly: number
  productLimit: number
  orderLimit: number
  storeLimit: number
  landingPageLimit: number
  themeLimit: number
  storageMb: number
  customDomain: boolean
  adsEnabled: boolean
  analyticsEnabled: boolean
  trainingLevel: 'free' | 'pro' | 'premium'
  prioritySupport: boolean
  storeCustomization: boolean
  active: boolean
  archived: boolean
}

export interface Subscription {
  id: Id
  userId: Id
  role: 'seller' | 'reseller'
  planId: Id
  status: 'trialing' | 'active' | 'pending_payment' | 'expired' | 'cancelled'
  cycle: 'monthly' | 'yearly'
  price: number
  startedAt: string | null
  endsAt: string | null
}

export interface Seller {
  id: Id
  userId: Id
  businessName: string
  address: string
  city: string
  phone: string
  email: string
  status: Verification
  payout: string
  createdAt: string
}

export interface Reseller {
  id: Id
  userId: Id
  fullName: string
  storeName: string
  phone: string
  email: string
  address: string
  status: Verification
  planId: Id
  referralCode: string
  referrerId?: Id
  payout: string
  createdAt: string
}

export interface Store {
  id: Id
  resellerId: Id
  name: string
  slug: string
  logoText: string
  logoUrl?: string
  cover: string
  tagline: string
  description: string
  contact: { phone: string; email: string; address: string }
  socials: { facebook: string; instagram: string; whatsapp: string }
  colors: { primary: string; accent: string; surface: string }
  typography: 'editorial' | 'modern' | 'classic'
  nav: { label: string; pageSlug: string }[]
  footer: string
  seo: { title: string; description: string }
  themeId: Id
  published: boolean
  blocks: LandingBlock[]
}

export interface Product {
  id: Id
  sellerId: Id
  name: Localized
  category: string
  image: string
  images?: string[]
  videoUrl?: string
  basePrice: number
  stock: number
  active: boolean
  resaleEnabled: boolean
  short: Localized
  minSellingPrice?: number
  maxSellingPrice?: number
  fixedFee: number
  markupPercent?: number
}

export interface MarkupRule {
  id: Id
  scope: 'global' | 'product' | 'seller' | 'reseller'
  targetId?: Id
  percent: number
  active: boolean
}

export interface ResellerProduct {
  id: Id
  resellerId: Id
  storeId: Id
  productId: Id
  sellingPrice: number
  active: boolean
  clicks: number
  ordersCount: number
}

export interface OrderItem {
  id: Id
  productId: Id
  sellerId: Id
  resellerId: Id
  name: Localized
  quantity: number
  sellerCost: number
  markupPercent: number
  platformMarkup: number
  resellerBasePrice: number
  sellingPrice: number
  profit: number
  referralRate: number
  referralCommission: number
  fixedFee: number
}

export interface Order {
  id: Id
  number: string
  idempotencyKey?: string
  customerId?: Id
  customerName: string
  customerPhone: string
  customerEmail: string
  address: string
  city: string
  zone: 'dhaka' | 'outside'
  resellerId: Id
  storeId: Id
  sellerIds: Id[]
  paymentMode: PaymentMode
  paymentStatus: PaymentStatus
  status: OrderStatus
  items: OrderItem[]
  subtotal: number
  delivery: number
  total: number
  createdAt: string
  confirmedAt?: string
  deliveredAt?: string
  settledAt?: string
  courier?: { name: string; tracking: string }
  confirmations: { actorId: Id; role: string; decision: string; at: string }[]
  activity: { actorId: Id; action: string; at: string; meta?: string }[]
}

export interface JournalLine {
  account: string
  partyId?: Id
  debit?: number
  credit?: number
  memo?: string
}

export interface JournalEntry {
  id: Id
  key: string
  type: string
  orderId?: Id
  memo: string
  createdAt: string
  lines: JournalLine[]
}

export interface CustomDomain {
  id: Id
  resellerId: Id
  storeId: Id
  domain: string
  status: 'pending' | 'verified' | 'failed'
  token: string
  createdAt: string
}

export interface CourierReconciliation {
  id: Id
  orderId: Id
  reference: string
  collected: number
  remitted: number
  fees: number
  difference: number
  status: 'matched' | 'disputed'
  at: string
}

export interface Withdrawal {
  id: Id
  userId: Id
  role: 'seller' | 'reseller'
  amount: number
  method: string
  reference: string
  status: 'pending' | 'paid' | 'rejected'
  requestedAt: string
  breakdown: Record<string, number>
  reason?: string
}

export interface Theme {
  id: Id
  name: string
  description: string
  category: string
  tier: 'free' | 'pro' | 'premium'
  colors: { primary: string; accent: string; surface: string }
  typography: 'editorial' | 'modern' | 'classic'
  published: boolean
  active: boolean
}

export interface LandingBlock {
  id: Id
  type: 'hero' | 'heading' | 'text' | 'image' | 'product' | 'cta' | 'testimonial' | 'spacer' | 'gallery' | 'video' | 'promo'
  content: Record<string, string>
}

export type MediaKind = 'product_image' | 'store_logo' | 'cover' | 'banner' | 'marketing' | 'gallery' | 'content'
export type MediaScope = 'personal' | 'central'
export type MediaStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'disabled'
export type MediaRole = 'admin' | 'seller' | 'reseller'

export interface MediaPermissions {
  reuse: boolean
  edit: boolean
  download: boolean
  share: boolean
}

export interface MediaAsset {
  id: Id
  ownerUserId: Id
  ownerRole: MediaRole
  scope: MediaScope
  kind: MediaKind
  title: string
  alt: string
  description: string
  storageKey?: string
  url?: string
  mimeType: string
  sizeBytes: number
  width: number
  height: number
  status: MediaStatus
  permissions: MediaPermissions
  galleryId?: Id
  sourceAssetId?: Id
  reviewNote?: string
  downloads: number
  createdAt: string
}

export interface MediaGallery {
  id: Id
  ownerUserId: Id
  ownerRole: MediaRole
  title: string
  description: string
  assetIds: Id[]
  createdAt: string
}

export interface StoreMedia {
  id: Id
  storeId: Id
  assetId: Id
  role: 'logo' | 'cover' | 'banner' | 'gallery' | 'block'
  position: number
  blockId?: Id
}

export interface ProductMedia {
  id: Id
  productId: Id
  assetId: Id
  role: 'image' | 'video'
  position: number
}

export interface YoutubeEmbed {
  id: Id
  ownerUserId: Id
  title: string
  url: string
  videoId: string
  placement: 'store_home' | 'product' | 'landing' | 'promo' | 'tutorial'
  storeId?: Id
  productId?: Id
  landingPageId?: Id
  status: 'active' | 'disabled'
  createdAt: string
}

export interface MediaUsage {
  id: Id
  assetId: Id
  userId: Id
  action: 'view' | 'use' | 'download' | 'copy' | 'share'
  context: 'store' | 'product' | 'landing' | 'ad' | 'library'
  contextId?: Id
  at: string
}

export interface LandingPage {
  id: Id
  resellerId: Id
  storeId: Id
  title: string
  slug: string
  template: string
  published: boolean
  blocks: LandingBlock[]
}

export interface Ad {
  id: Id
  resellerId?: Id
  title: string
  image: string
  targetUrl: string
  placement: 'home_hero' | 'marketplace_strip' | 'store_banner' | 'landing_inline'
  status: 'draft' | 'pending' | 'approved' | 'active' | 'rejected' | 'paused'
  startsAt: string
  endsAt: string
  reviewNote?: string
  impressions: number
  clicks: number
  conversions: number
}

export interface Course {
  id: Id
  title: string
  description: string
  category: string
  accessLevel: 'free' | 'pro' | 'premium'
  published: boolean
  lessons: Lesson[]
}

export interface Lesson {
  id: Id
  title: string
  description: string
  youtubeUrl: string
  accessLevel: 'free' | 'pro' | 'premium'
  published: boolean
}

export interface Ticket {
  id: Id
  userId: Id
  role: Role
  subject: string
  category: string
  priority: 'low' | 'normal' | 'high' | 'urgent'
  status: 'open' | 'in_progress' | 'waiting' | 'resolved' | 'closed'
  createdAt: string
  messages: { id: Id; senderId: Id; senderRole: Role; body: string; at: string; internal?: boolean }[]
}

export interface Notification {
  id: Id
  userId: Id
  title: string
  body: string
  at: string
  read: boolean
}

export interface ReferralEarning {
  id: Id
  orderId: Id
  referrerId: Id
  referredId: Id
  eligibleProfit: number
  rate: number
  amount: number
  status: 'pending' | 'available' | 'reversed'
}

export interface User {
  id: Id
  name: string
  email: string
  phone?: string
  role: Role
}

export interface AuditEntry {
  id: Id
  actorId: Id
  action: string
  entity: string
  at: string
  meta?: string
}

export interface SaasState {
  settings: Settings
  plans: Plan[]
  subscriptions: Subscription[]
  sellers: Seller[]
  resellers: Reseller[]
  stores: Store[]
  products: Product[]
  markupRules: MarkupRule[]
  resellerProducts: ResellerProduct[]
  orders: Order[]
  ledger: JournalEntry[]
  withdrawals: Withdrawal[]
  referralEarnings: ReferralEarning[]
  domains: CustomDomain[]
  reconciliations: CourierReconciliation[]
  themes: Theme[]
  landingPages: LandingPage[]
  mediaAssets: MediaAsset[]
  mediaGalleries: MediaGallery[]
  storeMedia: StoreMedia[]
  productMedia: ProductMedia[]
  youtubeEmbeds: YoutubeEmbed[]
  mediaUsage: MediaUsage[]
  ads: Ad[]
  courses: Course[]
  progress: Record<string, string[]>
  tickets: Ticket[]
  notifications: Notification[]
  users: User[]
  audit: AuditEntry[]
  sequence: number
}

export function uid(prefix = 'id'): Id {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`
}

export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

// ---------------------------------------------------------------------------
// Pricing
// ---------------------------------------------------------------------------
export function resolveMarkupPercent(state: SaasState, product: Product, resellerId: Id): number {
  const rules = state.markupRules.filter((rule) => rule.active)
  const match =
    rules.find((rule) => rule.scope === 'reseller' && rule.targetId === resellerId) ??
    rules.find((rule) => rule.scope === 'product' && rule.targetId === product.id) ??
    rules.find((rule) => rule.scope === 'seller' && rule.targetId === product.sellerId) ??
    rules.find((rule) => rule.scope === 'global')
  return match?.percent ?? product.markupPercent ?? state.settings.markupPercent
}

export interface PriceQuote {
  sellerCost: number
  markupPercent: number
  platformMarkup: number
  resellerBasePrice: number
  sellingPrice: number
  fixedFee: number
  profit: number
  referralRate: number
  referralCommission: number
  resellerNet: number
}

export function quoteItem(input: {
  sellerCost: number
  markupPercent: number
  sellingPrice: number
  fixedFee?: number
  referralPercent: number
  referralEnabled: boolean
}): PriceQuote {
  const sellerCost = Math.max(0, Math.round(input.sellerCost))
  const fixedFee = Math.max(0, Math.round(input.fixedFee ?? 0))
  const platformMarkup = Math.round((sellerCost * input.markupPercent) / 100)
  const resellerBasePrice = sellerCost + platformMarkup
  const sellingPrice = Math.max(0, Math.round(input.sellingPrice))
  const profit = sellingPrice - resellerBasePrice - fixedFee
  const referralRate = input.referralEnabled ? input.referralPercent : 0
  const referralCommission = profit > 0 ? Math.round((profit * referralRate) / 100) : 0
  return {
    sellerCost,
    markupPercent: input.markupPercent,
    platformMarkup,
    resellerBasePrice,
    sellingPrice,
    fixedFee,
    profit,
    referralRate,
    referralCommission,
    resellerNet: profit - referralCommission,
  }
}

export function referralOf(state: SaasState, resellerId: Id): { referrerId: Id; rate: number } | null {
  if (!state.settings.referralEnabled) return null
  const reseller = state.resellers.find((r) => r.id === resellerId)
  if (!reseller?.referrerId || reseller.referrerId === resellerId) return null
  if (!state.resellers.some((r) => r.id === reseller.referrerId)) return null
  return { referrerId: reseller.referrerId, rate: state.settings.referralPercent }
}

// ---------------------------------------------------------------------------
// Ledger
// ---------------------------------------------------------------------------
export const ACCOUNTS = {
  cash: 'platform_cash',
  receipts: 'customer_receipts',
  sellerPending: 'seller_pending',
  sellerAvailable: 'seller_available',
  resellerPending: 'reseller_pending',
  resellerAvailable: 'reseller_available',
  referralPending: 'referral_pending',
  referralAvailable: 'referral_available',
  reserved: 'withholding_reserved',
  courier: 'courier_payable',
  markup: 'platform_markup_revenue',
  feeRevenue: 'platform_fee_revenue',
  subscription: 'subscription_revenue',
  gatewayFee: 'gateway_fee_expense',
  refund: 'refund_expense',
} as const

export function postJournal(
  state: SaasState,
  entry: { key: string; type: string; orderId?: Id; memo: string; lines: JournalLine[]; at?: string },
): JournalEntry {
  const existing = state.ledger.find((e) => e.key === entry.key)
  if (existing) return existing
  assert(entry.lines.length > 0, 'A journal entry needs at least one line.')
  const debit = entry.lines.reduce((sum, l) => sum + (l.debit ?? 0), 0)
  const credit = entry.lines.reduce((sum, l) => sum + (l.credit ?? 0), 0)
  assert(debit === credit, `Unbalanced journal entry ${entry.key}: debit ${debit}, credit ${credit}`)
  for (const line of entry.lines) {
    const d = line.debit ?? 0
    const c = line.credit ?? 0
    assert(d >= 0 && c >= 0, 'Negative ledger amounts are not allowed.')
    assert((d === 0) !== (c === 0), 'Each line must have exactly one side.')
  }
  const posted: JournalEntry = {
    id: uid('je'),
    key: entry.key,
    type: entry.type,
    orderId: entry.orderId,
    memo: entry.memo,
    createdAt: entry.at ?? new Date().toISOString(),
    lines: entry.lines.map((line) => ({ ...line })),
  }
  state.ledger.push(posted)
  return posted
}

export interface Wallet {
  pending: number
  available: number
  reserved: number
  withdrawn: number
}

export function walletFor(state: SaasState, userId: Id): Wallet {
  const result: Wallet = { pending: 0, available: 0, reserved: 0, withdrawn: 0 }
  for (const entry of state.ledger) {
    for (const line of entry.lines) {
      if (line.partyId !== userId) continue
      const value = (line.credit ?? 0) - (line.debit ?? 0)
      if (line.account.endsWith('_pending')) result.pending += value
      else if (line.account.endsWith('_available')) result.available += value
      else if (line.account === ACCOUNTS.reserved) result.reserved += value
    }
  }
  for (const withdrawal of state.withdrawals) {
    if (withdrawal.userId === userId && withdrawal.status === 'paid') result.withdrawn += withdrawal.amount
  }
  return result
}

export function platformTotals(state: SaasState) {
  let gross = 0
  let collected = 0
  let markup = 0
  let fees = 0
  let subscriptions = 0
  let referral = 0
  let payable = 0
  let resellerEarnings = 0
  let refunds = 0
  let gatewayFees = 0
  let courier = 0
  for (const order of state.orders) {
    if (order.status === 'cancelled') continue
    gross += order.total
    if (order.paymentStatus === 'paid') collected += order.total
    if (order.paymentStatus === 'refunded') refunds += order.total
  }
  for (const entry of state.ledger) {
    for (const line of entry.lines) {
      const value = (line.credit ?? 0) - (line.debit ?? 0)
      if (line.account === ACCOUNTS.markup) markup += value
      if (line.account === ACCOUNTS.feeRevenue) fees += value
      if (line.account === ACCOUNTS.subscription) subscriptions += value
      if (line.account === ACCOUNTS.referralPending || line.account === ACCOUNTS.referralAvailable) referral += value
      if (line.account === ACCOUNTS.sellerPending || line.account === ACCOUNTS.sellerAvailable) payable += value
      if (line.account === ACCOUNTS.resellerPending || line.account === ACCOUNTS.resellerAvailable) resellerEarnings += value
      if (line.account === ACCOUNTS.gatewayFee) gatewayFees += value
      if (line.account === ACCOUNTS.courier) courier += value
    }
  }
  const refundExpense = state.ledger
    .flatMap((e) => e.lines)
    .filter((l) => l.account === ACCOUNTS.refund)
    .reduce((sum, l) => sum + (l.debit ?? 0) - (l.credit ?? 0), 0)
  const net = markup + fees + subscriptions - referral - gatewayFees - refundExpense
  return { gross, collected, markup, fees, subscriptions, referral, payable, resellerEarnings, refunds, gatewayFees, courier, net }
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------
export interface PlaceOrderInput {
  storeId: Id
  customer: { name: string; phone: string; email: string; address: string; city: string; zone: 'dhaka' | 'outside' }
  items: { resellerProductId: Id; quantity: number }[]
  idempotencyKey?: string
  customerId?: Id
  at?: string
  paymentMode?: PaymentMode
}

export function placeOrder(state: SaasState, input: PlaceOrderInput): Order {
  if (input.idempotencyKey) {
    const existing = state.orders.find((o) => o.idempotencyKey === input.idempotencyKey)
    if (existing) return existing
  }
  assert(state.settings.distributionEnabled, 'Reseller distribution is currently disabled.')
  const store = state.stores.find((s) => s.id === input.storeId)
  assert(store, 'Store not found.')
  const reseller = state.resellers.find((r) => r.id === store.resellerId)
  assert(reseller && reseller.status === 'approved', 'This storefront is not approved yet.')
  assert(store.published, 'This storefront is not published.')
  assert(input.items.length > 0, 'Add at least one product.')
  assert(input.customer.name.trim().length > 1, 'Enter the customer name.')
  assert(input.customer.phone.trim().length >= 8, 'Enter a valid mobile number.')
  assert(input.customer.address.trim().length > 5, 'Enter the delivery address.')
  const plan = activePlan(state, reseller.userId)
  assert(plan, 'This store does not have an active subscription plan.')
  const now = input.at ?? new Date().toISOString()
  const orderMonth = new Date(now)
  const thisMonth = state.orders.filter((order) => {
    if (order.resellerId !== reseller.id || order.status === 'cancelled') return false
    const placed = new Date(order.createdAt)
    return placed.getMonth() === orderMonth.getMonth() && placed.getFullYear() === orderMonth.getFullYear()
  }).length
  assert(thisMonth < plan.orderLimit, `The ${plan.name} plan allows ${plan.orderLimit} orders per month.`)
  const referral = referralOf(state, reseller.id)
  const items: OrderItem[] = []
  let subtotal = 0

  for (const requested of input.items) {
    const listing = state.resellerProducts.find((rp) => rp.id === requested.resellerProductId && rp.resellerId === reseller.id && rp.storeId === store.id && rp.active)
    assert(listing, 'A product in this order is not listed in this store.')
    const product = state.products.find((p) => p.id === listing.productId && p.active && p.resaleEnabled)
    assert(product, 'A product in this order is unavailable.')
    const seller = state.sellers.find((s) => s.id === product.sellerId && s.status === 'approved')
    assert(seller, 'A supplier for this product is not approved.')
    const quantity = Math.floor(requested.quantity)
    assert(quantity >= 1 && quantity <= 20, 'Quantity must be between 1 and 20.')
    assert(product.stock >= quantity, `${product.name.en} does not have enough stock.`)
    const markupPercent = resolveMarkupPercent(state, product, reseller.id)
    const quote = quoteItem({
      sellerCost: product.basePrice,
      markupPercent,
      sellingPrice: listing.sellingPrice,
      fixedFee: product.fixedFee,
      referralPercent: referral?.rate ?? 0,
      referralEnabled: Boolean(referral),
    })
    assert(quote.sellingPrice >= quote.resellerBasePrice, `${product.name.en} is priced below the reseller base price.`)
    if (product.minSellingPrice != null) assert(quote.sellingPrice >= product.minSellingPrice, `${product.name.en} is below its minimum selling price.`)
    if (product.maxSellingPrice != null) assert(quote.sellingPrice <= product.maxSellingPrice, `${product.name.en} is above its maximum selling price.`)
    assert(quote.profit >= 0, `${product.name.en} would sell at a loss.`)

    product.stock -= quantity
    listing.ordersCount += 1
    subtotal += quote.sellingPrice * quantity
    items.push({
      id: uid('oi'),
      productId: product.id,
      sellerId: product.sellerId,
      resellerId: reseller.id,
      name: product.name,
      quantity,
      sellerCost: quote.sellerCost,
      markupPercent,
      platformMarkup: quote.platformMarkup,
      resellerBasePrice: quote.resellerBasePrice,
      sellingPrice: quote.sellingPrice,
      profit: quote.profit,
      referralRate: quote.referralRate,
      referralCommission: quote.referralCommission,
      fixedFee: quote.fixedFee,
    })
  }

  const delivery = input.customer.zone === 'dhaka' ? state.settings.deliveryDhaka : state.settings.deliveryOutside
  state.sequence += 1
  const order: Order = {
    id: uid('ord'),
    number: `BZ-${new Date(now).getFullYear()}-${1000 + state.sequence}`,
    idempotencyKey: input.idempotencyKey,
    customerId: input.customerId,
    customerName: input.customer.name.trim(),
    customerPhone: input.customer.phone.trim(),
    customerEmail: input.customer.email.trim(),
    address: input.customer.address.trim(),
    city: input.customer.city.trim(),
    zone: input.customer.zone,
    resellerId: reseller.id,
    storeId: store.id,
    sellerIds: [...new Set(items.map((i) => i.sellerId))],
    paymentMode: input.paymentMode ?? state.settings.defaultPaymentMode,
    paymentStatus: 'cod_pending',
    status: 'pending',
    items,
    subtotal,
    delivery,
    total: subtotal + delivery,
    createdAt: now,
    confirmations: [],
    activity: [{ actorId: input.customerId ?? 'guest', action: 'order.placed', at: now }],
  }
  state.orders.push(order)
  notify(state, reseller.userId, 'New reseller order', `${order.number} was placed from your store.`)
  for (const sellerId of order.sellerIds) {
    const seller = state.sellers.find((s) => s.id === sellerId)
    if (seller) notify(state, seller.userId, 'New order for your product', `${order.number} needs stock confirmation.`)
  }
  for (const admin of state.users.filter((u) => u.role === 'super_admin' || u.role === 'admin')) {
    notify(state, admin.id, 'New master order', `${order.number} placed via ${store.name}.`)
  }
  return order
}

const ALLOWED: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['ready_to_ship'],
  ready_to_ship: ['shipped'],
  shipped: ['delivered', 'returned'],
  delivered: ['returned'],
  cancelled: [],
  returned: [],
  refunded: [],
}

export function confirmOrder(
  state: SaasState,
  orderId: Id,
  actor: { id: Id; role: string },
  decision: 'confirmed' | 'rejected' | 'cancellation_requested',
  note = '',
): void {
  const order = state.orders.find((o) => o.id === orderId)
  assert(order, 'Order not found.')
  const admin = actor.role === 'admin' || actor.role === 'super_admin' || actor.role === 'staff'
  const seller = state.sellers.some((s) => s.userId === actor.id && order.sellerIds.includes(s.id))
  const reseller = state.resellers.some((r) => r.userId === actor.id && r.id === order.resellerId)
  assert(admin || seller || reseller, 'You cannot confirm this order.')
  assert(order.status === 'pending' || order.status === 'confirmed', 'This order can no longer be changed.')
  if (decision === 'cancellation_requested') {
    assert(admin || (reseller && state.settings.allowResellerCancel), 'Cancellation requests are disabled.')
  }
  if (decision === 'confirmed' && reseller && !admin && !seller) {
    assert(state.settings.allowResellerConfirm, 'Reseller order confirmation is disabled.')
  }
  const role = admin ? 'admin' : seller ? 'seller' : 'reseller'
  if (order.confirmations.some((c) => c.role === role)) return
  order.confirmations.push({ actorId: actor.id, role, decision, at: new Date().toISOString() })
  if (decision === 'confirmed' && order.status === 'pending') {
    order.status = 'confirmed'
    order.confirmedAt = new Date().toISOString()
  }
  if (decision === 'rejected' && admin) {
    order.status = 'cancelled'
    restoreStock(state, order)
  }
  order.activity.push({ actorId: actor.id, action: `order.${decision}`, at: new Date().toISOString(), meta: note })
}

export function advanceOrder(
  state: SaasState,
  orderId: Id,
  actor: { id: Id; role: string },
  next: OrderStatus,
  courier?: { name: string; tracking: string },
  at = new Date().toISOString(),
): void {
  const order = state.orders.find((o) => o.id === orderId)
  assert(order, 'Order not found.')
  const admin = actor.role === 'admin' || actor.role === 'super_admin' || actor.role === 'staff'
  const seller = state.sellers.some((s) => s.userId === actor.id && order.sellerIds.includes(s.id))
  assert(admin || seller, 'Only the supplier or an admin can move this order.')
  assert(ALLOWED[order.status].includes(next), `Cannot move ${order.status} to ${next}.`)
  if (next === 'shipped') assert(courier?.name && courier.tracking, 'Courier name and tracking ID are required.')
  order.status = next
  if (next === 'shipped' && courier) order.courier = courier
  if (next === 'delivered') order.deliveredAt = at
  if (next === 'cancelled') restoreStock(state, order)
  order.activity.push({ actorId: actor.id, action: `order.${next}`, at })
  const reseller = state.resellers.find((r) => r.id === order.resellerId)
  if (reseller) notify(state, reseller.userId, `Order ${next}`, `${order.number} is now ${next.replaceAll('_', ' ')}.`)
  for (const adminUser of state.users.filter((u) => u.role === 'super_admin' || u.role === 'admin')) {
    notify(state, adminUser.id, `Order ${next}`, `${order.number} is now ${next.replaceAll('_', ' ')}.`)
  }
}

function restoreStock(state: SaasState, order: Order) {
  for (const item of order.items) {
    const product = state.products.find((p) => p.id === item.productId)
    if (product) product.stock += item.quantity
  }
}

export function remitCod(state: SaasState, orderId: Id, reference: string, at = new Date().toISOString()): void {
  const order = state.orders.find((o) => o.id === orderId)
  assert(order, 'Order not found.')
  assert(order.status === 'delivered', 'Only delivered COD orders can be reconciled.')
  assert(order.paymentStatus !== 'paid', 'This order is already paid.')
  assert(reference.trim().length >= 3, 'A courier remittance reference is required.')

  const markup = order.items.reduce((s, i) => s + i.platformMarkup * i.quantity, 0)
  const fixed = order.items.reduce((s, i) => s + i.fixedFee * i.quantity, 0)
  const profit = order.items.reduce((s, i) => s + i.profit * i.quantity, 0)
  const referralAmount = order.items.reduce((s, i) => s + i.referralCommission * i.quantity, 0)
  const reseller = state.resellers.find((r) => r.id === order.resellerId)
  const referral = referralOf(state, order.resellerId)
  assert(reseller, 'Reseller missing from order.')

  const lines: JournalLine[] = [
    { account: ACCOUNTS.cash, debit: order.total, memo: `COD remittance ${reference}` },
    { account: ACCOUNTS.receipts, credit: order.total, memo: 'COD collected' },
    { account: ACCOUNTS.receipts, debit: order.total, memo: `Allocate ${order.number}` },
    { account: ACCOUNTS.courier, credit: order.delivery, memo: 'Delivery collected' },
  ]
  for (const sellerId of order.sellerIds) {
    const seller = state.sellers.find((s) => s.id === sellerId)
    const amount = order.items.filter((i) => i.sellerId === sellerId).reduce((s, i) => s + i.sellerCost * i.quantity, 0)
    if (seller && amount > 0) lines.push({ account: ACCOUNTS.sellerPending, partyId: seller.userId, credit: amount, memo: 'Seller payable' })
  }
  if (markup > 0) lines.push({ account: ACCOUNTS.markup, credit: markup, memo: 'Platform markup' })
  if (fixed > 0) lines.push({ account: ACCOUNTS.feeRevenue, credit: fixed, memo: 'Platform product fee' })
  lines.push({ account: ACCOUNTS.resellerPending, partyId: reseller.userId, credit: profit - referralAmount, memo: 'Reseller profit' })
  if (referral && referralAmount > 0) {
    const referrer = state.resellers.find((r) => r.id === referral.referrerId)
    if (referrer) {
      lines.push({ account: ACCOUNTS.referralPending, partyId: referrer.userId, credit: referralAmount, memo: 'Referral reward' })
      state.referralEarnings.push({
        id: uid('ref'),
        orderId: order.id,
        referrerId: referrer.id,
        referredId: order.resellerId,
        eligibleProfit: profit,
        rate: referral.rate,
        amount: referralAmount,
        status: 'pending',
      })
    }
  }
  postJournal(state, { key: `order:${order.id}:cod`, type: 'cod_remittance', orderId: order.id, memo: `COD remittance ${reference}`, lines, at })
  order.paymentStatus = 'paid'
  order.activity.push({ actorId: 'admin', action: 'payment.cod_remitted', at, meta: reference })
  notify(state, reseller.userId, 'COD payment recorded', `${order.number} is paid. Profit is pending until the return window closes.`)
}

export function settleOrder(state: SaasState, orderId: Id, actor: { id: Id; role: string }, at = new Date().toISOString()): void {
  const order = state.orders.find((o) => o.id === orderId)
  assert(order, 'Order not found.')
  assert(actor.role === 'super_admin' || actor.role === 'admin' || actor.role === 'staff', 'Admin only.')
  assert(order.status === 'delivered' && order.paymentStatus === 'paid', 'Order must be delivered and paid.')
  assert(!order.settledAt, 'Order is already settled.')
  assert(order.deliveredAt, 'Delivery date is missing.')
  const eligibleAt = new Date(order.deliveredAt).getTime() + state.settings.returnWindowDays * 86400_000
  assert(eligibleAt <= new Date(at).getTime(), `The ${state.settings.returnWindowDays}-day return window is still open.`)

  const lines: JournalLine[] = []
  for (const sellerId of order.sellerIds) {
    const seller = state.sellers.find((s) => s.id === sellerId)
    const amount = order.items.filter((i) => i.sellerId === sellerId).reduce((s, i) => s + i.sellerCost * i.quantity, 0)
    if (seller && amount > 0) {
      lines.push({ account: ACCOUNTS.sellerPending, partyId: seller.userId, debit: amount })
      lines.push({ account: ACCOUNTS.sellerAvailable, partyId: seller.userId, credit: amount })
    }
  }
  const reseller = state.resellers.find((r) => r.id === order.resellerId)
  assert(reseller, 'Reseller missing.')
  const net = order.items.reduce((s, i) => s + i.profit * i.quantity - i.referralCommission * i.quantity, 0)
  lines.push({ account: ACCOUNTS.resellerPending, partyId: reseller.userId, debit: net })
  lines.push({ account: ACCOUNTS.resellerAvailable, partyId: reseller.userId, credit: net })
  const commissions = state.referralEarnings.filter((r) => r.orderId === order.id)
  for (const commission of commissions) {
    const referrer = state.resellers.find((r) => r.id === commission.referrerId)
    if (!referrer) continue
    lines.push({ account: ACCOUNTS.referralPending, partyId: referrer.userId, debit: commission.amount })
    lines.push({ account: ACCOUNTS.referralAvailable, partyId: referrer.userId, credit: commission.amount })
    commission.status = 'available'
  }
  postJournal(state, { key: `order:${order.id}:settle`, type: 'earning_release', orderId: order.id, memo: 'Return window closed', lines, at })
  order.settledAt = at
  order.activity.push({ actorId: actor.id, action: 'order.settled', at })
  notify(state, reseller.userId, 'Earnings available', `${order.number} settled. Your profit is now withdrawable.`)
}

export function refundOrder(state: SaasState, orderId: Id, actor: { id: Id; role: string }, reason: string, at = new Date().toISOString()): void {
  const order = state.orders.find((o) => o.id === orderId)
  assert(order, 'Order not found.')
  assert(['super_admin', 'admin', 'staff'].includes(actor.role), 'Admin only.')
  assert(order.paymentStatus === 'paid', 'Only paid orders can be refunded.')
  assert(reason.trim().length >= 3, 'A refund reason is required.')
  const lines: JournalLine[] = []
  for (const entry of state.ledger.filter((e) => e.orderId === order.id && e.type !== 'refund_reversal')) {
    for (const line of entry.lines) {
      lines.push({ account: line.account, partyId: line.partyId, debit: line.credit ?? 0, credit: line.debit ?? 0, memo: `Reversal: ${reason}` })
    }
  }
  assert(lines.length > 0, 'No ledger entry to reverse.')
  postJournal(state, { key: `order:${order.id}:refund`, type: 'refund_reversal', orderId: order.id, memo: reason, lines, at })
  if (order.status !== 'returned') restoreStock(state, order)
  order.paymentStatus = 'refunded'
  order.status = 'refunded'
  for (const commission of state.referralEarnings.filter((r) => r.orderId === order.id)) commission.status = 'reversed'
  order.activity.push({ actorId: actor.id, action: 'order.refunded', at, meta: reason })
  const reseller = state.resellers.find((r) => r.id === order.resellerId)
  if (reseller) notify(state, reseller.userId, 'Order refunded', `${order.number} was refunded: ${reason}`)
}

// ---------------------------------------------------------------------------
// Wallet withdrawals
// ---------------------------------------------------------------------------
const AVAILABLE_ACCOUNTS: Record<'seller' | 'reseller', string[]> = {
  seller: [ACCOUNTS.sellerAvailable],
  reseller: [ACCOUNTS.resellerAvailable, ACCOUNTS.referralAvailable],
}

export function requestWithdrawal(state: SaasState, userId: Id, role: 'seller' | 'reseller', amount: number, method: string, reference: string): Withdrawal {
  assert(amount > 0 && Number.isInteger(amount), 'Enter a valid amount.')
  assert(amount >= state.settings.minWithdrawal, `Minimum withdrawal is ${state.settings.minWithdrawal / 100} BDT.`)
  const wallet = walletFor(state, userId)
  assert(amount <= wallet.available, 'Insufficient available balance.')
  assert(method.trim() && reference.trim(), 'Payout method and account reference are required.')
  const balances = AVAILABLE_ACCOUNTS[role].map((account) => ({
    account,
    balance: state.ledger.flatMap((e) => e.lines)
      .filter((l) => l.partyId === userId && l.account === account)
      .reduce((sum, l) => sum + (l.credit ?? 0) - (l.debit ?? 0), 0),
  })).filter((row) => row.balance > 0).sort((a, b) => (a.account === ACCOUNTS.referralAvailable ? 1 : 0) - (b.account === ACCOUNTS.referralAvailable ? 1 : 0))
  let remaining = amount
  const breakdown: Record<string, number> = {}
  const lines: JournalLine[] = []
  for (const row of balances) {
    if (remaining <= 0) break
    const take = Math.min(row.balance, remaining)
    lines.push({ account: row.account, partyId: userId, debit: take })
    breakdown[row.account] = take
    remaining -= take
  }
  assert(remaining === 0, 'Available balance changed. Try again.')
  lines.push({ account: ACCOUNTS.reserved, partyId: userId, credit: amount })
  const withdrawal: Withdrawal = {
    id: uid('wd'),
    userId,
    role,
    amount,
    method: method.trim(),
    reference: reference.trim(),
    status: 'pending',
    requestedAt: new Date().toISOString(),
    breakdown,
  }
  state.withdrawals.push(withdrawal)
  postJournal(state, { key: `withdrawal:${withdrawal.id}:reserve`, type: 'withdrawal_reserve', memo: 'Withdrawal reserved', lines })
  for (const admin of state.users.filter((u) => u.role === 'super_admin' || u.role === 'admin')) {
    notify(state, admin.id, 'Withdrawal requested', `${amount / 100} BDT is waiting for review.`)
  }
  return withdrawal
}

export function decideWithdrawal(state: SaasState, withdrawalId: Id, actor: { id: Id; role: string }, approved: boolean, reason = ''): void {
  assert(['super_admin', 'admin', 'staff'].includes(actor.role), 'Admin only.')
  const withdrawal = state.withdrawals.find((w) => w.id === withdrawalId)
  assert(withdrawal && withdrawal.status === 'pending', 'Withdrawal is not pending.')
  const lines: JournalLine[] = []
  if (approved) {
    lines.push({ account: ACCOUNTS.reserved, partyId: withdrawal.userId, debit: withdrawal.amount })
    lines.push({ account: ACCOUNTS.cash, credit: withdrawal.amount, memo: withdrawal.reference })
    withdrawal.status = 'paid'
  } else {
    assert(reason.trim().length >= 3, 'A rejection reason is required.')
    lines.push({ account: ACCOUNTS.reserved, partyId: withdrawal.userId, debit: withdrawal.amount })
    for (const [account, amount] of Object.entries(withdrawal.breakdown)) {
      lines.push({ account, partyId: withdrawal.userId, credit: amount })
    }
    withdrawal.status = 'rejected'
    withdrawal.reason = reason
  }
  postJournal(state, { key: `withdrawal:${withdrawal.id}:${approved ? 'pay' : 'reject'}`, type: approved ? 'withdrawal_paid' : 'withdrawal_rejected', memo: reason || 'Withdrawal paid', lines })
  notify(state, withdrawal.userId, approved ? 'Withdrawal approved' : 'Withdrawal rejected', approved ? 'Your payout was recorded.' : reason)
}

export function reconcileCourier(
  state: SaasState,
  actor: { id: Id; role: string },
  input: { orderId: Id; reference: string; collected: number; remitted: number; fees: number },
): CourierReconciliation {
  assert(['super_admin', 'admin', 'staff'].includes(actor.role), 'Admin only.')
  assert(input.reference.trim().length >= 3, 'Courier report reference is required.')
  const order = state.orders.find((o) => o.id === input.orderId)
  assert(order, 'Order not found.')
  assert(input.remitted <= input.collected, 'Remitted amount cannot exceed collected.')
  const difference = input.collected - input.remitted - input.fees
  const record: CourierReconciliation = {
    id: uid('rec'), orderId: input.orderId, reference: input.reference.trim(),
    collected: input.collected, remitted: input.remitted, fees: input.fees,
    difference, status: difference === 0 ? 'matched' : 'disputed', at: new Date().toISOString(),
  }
  state.reconciliations.push(record)
  audit(state, actor.id, 'courier.reconciled', 'courier_shipments', `${order.number} ${record.status}`)
  return record
}

// ---------------------------------------------------------------------------
// Subscriptions & entitlements
// ---------------------------------------------------------------------------
export function activateSubscription(
  state: SaasState,
  actor: { id: Id; role: string },
  userId: Id,
  planId: Id,
  cycle: 'monthly' | 'yearly',
  reference: string,
  priceOverride?: number,
): Subscription {
  assert(['super_admin', 'admin', 'staff'].includes(actor.role), 'Admin only.')
  const plan = state.plans.find((p) => p.id === planId && p.active && !p.archived)
  assert(plan, 'Plan is unavailable.')
  const price = priceOverride ?? (cycle === 'yearly' ? plan.yearly : plan.monthly)
  assert(price >= 0, 'Invalid price.')
  assert(price === 0 || reference.trim().length >= 3, 'Record the verified payment reference.')
  for (const sub of state.subscriptions.filter((s) => s.userId === userId && ['active', 'trialing', 'pending_payment'].includes(s.status))) {
    sub.status = 'expired'
  }
  const now = new Date()
  const end = new Date(now.getTime() + (cycle === 'yearly' ? 365 : 30) * 86400_000)
  const subscription: Subscription = {
    id: uid('sub'),
    userId,
    role: plan.audience === 'seller' ? 'seller' : 'reseller',
    planId,
    status: 'active',
    cycle,
    price,
    startedAt: now.toISOString(),
    endsAt: end.toISOString(),
  }
  state.subscriptions.push(subscription)
  if (price > 0) {
    postJournal(state, {
      key: `subscription:${subscription.id}`,
      type: 'subscription_payment',
      memo: `Subscription ${plan.name}`,
      lines: [
        { account: ACCOUNTS.cash, debit: price },
        { account: ACCOUNTS.subscription, credit: price },
      ],
    })
  }
  const reseller = state.resellers.find((r) => r.userId === userId)
  if (reseller) reseller.planId = plan.id
  notify(state, userId, 'Subscription active', `${plan.name} is now active until ${end.toLocaleDateString()}.`)
  return subscription
}

export function activePlan(state: SaasState, userId: Id): Plan | null {
  const now = Date.now()
  const sub = state.subscriptions
    .filter((s) => s.userId === userId && s.status === 'active' && (!s.endsAt || new Date(s.endsAt).getTime() > now))
    .sort((a, b) => (b.startedAt ?? '').localeCompare(a.startedAt ?? ''))[0]
  return sub ? state.plans.find((p) => p.id === sub.planId) ?? null : null
}

export function canUseTheme(state: SaasState, userId: Id, tier: Theme['tier']): boolean {
  if (tier === 'free') return true
  const plan = activePlan(state, userId)
  if (!plan) return false
  return plan.trainingLevel === 'premium' ? true : plan.trainingLevel === 'pro' ? tier !== 'premium' : false
}

// ---------------------------------------------------------------------------
// Notifications & audit
// ---------------------------------------------------------------------------
export function notify(state: SaasState, userId: Id, title: string, body: string) {
  state.notifications.unshift({ id: uid('ntf'), userId, title, body, at: new Date().toISOString(), read: false })
}

export function audit(state: SaasState, actorId: Id, action: string, entity: string, meta = '') {
  state.audit.unshift({ id: uid('aud'), actorId, action, entity, at: new Date().toISOString(), meta })
}

export function safeHref(value: string): string | null {
  const candidate = value.trim()
  if (/^\/(?!\/)/.test(candidate)) return candidate
  try {
    const parsed = new URL(candidate)
    return parsed.protocol === 'https:' ? parsed.href : null
  } catch {
    return null
  }
}

export function youtubeId(url: string): string | null {
  const valid = (value: string | null | undefined) => (value && /^[A-Za-z0-9_-]{11}$/.test(value) ? value : null)
  try {
    const parsed = new URL(url.trim())
    const host = parsed.hostname.replace(/^www\./, '')
    if (host === 'youtu.be') return valid(parsed.pathname.split('/').filter(Boolean)[0])
    if (!['youtube.com', 'youtube-nocookie.com'].includes(host)) return null
    if (parsed.pathname === '/watch') return valid(parsed.searchParams.get('v'))
    const parts = parsed.pathname.split('/').filter(Boolean)
    if (['embed', 'shorts', 'live'].includes(parts[0] ?? '')) return valid(parts[1])
    return null
  } catch {
    return null
  }
}

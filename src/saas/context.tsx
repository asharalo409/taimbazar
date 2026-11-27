import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from 'react'

import {
  activateSubscription as activateSubscriptionEngine,
  activePlan,
  advanceOrder as advanceOrderEngine,
  assert,
  audit,
  canUseTheme,
  confirmOrder as confirmOrderEngine,
  decideWithdrawal as decideWithdrawalEngine,
  reconcileCourier as reconcileCourierEngine,
  notify,
  placeOrder as placeOrderEngine,
  refundOrder as refundOrderEngine,
  remitCod as remitCodEngine,
  resolveMarkupPercent,
  requestWithdrawal as requestWithdrawalEngine,
  safeHref,
  settleOrder as settleOrderEngine,
  uid,
  walletFor,
  youtubeId,
  type Ad,
  type Course,
  type LandingPage,
  type Lesson,
  type MediaAsset,
  type MediaGallery,
  type MediaKind,
  type MediaRole,
  type Order,
  type Plan,
  type Product,
  type Reseller,
  type Role,
  type SaasState,
  type Seller,
  type Store,
  type Theme,
  type Ticket,
  type User,
  type Withdrawal,
  type YoutubeEmbed,
} from './engine'
import { createSeed } from './data'
import {
  canDownloadAsset,
  canShareAsset,
  canUseAsset,
  deleteMediaBlob,
  mediaQuotaBytes,
  mediaRef,
  mediaReferences,
  mediaUsedBytes,
  nextMediaPosition,
  nextProductPosition,
} from './media'

const STATE_KEY = 'bazario-saas-state-v3'
const SESSION_KEY = 'bazario-saas-session-v3'

export interface Session {
  userId: string
  role: Role
  preview: boolean
}

interface SaasContextValue {
  state: SaasState
  session: Session
  user: User
  isAdmin: boolean
  plan: Plan | null
  wallet: ReturnType<typeof walletFor>
  actions: Actions
}

interface Actions {
  switchRole: (userId: string) => void
  resetDemo: () => void
  updateSettings: (patch: Partial<SaasState['settings']>) => void
  savePlan: (plan: Plan) => void
  archivePlan: (planId: string) => void
  approveSeller: (sellerId: string, status: Seller['status']) => void
  approveReseller: (resellerId: string, status: Reseller['status']) => void
  placeOrder: (input: Parameters<typeof placeOrderEngine>[1]) => Order
  confirmOrder: (orderId: string, decision: 'confirmed' | 'rejected' | 'cancellation_requested', note?: string) => void
  advanceOrder: (orderId: string, next: Order['status'], courier?: { name: string; tracking: string }) => void
  remitCod: (orderId: string, reference: string) => void
  settleOrder: (orderId: string) => void
  refundOrder: (orderId: string, reason: string) => void
  requestWithdrawal: (amount: number, method: string, reference: string) => Withdrawal
  decideWithdrawal: (withdrawalId: string, approved: boolean, reason?: string) => void
  reconcileCourier: (input: { orderId: string; reference: string; collected: number; remitted: number; fees: number }) => void
  addDomain: (storeId: string, domain: string) => void
  verifyDomain: (domainId: string, status: 'verified' | 'failed') => void
  requestSubscription: (planId: string, cycle: 'monthly' | 'yearly', reference: string) => void
  cancelSubscription: () => void
  toggleMarkupRule: (ruleId: string) => void
  activateSubscription: (userId: string, planId: string, cycle: 'monthly' | 'yearly', reference: string, price?: number) => void
  registerReseller: (input: { name: string; email: string; phone: string; address: string; storeName: string; slug: string; planId: string; referralCode?: string }) => void
  registerSeller: (input: { name: string; email: string; phone: string; businessName: string; address: string; city: string }) => void
  registerCustomer: (input: { name: string; email: string; phone: string }) => void
  saveStore: (store: Store) => void
  addListing: (productId: string, sellingPrice: number) => void
  updateListing: (listingId: string, sellingPrice: number, active?: boolean) => void
  removeListing: (listingId: string) => void
  saveProduct: (product: Product) => void
  saveTheme: (theme: Theme) => void
  createLanding: (title: string, slug: string, template: string) => LandingPage
  saveLanding: (page: LandingPage) => void
  saveAd: (ad: Ad) => void
  reviewAd: (adId: string, status: Ad['status'], note?: string) => void
  trackAd: (adId: string, event: 'impressions' | 'clicks' | 'conversions') => void
  trackListing: (listingId: string) => void
  saveCourse: (course: Course) => void
  addLesson: (courseId: string, lesson: Omit<Lesson, 'id'>) => void
  trackLesson: (lessonId: string, complete: boolean) => void
  createTicket: (input: { subject: string; category: string; priority: Ticket['priority']; body: string }) => Ticket
  replyTicket: (ticketId: string, body: string, internal?: boolean) => void
  setTicketStatus: (ticketId: string, status: Ticket['status']) => void
  markNotificationsRead: () => void
  saveMarkupRule: (scope: 'global' | 'product' | 'seller' | 'reseller', targetId: string | undefined, percent: number) => void
  addMedia: (input: MediaUploadInput) => MediaAsset
  updateMedia: (asset: MediaAsset) => void
  deleteMedia: (assetId: string) => void
  reviewMedia: (assetId: string, status: MediaAsset['status'], note?: string) => void
  saveGallery: (gallery: MediaGallery) => void
  deleteGallery: (galleryId: string) => void
  addYoutubeEmbed: (input: Omit<YoutubeEmbed, 'id' | 'ownerUserId' | 'videoId' | 'createdAt' | 'status'>) => YoutubeEmbed
  removeYoutubeEmbed: (embedId: string) => void
  attachStoreMedia: (storeId: string, assetId: string, role: 'logo' | 'cover' | 'banner' | 'gallery', blockId?: string) => void
  detachStoreMedia: (storeMediaId: string) => void
  attachProductMedia: (productId: string, assetId: string, role: 'image' | 'video', primary?: boolean) => void
  detachProductMedia: (productMediaId: string) => void
  trackMediaUse: (assetId: string, action: 'view' | 'use' | 'download' | 'copy' | 'share', context: 'store' | 'product' | 'landing' | 'ad' | 'library', contextId?: string) => void
  cleanupUnusedMedia: () => string[]
}

export interface MediaUploadInput {
  title: string
  kind: MediaKind
  scope: 'personal' | 'central'
  mimeType: string
  sizeBytes: number
  width: number
  height: number
  storageKey?: string
  url?: string
  alt?: string
  description?: string
  permissions?: Partial<MediaAsset['permissions']>
  galleryId?: string
  sourceAssetId?: string
  status?: MediaAsset['status']
}

const SaasContext = createContext<SaasContextValue | null>(null)
const PREVIEW_SESSION: Session = { userId: 'u_admin', role: 'super_admin', preview: true }

function readState(): SaasState {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    if (raw) return JSON.parse(raw) as SaasState
  } catch {
    /* storage is optional */
  }
  return createSeed()
}

function readSession(): Session {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (raw) return JSON.parse(raw) as Session
  } catch {
    /* storage is optional */
  }
  return PREVIEW_SESSION
}

export function SaasProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SaasState>(readState)
  const [session, setSession] = useState<Session>(readSession)
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state))
    } catch {
      /* storage is optional */
    }
  }, [state])

  useEffect(() => {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    } catch {
      /* storage is optional */
    }
  }, [session])

  const mutate = useCallback((fn: (draft: SaasState) => void) => {
    const draft = structuredClone(stateRef.current)
    fn(draft)
    stateRef.current = draft
    setState(draft)
  }, [])

  const user = state.users.find((u) => u.id === session.userId) ?? state.users[0]

  const actions = useMemo<Actions>(() => {
    const actor = () => ({ id: session.userId, role: session.role })
    const requireAdmin = () => assert(['super_admin', 'admin', 'staff'].includes(session.role), 'Only platform staff can do this.')
    const requireReseller = () => {
      const reseller = state.resellers.find((r) => r.userId === session.userId)
      assert(reseller, 'Reseller profile not found.')
      return reseller
    }
    const requireSeller = () => {
      const seller = state.sellers.find((s) => s.userId === session.userId)
      assert(seller, 'Seller profile not found.')
      return seller
    }

    return {
      switchRole(userId) {
        const next = stateRef.current.users.find((u) => u.id === userId)
        assert(next, 'User not found.')
        setSession({ userId: next.id, role: next.role, preview: true })
      },
      resetDemo() {
        const fresh = createSeed()
        stateRef.current = fresh
        setState(fresh)
        setSession(PREVIEW_SESSION)
      },
      updateSettings(patch) {
        requireAdmin()
        mutate((draft) => {
          Object.assign(draft.settings, patch)
          audit(draft, actor().id, 'settings.updated', 'platform_settings', JSON.stringify(patch))
        })
      },
      savePlan(plan) {
        requireAdmin()
        mutate((draft) => {
          const existing = draft.plans.find((p) => p.id === plan.id)
          if (existing) Object.assign(existing, plan)
          else draft.plans.push(plan)
          audit(draft, actor().id, existing ? 'plan.updated' : 'plan.created', 'subscription_plans', plan.name)
        })
      },
      archivePlan(planId) {
        requireAdmin()
        mutate((draft) => {
          const plan = draft.plans.find((p) => p.id === planId)
          if (plan) {
            plan.archived = true
            plan.active = false
          }
        })
      },
      approveSeller(sellerId, status) {
        requireAdmin()
        mutate((draft) => {
          const seller = draft.sellers.find((s) => s.id === sellerId)
          assert(seller, 'Seller not found.')
          seller.status = status
          notify(draft, seller.userId, `Seller ${status}`, `Your seller application is now ${status}.`)
          audit(draft, actor().id, `seller.${status}`, 'seller_profiles', seller.businessName)
        })
      },
      approveReseller(resellerId, status) {
        requireAdmin()
        mutate((draft) => {
          const reseller = draft.resellers.find((r) => r.id === resellerId)
          assert(reseller, 'Reseller not found.')
          reseller.status = status
          const store = draft.stores.find((s) => s.resellerId === reseller.id)
          const paidPlan = Boolean(activePlan(draft, reseller.userId))
          if (store) store.published = status === 'approved' && paidPlan
          notify(
            draft,
            reseller.userId,
            `Reseller ${status}`,
            status === 'approved' && !paidPlan
              ? 'Your account is approved. Activate a plan before publishing your store.'
              : `Your reseller account is now ${status}.`,
          )
          audit(draft, actor().id, `reseller.${status}`, 'reseller_profiles', reseller.storeName)
        })
      },
      placeOrder(input) {
        let order: Order | null = null
        mutate((draft) => {
          order = placeOrderEngine(draft, input)
        })
        assert(order, 'Order could not be placed.')
        return order
      },
      confirmOrder(orderId, decision, note = '') {
        mutate((draft) => confirmOrderEngine(draft, orderId, actor(), decision, note))
      },
      advanceOrder(orderId, next, courier) {
        mutate((draft) => advanceOrderEngine(draft, orderId, actor(), next, courier))
      },
      remitCod(orderId, reference) {
        mutate((draft) => remitCodEngine(draft, orderId, reference))
      },
      settleOrder(orderId) {
        mutate((draft) => settleOrderEngine(draft, orderId, actor()))
      },
      refundOrder(orderId, reason) {
        mutate((draft) => refundOrderEngine(draft, orderId, actor(), reason))
      },
      requestWithdrawal(amount, method, reference) {
        const role = session.role === 'seller' ? 'seller' : session.role === 'reseller' ? 'reseller' : null
        assert(role, 'Only sellers and resellers can withdraw.')
        const owner = role === 'seller'
          ? stateRef.current.sellers.find((s) => s.userId === session.userId)
          : stateRef.current.resellers.find((r) => r.userId === session.userId)
        assert(owner, `${role === 'seller' ? 'Seller' : 'Reseller'} profile not found.`)
        let withdrawal: Withdrawal | null = null
        mutate((draft) => {
          withdrawal = requestWithdrawalEngine(draft, session.userId, role, amount, method, reference)
        })
        assert(withdrawal, 'Withdrawal could not be created.')
        return withdrawal
      },
      cancelSubscription() {
        mutate((draft) => {
          const openSubscriptions = draft.subscriptions.filter(
            (s) => s.userId === session.userId && ['active', 'trialing', 'pending_payment'].includes(s.status),
          )
          assert(openSubscriptions.length > 0, 'No active subscription to cancel.')
          for (const subscription of openSubscriptions) subscription.status = 'cancelled'
          const reseller = draft.resellers.find((r) => r.userId === session.userId)
          const store = reseller ? draft.stores.find((s) => s.resellerId === reseller.id) : null
          if (store) store.published = false
          notify(draft, session.userId, 'Subscription cancelled', 'Your store was unpublished and new orders are blocked. Existing data is retained.')
          audit(draft, session.userId, 'subscription.cancelled', 'subscriptions', openSubscriptions.map((s) => s.id).join(','))
        })
      },
      toggleMarkupRule(ruleId) {
        requireAdmin()
        mutate((draft) => {
          const rule = draft.markupRules.find((r) => r.id === ruleId)
          assert(rule, 'Rule not found.')
          rule.active = !rule.active
          audit(draft, actor().id, rule.active ? 'markup.enabled' : 'markup.disabled', 'platform_markup_rules', rule.id)
        })
      },
      requestSubscription(planId, cycle, reference) {
        const plan = stateRef.current.plans.find((p) => p.id === planId && p.active && !p.archived)
        assert(plan, 'Plan is unavailable.')
        assert(reference.trim().length >= 3, 'Enter the payment reference you used.')
        if (plan.audience === 'seller') {
          assert(stateRef.current.sellers.some((s) => s.userId === session.userId), 'A seller profile is required for this plan.')
        } else {
          assert(stateRef.current.resellers.some((r) => r.userId === session.userId), 'A reseller profile is required for this plan.')
        }
        mutate((draft) => {
          const amount = cycle === 'yearly' ? plan.yearly : plan.monthly
          for (const sub of draft.subscriptions.filter((s) => s.userId === session.userId)) {
            if (sub.status === 'pending_payment') sub.status = 'expired'
            else if (amount === 0 && ['active', 'trialing'].includes(sub.status)) sub.status = 'expired'
          }
          draft.subscriptions.push({
            id: uid('sub'), userId: session.userId, role: plan.audience === 'seller' ? 'seller' : 'reseller',
            planId, status: amount === 0 ? 'active' : 'pending_payment', cycle, price: amount,
            startedAt: amount === 0 ? new Date().toISOString() : null,
            endsAt: amount === 0 ? new Date(Date.now() + (cycle === 'yearly' ? 365 : 30) * 86400_000).toISOString() : null,
          })
          const reseller = draft.resellers.find((r) => r.userId === session.userId)
          if (reseller) reseller.planId = planId
          for (const admin of draft.users.filter((u) => u.role === 'super_admin' || u.role === 'admin')) {
            notify(draft, admin.id, 'Subscription payment to verify', `${plan.name} · ${amount / 100} BDT · ref ${reference}`)
          }
          audit(draft, session.userId, 'subscription.requested', 'subscriptions', `${plan.name} ${cycle}`)
        })
      },
      decideWithdrawal(withdrawalId, approved, reason = '') {
        mutate((draft) => decideWithdrawalEngine(draft, withdrawalId, actor(), approved, reason))
      },
      reconcileCourier(input) {
        mutate((draft) => { reconcileCourierEngine(draft, actor(), input) })
      },
      addDomain(storeId, domain) {
        const reseller = requireReseller()
        assert(activePlan(stateRef.current, session.userId)?.customDomain, 'Custom domains are not included in your plan.')
        const store = stateRef.current.stores.find((s) => s.id === storeId && s.resellerId === reseller.id)
        assert(store, 'Store not found.')
        assert(/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(domain.trim()), 'Enter a valid domain such as myshop.com')
        assert(!stateRef.current.domains.some((d) => d.domain === domain.trim()), 'That domain is already connected.')
        mutate((draft) => {
          draft.domains.push({
            id: uid('dom'), resellerId: reseller.id, storeId, domain: domain.trim(),
            status: 'pending', token: `bz-verify-${Math.random().toString(16).slice(2, 10)}`, createdAt: new Date().toISOString(),
          })
        })
      },
      verifyDomain(domainId, status) {
        requireAdmin()
        mutate((draft) => {
          const domain = draft.domains.find((d) => d.id === domainId)
          assert(domain, 'Domain not found.')
          domain.status = status
          audit(draft, actor().id, `domain.${status}`, 'custom_domains', domain.domain)
        })
      },
      activateSubscription(userId, planId, cycle, reference, price) {
        mutate((draft) => activateSubscriptionEngine(draft, actor(), userId, planId, cycle, reference, price))
      },
      registerReseller(input) {
        assert(input.name.trim().length > 2 && input.storeName.trim().length > 1, 'Enter your name and store name.')
        assert(input.email.includes('@'), 'Enter a valid email.')
        assert(!stateRef.current.users.some((u) => u.email.toLowerCase() === input.email.trim().toLowerCase()), 'An account with this email already exists.')
        assert(/^[a-z0-9][a-z0-9-]{2,62}$/.test(input.slug), 'Slug must be 3–63 lowercase letters, numbers or dashes.')
        assert(!stateRef.current.stores.some((s) => s.slug === input.slug), 'That store URL is already taken.')
        const plan = stateRef.current.plans.find((p) => p.id === input.planId && p.active)
        assert(plan, 'Choose a valid plan.')
        const userId = uid('user')
        const resellerId = uid('reseller')
        const storeId = uid('store')
        const referral = stateRef.current.resellers.find(
          (r) => r.referralCode.toUpperCase() === input.referralCode?.trim().toUpperCase(),
        )
        mutate((draft) => {
          draft.users.push({ id: userId, name: input.name, email: input.email, phone: input.phone, role: 'reseller' })
          draft.resellers.push({
            id: resellerId, userId, fullName: input.name.trim(), storeName: input.storeName.trim(),
            phone: input.phone, email: input.email, address: input.address, status: 'pending',
            planId: plan.id, referralCode: `BZ${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
            referrerId: referral?.id, payout: '', createdAt: new Date().toISOString(),
          })
          draft.stores.push({
            id: storeId, resellerId, name: input.storeName.trim(), slug: input.slug,
            logoText: input.storeName.trim().slice(0, 2).toUpperCase(), cover: '/images/market/panjabi.jpg',
            tagline: 'A new Bazario storefront.', description: 'Tell customers what makes your store different.',
            contact: { phone: input.phone, email: input.email, address: input.address },
            socials: { facebook: '', instagram: '', whatsapp: '' },
            colors: { primary: '#8a4b3f', accent: '#1d2a26', surface: '#fbf6ee' },
            typography: 'editorial', nav: [{ label: 'Shop', pageSlug: '' }],
            footer: `${input.storeName} · Powered by Bazario`,
            seo: { title: input.storeName, description: `Shop from ${input.storeName}` },
            themeId: 'theme_editorial', published: false,
            blocks: [
              { id: uid('blk'), type: 'hero', content: { heading: `Welcome to ${input.storeName}`, subheading: 'A short, honest collection.', image: '/images/market/panjabi.jpg' } },
              { id: uid('blk'), type: 'gallery', content: { heading: 'A first look', assetIds: '' } },
            ],
          })
          draft.subscriptions.push({
            id: uid('sub'), userId, role: 'reseller', planId: plan.id,
            status: plan.monthly > 0 ? 'pending_payment' : 'active', cycle: 'monthly',
            price: plan.monthly, startedAt: plan.monthly > 0 ? null : new Date().toISOString(),
            endsAt: plan.monthly > 0 ? null : new Date(Date.now() + 30 * 86400_000).toISOString(),
          })
          for (const admin of draft.users.filter((u) => u.role === 'super_admin' || u.role === 'admin')) {
            notify(draft, admin.id, 'New reseller application', `${input.storeName} is waiting for approval.`)
          }
          audit(draft, userId, 'reseller.registered', 'reseller_profiles', input.storeName)
        })
        setSession({ userId, role: 'reseller', preview: true })
      },
      registerSeller(input) {
        assert(input.name.trim().length > 2 && input.businessName.trim().length > 1, 'Enter your name and business name.')
        assert(input.email.includes('@'), 'Enter a valid email.')
        assert(!stateRef.current.users.some((u) => u.email.toLowerCase() === input.email.trim().toLowerCase()), 'An account with this email already exists.')
        const userId = uid('user')
        const sellerId = uid('seller')
        mutate((draft) => {
          draft.users.push({ id: userId, name: input.name, email: input.email, phone: input.phone, role: 'seller' })
          draft.sellers.push({
            id: sellerId, userId, businessName: input.businessName.trim(), address: input.address,
            city: input.city, phone: input.phone, email: input.email, status: 'pending', payout: '',
            createdAt: new Date().toISOString(),
          })
          for (const admin of draft.users.filter((u) => u.role === 'super_admin' || u.role === 'admin')) {
            notify(draft, admin.id, 'New seller application', `${input.businessName} is waiting for approval.`)
          }
          audit(draft, userId, 'seller.registered', 'seller_profiles', input.businessName)
        })
        setSession({ userId, role: 'seller', preview: true })
      },
      registerCustomer(input) {
        assert(input.name.trim().length > 1 && input.email.includes('@'), 'Enter your name and email.')
        assert(!stateRef.current.users.some((u) => u.email.toLowerCase() === input.email.trim().toLowerCase()), 'An account with this email already exists.')
        const userId = uid('user')
        mutate((draft) => {
          draft.users.push({ id: userId, name: input.name, email: input.email, phone: input.phone, role: 'customer' })
        })
        setSession({ userId, role: 'customer', preview: true })
      },
      saveStore(store) {
        const reseller = requireReseller()
        assert(store.resellerId === reseller.id, 'You can only edit your own store.')
        assert(!stateRef.current.stores.some((s) => s.slug === store.slug && s.id !== store.id), 'That store URL is already taken.')
        const theme = stateRef.current.themes.find((t) => t.id === store.themeId)
        assert(theme && canUseTheme(stateRef.current, session.userId, theme.tier), 'Your plan does not include that theme.')
        if (store.published) {
          assert(reseller.status === 'approved', 'Your store must be approved before publishing.')
          assert(activePlan(stateRef.current, session.userId), 'An active plan is required to publish your store.')
        }
        mutate((draft) => {
          const existing = draft.stores.find((s) => s.id === store.id)
          assert(existing, 'Store not found.')
          Object.assign(existing, store)
          audit(draft, actor().id, 'store.updated', 'reseller_stores', store.slug)
        })
      },
      addListing(productId, sellingPrice) {
        const reseller = requireReseller()
        assert(reseller.status === 'approved', 'Your reseller account must be approved first.')
        const plan = activePlan(stateRef.current, session.userId)
        const existing = stateRef.current.resellerProducts.find((rp) => rp.resellerId === reseller.id && rp.productId === productId)
        const count = stateRef.current.resellerProducts.filter((rp) => rp.resellerId === reseller.id && rp.active).length
        assert(plan, 'Choose a subscription plan before adding products.')
        if (!existing) assert(count < plan.productLimit, `Your ${plan.name} plan allows ${plan.productLimit} active products.`)
        mutate((draft) => {
          const store = draft.stores.find((s) => s.resellerId === reseller.id)
          const product = draft.products.find((p) => p.id === productId)
          assert(store && product && product.resaleEnabled && product.active, 'Product is not available for resale.')
          const percent = resolveMarkupPercent(draft, product, reseller.id)
          const base = product.basePrice + Math.round((product.basePrice * percent) / 100)
          assert(sellingPrice >= base + product.fixedFee, 'Selling price cannot be below the reseller base price plus platform fee.')
          if (product.minSellingPrice != null) assert(sellingPrice >= product.minSellingPrice, 'Below the allowed minimum price.')
          if (product.maxSellingPrice != null) assert(sellingPrice <= product.maxSellingPrice, 'Above the allowed maximum price.')
          if (existing) {
            existing.sellingPrice = sellingPrice
            existing.active = true
          } else {
            draft.resellerProducts.push({
              id: uid('rp'), resellerId: reseller.id, storeId: store.id, productId,
              sellingPrice, active: true, clicks: 0, ordersCount: 0,
            })
          }
        })
      },
      updateListing(listingId, sellingPrice, active) {
        const reseller = requireReseller()
        if (active === true) {
          assert(reseller.status === 'approved', 'Your reseller account must be approved first.')
          const plan = activePlan(stateRef.current, session.userId)
          assert(plan, 'An active plan is required to sell this listing.')
          const current = stateRef.current.resellerProducts.find((rp) => rp.id === listingId)
          if (current && !current.active) {
            const activeCount = stateRef.current.resellerProducts.filter((rp) => rp.resellerId === reseller.id && rp.active).length
            assert(activeCount < plan.productLimit, `Your ${plan.name} plan allows ${plan.productLimit} active products.`)
          }
        }
        mutate((draft) => {
          const listing = draft.resellerProducts.find((rp) => rp.id === listingId && rp.resellerId === reseller.id)
          assert(listing, 'Listing not found.')
          const product = draft.products.find((p) => p.id === listing.productId)
          assert(product, 'Product not found.')
          const markup = resolveMarkupPercent(draft, product, reseller.id)
          const base = product.basePrice + Math.round((product.basePrice * markup) / 100)
          assert(sellingPrice >= base + product.fixedFee, 'Selling price cannot be below the reseller base price plus platform fee.')
          if (product.minSellingPrice != null) assert(sellingPrice >= product.minSellingPrice, 'Below the allowed minimum price.')
          if (product.maxSellingPrice != null) assert(sellingPrice <= product.maxSellingPrice, 'Above the allowed maximum price.')
          listing.sellingPrice = sellingPrice
          if (active != null) listing.active = active
        })
      },
      removeListing(listingId) {
        const reseller = requireReseller()
        mutate((draft) => {
          draft.resellerProducts = draft.resellerProducts.filter((rp) => !(rp.id === listingId && rp.resellerId === reseller.id))
        })
      },
      saveProduct(product) {
        const seller = requireSeller()
        assert(seller.status === 'approved', 'Your seller account must be approved before publishing products.')
        assert(product.sellerId === seller.id, 'You can only edit your own products.')
        mutate((draft) => {
          const existing = draft.products.find((p) => p.id === product.id)
          if (existing) Object.assign(existing, product)
          else draft.products.push({ ...product, id: uid('product') })
          audit(draft, actor().id, existing ? 'product.updated' : 'product.created', 'products', product.name.en)
        })
      },
      saveTheme(theme) {
        requireAdmin()
        mutate((draft) => {
          const existing = draft.themes.find((t) => t.id === theme.id)
          if (existing) Object.assign(existing, theme)
          else draft.themes.push({ ...theme, id: uid('theme') })
        })
      },
      createLanding(title, slug, template) {
        const reseller = requireReseller()
        assert(reseller.status === 'approved', 'Your reseller account must be approved first.')
        const plan = activePlan(stateRef.current, session.userId)
        assert(plan, 'A plan is required.')
        const count = stateRef.current.landingPages.filter((p) => p.resellerId === reseller.id).length
        assert(count < plan.landingPageLimit, `Your ${plan.name} plan allows ${plan.landingPageLimit} landing pages.`)
        assert(/^[a-z0-9][a-z0-9-]{1,62}$/.test(slug), 'Use lowercase letters, numbers and dashes.')
        assert(!stateRef.current.landingPages.some((p) => p.resellerId === reseller.id && p.slug === slug), 'That slug is already used.')
        const store = stateRef.current.stores.find((s) => s.resellerId === reseller.id)
        assert(store, 'Store not found.')
        const page: LandingPage = {
          id: uid('page'), resellerId: reseller.id, storeId: store.id, title, slug, template,
          published: false,
          blocks: [
            { id: uid('blk'), type: 'hero', content: { heading: title, subheading: 'A short, specific promise for your customer.', image: '/images/market/panjabi.jpg' } },
            { id: uid('blk'), type: 'text', content: { body: 'Explain what you sell, who it is for and why they should trust you. Keep it concrete.' } },
            { id: uid('blk'), type: 'cta', content: { label: 'Shop now', url: `/s/${store.slug}` } },
          ],
        }
        mutate((draft) => {
          draft.landingPages.push(page)
        })
        return page
      },
      saveLanding(page) {
        const reseller = requireReseller()
        assert(page.resellerId === reseller.id, 'You can only edit your own pages.')
        for (const block of page.blocks) {
          if (block.type === 'cta' && block.content.url) assert(safeHref(block.content.url), 'CTA links must be a site path or an https URL.')
        }
        if (page.published) {
          assert(reseller.status === 'approved', 'Your store must be approved before publishing pages.')
          assert(activePlan(stateRef.current, session.userId), 'An active plan is required to publish pages.')
        }
        mutate((draft) => {
          const index = draft.landingPages.findIndex((p) => p.id === page.id)
          assert(index >= 0, 'Landing page not found.')
          draft.landingPages[index] = structuredClone(page)
        })
      },
      saveAd(ad) {
        const reseller = requireReseller()
        assert(reseller.status === 'approved', 'Your reseller account must be approved first.')
        assert(ad.resellerId === reseller.id, 'You can only create your own campaigns.')
        assert(Boolean(safeHref(ad.targetUrl)), 'Campaign links must be a site path or an https URL.')
        const plan = activePlan(stateRef.current, session.userId)
        assert(plan?.adsEnabled, 'Advertising is not included in your plan.')
        mutate((draft) => {
          const existing = draft.ads.find((a) => a.id === ad.id)
          if (existing) Object.assign(existing, ad, { status: existing.status === 'active' ? 'active' : 'pending' })
          else draft.ads.push({ ...ad, id: uid('ad'), status: 'pending', impressions: 0, clicks: 0, conversions: 0 })
        })
      },
      reviewAd(adId, status, note = '') {
        requireAdmin()
        mutate((draft) => {
          const ad = draft.ads.find((a) => a.id === adId)
          assert(ad, 'Campaign not found.')
          ad.status = status
          ad.reviewNote = note
          if (ad.resellerId) {
            const reseller = draft.resellers.find((r) => r.id === ad.resellerId)
            if (reseller) notify(draft, reseller.userId, `Campaign ${status}`, ad.title)
          }
        })
      },
      trackAd(adId, event) {
        mutate((draft) => {
          const ad = draft.ads.find((a) => a.id === adId)
          if (!ad) return
          if (event === 'impressions') ad.impressions += 1
          if (event === 'clicks') ad.clicks += 1
          if (event === 'conversions') ad.conversions += 1
        })
      },
      trackListing(listingId) {
        mutate((draft) => {
          const listing = draft.resellerProducts.find((rp) => rp.id === listingId)
          if (listing) listing.clicks += 1
        })
      },
      saveCourse(course) {
        requireAdmin()
        mutate((draft) => {
          const existing = draft.courses.find((c) => c.id === course.id)
          if (existing) Object.assign(existing, course)
          else draft.courses.push({ ...course, id: uid('course') })
        })
      },
      addLesson(courseId, lesson) {
        requireAdmin()
        assert(youtubeId(lesson.youtubeUrl), 'Enter a valid YouTube watch, share or embed URL.')
        mutate((draft) => {
          const course = draft.courses.find((c) => c.id === courseId)
          assert(course, 'Course not found.')
          course.lessons.push({ ...lesson, id: uid('lesson') })
        })
      },
      trackLesson(lessonId, complete) {
        mutate((draft) => {
          const list = new Set(draft.progress[session.userId] ?? [])
          if (complete) list.add(lessonId)
          else list.delete(lessonId)
          draft.progress[session.userId] = [...list]
        })
      },
      createTicket(input) {
        assert(input.subject.trim().length > 3 && input.body.trim().length > 3, 'Add a subject and a message.')
        const ticket: Ticket = {
          id: uid('ticket'), userId: session.userId, role: session.role, subject: input.subject,
          category: input.category, priority: input.priority, status: 'open',
          createdAt: new Date().toISOString(),
          messages: [{ id: uid('msg'), senderId: session.userId, senderRole: session.role, body: input.body, at: new Date().toISOString() }],
        }
        mutate((draft) => {
          draft.tickets.unshift(ticket)
          for (const admin of draft.users.filter((u) => u.role === 'super_admin' || u.role === 'admin')) {
            notify(draft, admin.id, 'New support ticket', input.subject)
          }
        })
        return ticket
      },
      replyTicket(ticketId, body, internal = false) {
        assert(body.trim().length > 0, 'Write a message.')
        if (internal) requireAdmin()
        mutate((draft) => {
          const ticket = draft.tickets.find((t) => t.id === ticketId)
          assert(ticket, 'Ticket not found.')
          const canReply = ticket.userId === session.userId || ['super_admin', 'admin', 'staff'].includes(session.role)
          assert(canReply, 'You cannot reply to this ticket.')
          ticket.messages.push({
            id: uid('msg'), senderId: session.userId, senderRole: session.role,
            body, at: new Date().toISOString(), internal,
          })
          if (ticket.status === 'open') ticket.status = 'in_progress'
          const other = ticket.userId === session.userId ? null : ticket.userId
          if (other) notify(draft, other, 'Support replied', ticket.subject)
        })
      },
      setTicketStatus(ticketId, status) {
        mutate((draft) => {
          const ticket = draft.tickets.find((t) => t.id === ticketId)
          if (!ticket) return
          const can = ticket.userId === session.userId || ['super_admin', 'admin', 'staff'].includes(session.role)
          assert(can, 'Not allowed.')
          ticket.status = status
        })
      },
      markNotificationsRead() {
        mutate((draft) => {
          for (const item of draft.notifications) {
            if (item.userId === session.userId) item.read = true
          }
        })
      },
      saveMarkupRule(scope, targetId, percent) {
        requireAdmin()
        assert(percent >= 0 && percent <= 100, 'Markup must be between 0 and 100.')
        mutate((draft) => {
          const existing = draft.markupRules.find((r) => r.scope === scope && (r.targetId ?? '') === (targetId ?? ''))
          if (existing) {
            existing.percent = percent
            existing.active = true
          } else {
            draft.markupRules.push({ id: uid('markup'), scope, targetId, percent, active: true })
          }
          audit(draft, actor().id, 'markup.updated', 'platform_markup_rules', `${scope}:${targetId ?? 'all'}:${percent}`)
        })
      },
      addMedia(input) {
        const isPlatform = ['super_admin', 'admin', 'staff'].includes(session.role)
        assert(isPlatform || session.role === 'seller' || session.role === 'reseller', 'Only platform staff, sellers and resellers can upload media.')
        assert(input.scope !== 'central' || isPlatform, 'Only platform staff can publish to the central library.')
        assert(input.title.trim().length >= 2, 'Give the asset a clear title.')
        assert(input.sizeBytes > 0 && input.sizeBytes <= stateRef.current.settings.mediaMaxUploadMb * 1024 * 1024, `The file limit is ${stateRef.current.settings.mediaMaxUploadMb} MB.`)
        assert(input.mimeType.startsWith('image/'), 'Only image uploads are supported. Use YouTube for video.')
        const used = mediaUsedBytes(stateRef.current, session.userId)
        const quota = mediaQuotaBytes(stateRef.current, session.userId, session.role)
        assert(quota > 0, 'Your account does not include media storage.')
        assert(used + input.sizeBytes <= quota, `Storage quota reached. ${Math.max(0, quota - used) / (1024 * 1024) < 1 ? 'Less than 1 MB' : `${Math.round((quota - used) / (1024 * 1024))} MB`} remains.`)
        const role = (isPlatform ? 'admin' : session.role) as MediaRole
        const asset: MediaAsset = {
          id: uid('media'), ownerUserId: session.userId, ownerRole: role, scope: input.scope, kind: input.kind,
          title: input.title.trim(), alt: input.alt?.trim() || input.title.trim(), description: input.description?.trim() ?? '',
          storageKey: input.storageKey, url: input.url, mimeType: input.mimeType, sizeBytes: input.sizeBytes,
          width: input.width, height: input.height,
          status: input.scope === 'central' || isPlatform || !stateRef.current.settings.mediaRequireApproval ? 'approved' : 'pending',
          permissions: {
            reuse: input.scope === 'central', edit: false, download: input.scope === 'central', share: input.scope === 'central',
            ...input.permissions,
          },
          galleryId: input.galleryId, sourceAssetId: input.sourceAssetId, downloads: 0,
          createdAt: new Date().toISOString(),
        }
        mutate((draft) => {
          draft.mediaAssets.unshift(asset)
          draft.mediaUsage.unshift({ id: uid('mu'), assetId: asset.id, userId: session.userId, action: 'use', context: 'library', at: new Date().toISOString() })
          if (input.galleryId) {
            const gallery = draft.mediaGalleries.find((g) => g.id === input.galleryId && g.ownerUserId === session.userId)
            assert(gallery, 'Gallery not found.')
            gallery.assetIds.push(asset.id)
          }
          audit(draft, session.userId, 'media.uploaded', 'media_assets', `${asset.title} · ${asset.sizeBytes} bytes`)
        })
        return asset
      },
      updateMedia(asset) {
        const isPlatform = ['super_admin', 'admin', 'staff'].includes(session.role)
        mutate((draft) => {
          const existing = draft.mediaAssets.find((item) => item.id === asset.id)
          assert(existing, 'Media asset not found.')
          assert(isPlatform || existing.ownerUserId === session.userId, 'You can only edit your own media.')
          if (!isPlatform) {
            existing.title = asset.title
            existing.alt = asset.alt
            existing.description = asset.description
            existing.galleryId = asset.galleryId
            existing.kind = asset.kind
          } else {
            Object.assign(existing, asset, { id: existing.id, ownerUserId: existing.ownerUserId, ownerRole: existing.ownerRole })
          }
          audit(draft, session.userId, 'media.updated', 'media_assets', existing.title)
        })
      },
      deleteMedia(assetId) {
        const asset = stateRef.current.mediaAssets.find((item) => item.id === assetId)
        assert(asset, 'Media asset not found.')
        const isPlatform = ['super_admin', 'admin', 'staff'].includes(session.role)
        assert(isPlatform || asset.ownerUserId === session.userId, 'You can only delete your own media.')
        const references = mediaReferences(stateRef.current, assetId)
        assert(references.length === 0, `This asset is still used by ${references[0].label}. Remove it there first.`)
        mutate((draft) => {
          draft.mediaAssets = draft.mediaAssets.filter((item) => item.id !== assetId)
          draft.mediaGalleries = draft.mediaGalleries.map((gallery) => ({ ...gallery, assetIds: gallery.assetIds.filter((id) => id !== assetId) }))
          draft.storeMedia = draft.storeMedia.filter((item) => item.assetId !== assetId)
          draft.productMedia = draft.productMedia.filter((item) => item.assetId !== assetId)
          audit(draft, session.userId, 'media.deleted', 'media_assets', asset.title)
        })
      },
      reviewMedia(assetId, status, note = '') {
        requireAdmin()
        mutate((draft) => {
          const asset = draft.mediaAssets.find((item) => item.id === assetId)
          assert(asset, 'Media asset not found.')
          asset.status = status
          asset.reviewNote = note
          if (!['approved', 'disabled'].includes(status)) asset.permissions.reuse = false
          notify(draft, asset.ownerUserId, `Media ${status}`, `${asset.title}${note ? ` · ${note}` : ''}`)
          audit(draft, session.userId, `media.${status}`, 'media_assets', asset.title)
        })
      },
      saveGallery(gallery) {
        const isPlatform = ['super_admin', 'admin', 'staff'].includes(session.role)
        assert(gallery.title.trim().length >= 2, 'Give the gallery a title.')
        assert(isPlatform || gallery.ownerUserId === session.userId, 'You can only edit your own galleries.')
        for (const assetId of gallery.assetIds) {
          const asset = stateRef.current.mediaAssets.find((item) => item.id === assetId)
          assert(asset && canUseAsset(asset, session.userId, session.role), 'A gallery asset is no longer available.')
        }
        mutate((draft) => {
          const existing = draft.mediaGalleries.find((item) => item.id === gallery.id)
          if (existing) Object.assign(existing, gallery)
          else draft.mediaGalleries.unshift({ ...gallery, id: uid('gallery'), createdAt: new Date().toISOString() })
          audit(draft, session.userId, existing ? 'media.gallery_updated' : 'media.gallery_created', 'media_galleries', gallery.title)
        })
      },
      deleteGallery(galleryId) {
        const isPlatform = ['super_admin', 'admin', 'staff'].includes(session.role)
        const gallery = stateRef.current.mediaGalleries.find((item) => item.id === galleryId)
        assert(gallery, 'Gallery not found.')
        assert(isPlatform || gallery.ownerUserId === session.userId, 'You can only delete your own galleries.')
        mutate((draft) => {
          draft.mediaGalleries = draft.mediaGalleries.filter((item) => item.id !== galleryId)
          for (const asset of draft.mediaAssets) if (asset.galleryId === galleryId) asset.galleryId = undefined
        })
      },
      addYoutubeEmbed(input) {
        const videoId = youtubeId(input.url)
        assert(videoId, 'Paste a valid YouTube watch, share, Shorts or embed URL.')
        assert(input.title.trim().length >= 2, 'Give the video a title.')
        const isPlatform = ['super_admin', 'admin', 'staff'].includes(session.role)
        const mine = stateRef.current.youtubeEmbeds.filter((item) => item.ownerUserId === session.userId).length
        assert(mine < 24, 'You have reached the 24 video embed limit.')
        if (input.storeId) {
          const store = stateRef.current.stores.find((item) => item.id === input.storeId)
          assert(store && (isPlatform || stateRef.current.resellers.some((r) => r.id === store.resellerId && r.userId === session.userId)), 'You can only add videos to your own store.')
        }
        if (input.productId) {
          const product = stateRef.current.products.find((item) => item.id === input.productId)
          assert(product && (isPlatform || stateRef.current.sellers.some((s) => s.id === product.sellerId && s.userId === session.userId)), 'You can only add videos to your own products.')
        }
        if (input.landingPageId) {
          const page = stateRef.current.landingPages.find((item) => item.id === input.landingPageId)
          assert(page && (isPlatform || stateRef.current.resellers.some((r) => r.id === page.resellerId && r.userId === session.userId)), 'You can only add videos to your own pages.')
        }
        const embed: YoutubeEmbed = {
          ...input, id: uid('yt'), ownerUserId: session.userId, videoId, status: 'active', createdAt: new Date().toISOString(),
          title: input.title.trim(), url: input.url.trim(),
        }
        mutate((draft) => {
          draft.youtubeEmbeds.unshift(embed)
          audit(draft, session.userId, 'media.youtube_added', 'youtube_embeds', embed.title)
        })
        return embed
      },
      removeYoutubeEmbed(embedId) {
        const isPlatform = ['super_admin', 'admin', 'staff'].includes(session.role)
        const embed = stateRef.current.youtubeEmbeds.find((item) => item.id === embedId)
        assert(embed, 'Video embed not found.')
        assert(isPlatform || embed.ownerUserId === session.userId, 'You can only remove your own video embeds.')
        mutate((draft) => { draft.youtubeEmbeds = draft.youtubeEmbeds.filter((item) => item.id !== embedId) })
      },
      attachStoreMedia(storeId, assetId, role, blockId) {
        const reseller = requireReseller()
        const store = stateRef.current.stores.find((item) => item.id === storeId && item.resellerId === reseller.id)
        assert(store, 'Store not found.')
        const asset = stateRef.current.mediaAssets.find((item) => item.id === assetId)
        assert(asset && canUseAsset(asset, session.userId, session.role), 'That asset is not available for reuse.')
        mutate((draft) => {
          const target = draft.stores.find((item) => item.id === storeId)
          assert(target, 'Store not found.')
          if (role === 'logo' || role === 'cover') {
            draft.storeMedia = draft.storeMedia.filter((item) => !(item.storeId === storeId && item.role === role))
          }
          draft.storeMedia.push({ id: uid('sm'), storeId, assetId, role, position: nextMediaPosition(draft, storeId), blockId })
          const reference = mediaRef(assetId)
          if (role === 'logo') target.logoUrl = reference
          if (role === 'cover') target.cover = reference
          draft.mediaUsage.unshift({ id: uid('mu'), assetId, userId: session.userId, action: 'use', context: 'store', contextId: storeId, at: new Date().toISOString() })
          audit(draft, session.userId, 'media.store_attached', 'store_media', `${target.name} · ${role}`)
        })
      },
      detachStoreMedia(storeMediaId) {
        const reseller = requireReseller()
        const item = stateRef.current.storeMedia.find((row) => row.id === storeMediaId)
        assert(item, 'Store media not found.')
        const store = stateRef.current.stores.find((row) => row.id === item.storeId && row.resellerId === reseller.id)
        assert(store, 'Store not found.')
        mutate((draft) => {
          const target = draft.stores.find((row) => row.id === item.storeId)
          if (!target) return
          draft.storeMedia = draft.storeMedia.filter((row) => row.id !== storeMediaId)
          if (item.role === 'logo') target.logoUrl = undefined
          if (item.role === 'cover') target.cover = '/images/market/gadgets.jpg'
        })
      },
      attachProductMedia(productId, assetId, role, primary = false) {
        const isPlatform = ['super_admin', 'admin', 'staff'].includes(session.role)
        const seller = stateRef.current.sellers.find((item) => item.userId === session.userId)
        const product = stateRef.current.products.find((item) => item.id === productId)
        assert(product, 'Product not found.')
        assert(isPlatform || (seller && product.sellerId === seller.id), 'You can only edit your own product media.')
        const asset = stateRef.current.mediaAssets.find((item) => item.id === assetId)
        assert(asset && canUseAsset(asset, session.userId, session.role), 'That asset is not available for reuse.')
        mutate((draft) => {
          const target = draft.products.find((item) => item.id === productId)
          assert(target, 'Product not found.')
          const position = nextProductPosition(draft, productId)
          draft.productMedia.push({ id: uid('pm'), productId, assetId, role, position })
          const reference = mediaRef(assetId)
          if (primary && role === 'image') target.image = reference
          target.images = [...new Set([...(target.images ?? []), reference])]
          draft.mediaUsage.unshift({ id: uid('mu'), assetId, userId: session.userId, action: 'use', context: 'product', contextId: productId, at: new Date().toISOString() })
          audit(draft, session.userId, 'media.product_attached', 'product_media', `${target.name.en} · ${role}`)
        })
      },
      detachProductMedia(productMediaId) {
        const isPlatform = ['super_admin', 'admin', 'staff'].includes(session.role)
        const item = stateRef.current.productMedia.find((row) => row.id === productMediaId)
        assert(item, 'Product media not found.')
        const product = stateRef.current.products.find((row) => row.id === item.productId)
        assert(product && (isPlatform || stateRef.current.sellers.some((s) => s.id === product.sellerId && s.userId === session.userId)), 'You can only edit your own product media.')
        mutate((draft) => {
          const target = draft.products.find((row) => row.id === item.productId)
          draft.productMedia = draft.productMedia.filter((row) => row.id !== productMediaId)
          if (target) {
            const reference = mediaRef(item.assetId)
            target.images = (target.images ?? []).filter((image) => image !== reference)
            if (target.image === reference) target.image = target.images[0] ?? '/images/market/gadgets.jpg'
          }
        })
      },
      trackMediaUse(assetId, action, context, contextId) {
        const asset = stateRef.current.mediaAssets.find((item) => item.id === assetId)
        assert(asset, 'Media asset not found.')
        assert(canUseAsset(asset, session.userId, session.role), 'You do not have access to this asset.')
        if (action === 'download') assert(canDownloadAsset(asset, session.userId, session.role), 'Downloading is disabled for this asset.')
        if (action === 'share') assert(canShareAsset(asset, session.userId, session.role), 'Sharing is disabled for this asset.')
        mutate((draft) => {
          const target = draft.mediaAssets.find((item) => item.id === assetId)
          if (!target) return
          if (action === 'download') target.downloads += 1
          draft.mediaUsage.unshift({ id: uid('mu'), assetId, userId: session.userId, action, context, contextId, at: new Date().toISOString() })
          draft.mediaUsage = draft.mediaUsage.slice(0, 500)
        })
      },
      cleanupUnusedMedia() {
        const isPlatform = ['super_admin', 'admin', 'staff'].includes(session.role)
        const unused = stateRef.current.mediaAssets.filter((asset) => {
          if (asset.scope === 'central') return false
          if (!isPlatform && asset.ownerUserId !== session.userId) return false
          return mediaReferences(stateRef.current, asset.id).length === 0 && asset.status !== 'pending'
        })
        const keys = unused.map((asset) => asset.storageKey).filter((key): key is string => Boolean(key))
        const ids = new Set(unused.map((asset) => asset.id))
        mutate((draft) => {
          draft.mediaAssets = draft.mediaAssets.filter((asset) => !ids.has(asset.id))
          draft.mediaGalleries = draft.mediaGalleries.map((gallery) => ({ ...gallery, assetIds: gallery.assetIds.filter((id) => !ids.has(id)) }))
          draft.mediaUsage = draft.mediaUsage.filter((usage) => !ids.has(usage.assetId))
          draft.audit.push({ id: uid('audit'), actorId: session.userId, action: 'media.cleanup', entity: 'media_assets', at: new Date().toISOString(), meta: `${unused.length} unused assets` })
        })
        for (const key of keys) void deleteMediaBlob(key)
        return keys
      },
    }
  }, [mutate, session.role, session.userId, state.resellers, state.sellers])

  const plan = activePlan(state, session.userId)
  const wallet = walletFor(state, session.userId)
  const value: SaasContextValue = {
    state,
    session,
    user,
    isAdmin: ['super_admin', 'admin', 'staff'].includes(session.role),
    plan,
    wallet,
    actions,
  }
  return <SaasContext.Provider value={value}>{children}</SaasContext.Provider>
}

export function useSaas(): SaasContextValue {
  const ctx = useContext(SaasContext)
  if (!ctx) throw new Error('useSaas outside SaasProvider')
  return ctx
}

export function useMyStore(): Store | null {
  const { state, session } = useSaas()
  const reseller = state.resellers.find((r) => r.userId === session.userId)
  return reseller ? state.stores.find((s) => s.resellerId === reseller.id) ?? null : null
}

export function useMySeller(): Seller | null {
  const { state, session } = useSaas()
  return state.sellers.find((s) => s.userId === session.userId) ?? null
}

export function useMyReseller(): Reseller | null {
  const { state, session } = useSaas()
  return state.resellers.find((r) => r.userId === session.userId) ?? null
}


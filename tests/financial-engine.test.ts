import { describe, expect, test } from 'bun:test'

import { createSeed } from '../src/saas/data'
import {
  advanceOrder, bdt, placeOrder, quoteItem, refundOrder, remitCod, requestWithdrawal,
  settleOrder, walletFor, decideWithdrawal, youtubeId,
} from '../src/saas/engine'

describe('pricing', () => {
  test('applies markup once and deducts the referral reward from realised profit', () => {
    const quote = quoteItem({
      sellerCost: bdt(1000),
      markupPercent: 5,
      sellingPrice: bdt(1250),
      referralPercent: 1,
      referralEnabled: true,
    })
    expect(quote.platformMarkup).toBe(bdt(50))
    expect(quote.resellerBasePrice).toBe(bdt(1050))
    expect(quote.profit).toBe(bdt(200))
    expect(quote.referralCommission).toBe(bdt(2))
    expect(quote.resellerNet).toBe(bdt(198))
  })

  test('never charges a second markup', () => {
    const quote = quoteItem({ sellerCost: bdt(1000), markupPercent: 5, sellingPrice: bdt(1300), referralPercent: 1, referralEnabled: true })
    expect(quote.platformMarkup).toBe(bdt(50))
    expect(quote.resellerBasePrice).toBe(bdt(1050))
  })

  test('deducts the fixed platform fee from reseller profit', () => {
    const quote = quoteItem({ sellerCost: bdt(1000), markupPercent: 5, sellingPrice: bdt(1250), fixedFee: bdt(100), referralPercent: 1, referralEnabled: true })
    expect(quote.profit).toBe(bdt(100))
    expect(quote.referralCommission).toBe(bdt(1))
    expect(quote.resellerNet).toBe(bdt(99))
  })
})

describe('video embeds', () => {
  test('accepts watch, share, shorts and embed URLs and rejects malformed IDs', () => {
    expect(youtubeId('https://www.youtube.com/watch?v=M7lc1UVf-VE&t=20s')).toBe('M7lc1UVf-VE')
    expect(youtubeId('https://youtu.be/M7lc1UVf-VE?t=20')).toBe('M7lc1UVf-VE')
    expect(youtubeId('https://www.youtube.com/shorts/M7lc1UVf-VE')).toBe('M7lc1UVf-VE')
    expect(youtubeId('https://www.youtube-nocookie.com/embed/M7lc1UVf-VE')).toBe('M7lc1UVf-VE')
    expect(youtubeId('https://youtu.be/M7lc1UVf-VE&list=evil')).toBeNull()
    expect(youtubeId('https://example.com/watch?v=M7lc1UVf-VE')).toBeNull()
  })
})

describe('entitlement gates', () => {
  test('blocks checkout when the plan has expired', () => {
    const state = createSeed()
    const sub = state.subscriptions.find((s) => s.userId === 'u_res_1' && s.status === 'active')!
    sub.endsAt = new Date(Date.now() - 1000).toISOString()
    expect(() => placeOrder(state, {
      storeId: 'store_nusrat',
      customer: { name: 'Expired Plan Buyer', phone: '01999999999', email: '', address: 'Road 3, Dhaka', city: 'Dhaka', zone: 'dhaka' },
      items: [{ resellerProductId: 'rp_p_earbuds_nusrat', quantity: 1 }],
    })).toThrow('active subscription')
  })

  test('blocks products from a supplier that is not approved', () => {
    const state = createSeed()
    const glow = state.sellers.find((s) => s.id === 's_glow')!
    glow.status = 'pending'
    expect(() => placeOrder(state, {
      storeId: 'store_nusrat',
      customer: { name: 'Pending Seller Buyer', phone: '01999999999', email: '', address: 'Road 4, Dhaka', city: 'Dhaka', zone: 'dhaka' },
      items: [{ resellerProductId: 'rp_p_skincare_nusrat', quantity: 1 }],
    })).toThrow('not approved')
  })
})

describe('seeded workspace', () => {
  test('every journal entry balances and profit is split exactly', () => {
    const state = createSeed()
    for (const entry of state.ledger) {
      const debit = entry.lines.reduce((sum, line) => sum + (line.debit ?? 0), 0)
      const credit = entry.lines.reduce((sum, line) => sum + (line.credit ?? 0), 0)
      expect(debit).toBe(credit)
    }
    expect(state.orders.length).toBeGreaterThan(0)
    expect(state.referralEarnings.length).toBeGreaterThan(0)
    const nusrat = state.resellers.find((r) => r.id === 'r_nusrat')!
    expect(walletFor(state, nusrat.userId).available).toBeGreaterThan(0)
  })
})

describe('order lifecycle', () => {
  function deliveredOrder() {
    const state = createSeed()
    state.settings.returnWindowDays = 0
    const order = placeOrder(state, {
      storeId: 'store_nusrat',
      customer: { name: 'Test Buyer', phone: '01999999999', email: 'buyer@example.test', address: 'Road 1, Dhaka', city: 'Dhaka', zone: 'dhaka' },
      items: [{ resellerProductId: 'rp_p_earbuds_nusrat', quantity: 1 }],
    })
    advanceOrder(state, order.id, { id: 'u_admin', role: 'super_admin' }, 'confirmed')
    advanceOrder(state, order.id, { id: 'u_admin', role: 'super_admin' }, 'processing')
    advanceOrder(state, order.id, { id: 'u_admin', role: 'super_admin' }, 'ready_to_ship')
    advanceOrder(state, order.id, { id: 'u_admin', role: 'super_admin' }, 'shipped', { name: 'Pathao', tracking: 'TEST-1' })
    advanceOrder(state, order.id, { id: 'u_admin', role: 'super_admin' }, 'delivered')
    return { state, order }
  }

  test('COD is not available before remittance and cannot be recorded twice', () => {
    const { state, order } = deliveredOrder()
    const before = walletFor(state, 'u_res_1').available
    expect(order.paymentStatus).toBe('cod_pending')
    remitCod(state, order.id, 'COURIER-TEST-1')
    expect(order.paymentStatus).toBe('paid')
    expect(walletFor(state, 'u_res_1').pending).toBeGreaterThan(0)
    expect(walletFor(state, 'u_res_1').available).toBe(before)
    expect(() => remitCod(state, order.id, 'COURIER-TEST-1')).toThrow()
  })

  test('settlement releases seller, reseller and referral only after the return window', () => {
    const { state, order } = deliveredOrder()
    remitCod(state, order.id, 'COURIER-TEST-2')
    const resellerBefore = walletFor(state, 'u_res_1').available
    const referrerBefore = walletFor(state, 'u_res_2').available
    settleOrder(state, order.id, { id: 'u_admin', role: 'super_admin' }, new Date(Date.now() + 60_000).toISOString())
    expect(walletFor(state, 'u_res_1').available).toBeGreaterThan(resellerBefore)
    expect(walletFor(state, 'u_res_2').available).toBeGreaterThan(referrerBefore)
    expect(order.settledAt).toBeTruthy()
    for (const entry of state.ledger) {
      const debit = entry.lines.reduce((s, l) => s + (l.debit ?? 0), 0)
      const credit = entry.lines.reduce((s, l) => s + (l.credit ?? 0), 0)
      expect(debit).toBe(credit)
    }
  })

  test('withdrawal reserves funds and rejection restores the same source wallet', () => {
    const { state, order } = deliveredOrder()
    remitCod(state, order.id, 'COURIER-TEST-3')
    settleOrder(state, order.id, { id: 'u_admin', role: 'super_admin' }, new Date(Date.now() + 60_000).toISOString())
    const before = walletFor(state, 'u_res_1').available
    const reservedBefore = walletFor(state, 'u_res_1').reserved
    const withdrawal = requestWithdrawal(state, 'u_res_1', 'reseller', before, 'bKash', '01800000001')
    expect(walletFor(state, 'u_res_1').available).toBe(0)
    expect(walletFor(state, 'u_res_1').reserved).toBe(reservedBefore + before)
    decideWithdrawal(state, withdrawal.id, { id: 'u_admin', role: 'super_admin' }, false, 'Test rejection')
    expect(walletFor(state, 'u_res_1').available).toBe(before)
    expect(walletFor(state, 'u_res_1').reserved).toBe(reservedBefore)
  })

  test('refund creates reversing entries instead of deleting history', () => {
    const { state, order } = deliveredOrder()
    remitCod(state, order.id, 'COURIER-TEST-4')
    settleOrder(state, order.id, { id: 'u_admin', role: 'super_admin' }, new Date(Date.now() + 60_000).toISOString())
    const entriesBefore = state.ledger.length
    refundOrder(state, order.id, { id: 'u_admin', role: 'super_admin' }, 'Customer return accepted')
    expect(state.ledger.length).toBe(entriesBefore + 1)
    expect(order.paymentStatus).toBe('refunded')
    expect(state.referralEarnings.filter((r) => r.orderId === order.id).every((r) => r.status === 'reversed')).toBe(true)
    for (const entry of state.ledger) {
      const debit = entry.lines.reduce((s, l) => s + (l.debit ?? 0), 0)
      const credit = entry.lines.reduce((s, l) => s + (l.credit ?? 0), 0)
      expect(debit).toBe(credit)
    }
  })

  test('a cancelled unpaid order never creates referral earnings', () => {
    const state = createSeed()
    const count = state.referralEarnings.length
    const order = placeOrder(state, {
      storeId: 'store_nusrat',
      customer: { name: 'Cancel Buyer', phone: '01999999999', email: '', address: 'Road 2, Dhaka', city: 'Dhaka', zone: 'dhaka' },
      items: [{ resellerProductId: 'rp_p_earbuds_nusrat', quantity: 1 }],
    })
    advanceOrder(state, order.id, { id: 'u_admin', role: 'super_admin' }, 'cancelled')
    expect(state.referralEarnings.length).toBe(count)
    expect(order.status).toBe('cancelled')
  })
})

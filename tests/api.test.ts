import { expect, test } from 'bun:test'
import app from '../src/worker/index'

const routes = ['/api/orders', '/api/newsletter']

test('malformed public form input is rejected with JSON rather than a server error', async () => {
  for (const route of routes) {
    for (const body of ['null', '[]', '{}', '{', '{"email": {}}']) {
      const response = await app.request(`https://example.test${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      })
      expect(response.status).toBeGreaterThanOrEqual(400)
      expect(response.status).toBeLessThan(500)
      expect((await response.json()).error).toBeString()
    }
  }
})

test('payment webhook refuses to run without configuration and rejects unsigned payloads', async () => {
  const unconfigured = await app.request('https://example.test/api/payments/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-bazario-signature': '0'.repeat(64) },
    body: '{}',
  })
  expect(unconfigured.status).toBe(503)

  const unsigned = await app.request('https://example.test/api/payments/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-bazario-signature': '0'.repeat(64) },
    body: JSON.stringify({ provider: 'test', event_id: 'evt_1', order_id: '00000000-0000-0000-0000-000000000000', amount: 1, status: 'paid' }),
  }, {
    ASSETS: { fetch: async () => new Response('') } as unknown as Fetcher,
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'test-service-role',
    PAYMENT_WEBHOOK_SECRET: 'test-secret',
  } as never)
  expect(unsigned.status).toBe(401)
})

test('oversized requests and unknown API routes never fall through to HTML', async () => {
  const oversized = await app.request(`https://example.test${routes[0]}`, {
    method: 'POST',
    body: 'x'.repeat(20_000),
  })
  expect(oversized.status).toBe(413)
  const missing = await app.request('https://example.test/api/missing')
  expect(missing.status).toBe(404)
  expect((await missing.json()).error).toBeString()
})

import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'

// The Worker in front of the storefront. The catalogue is static data shipped
// with the app; this handles the parts a storefront needs a server for.
type Env = {
  ASSETS: Fetcher
  SUPABASE_URL?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  PAYMENT_WEBHOOK_SECRET?: string
}

const app = new Hono<{ Bindings: Env }>()

async function verifyHmac(secret: string, body: string, signature: string): Promise<boolean> {
  const received = signature.trim().toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(received)) return false
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body)))
  const expected = Array.from(mac, (byte) => byte.toString(16).padStart(2, '0')).join('')
  let mismatch = 0
  for (let i = 0; i < expected.length; i += 1) mismatch |= expected.charCodeAt(i) ^ received.charCodeAt(i)
  return mismatch === 0
}

// Payment webhook. The raw request body is verified against an HMAC signature
// before any parsing or database call. The database RPC is idempotent on
// (provider, provider_event_id), so a provider retry can never double-credit.
// COD must go through the admin remittance flow instead of this endpoint.
app.post('/api/payments/webhook', async (c) => {
  const env = c.env ?? ({} as Env)
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.PAYMENT_WEBHOOK_SECRET) {
    return c.json({ error: 'Payment webhook is not configured.' }, 503)
  }
  const raw = await c.req.text()
  if (raw.length > 128 * 1024) return c.json({ error: 'Payload is too large.' }, 413)
  const signature = c.req.header('x-bazario-signature') ?? ''
  if (!(await verifyHmac(env.PAYMENT_WEBHOOK_SECRET, raw, signature))) {
    return c.json({ error: 'Invalid signature.' }, 401)
  }
  let event: Record<string, unknown>
  try { event = JSON.parse(raw) as Record<string, unknown> } catch { return c.json({ error: 'Invalid JSON.' }, 400) }
  const provider = typeof event.provider === 'string' ? event.provider.slice(0, 40) : ''
  const eventId = typeof event.event_id === 'string' ? event.event_id.slice(0, 120) : ''
  const orderId = typeof event.order_id === 'string' ? event.order_id : ''
  const status = typeof event.status === 'string' ? event.status.slice(0, 30) : ''
  const amount = Number(event.amount)
  if (!provider || !eventId || !orderId || !status || !Number.isFinite(amount) || amount < 0) {
    return c.json({ error: 'Missing provider, event_id, order_id, status or amount.' }, 400)
  }
  const response = await fetch(`${env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/fn_process_payment_event`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify({
      p_provider: provider,
      p_event_id: eventId,
      p_order: orderId,
      p_amount: amount,
      p_status: status,
      p_signature_verified: true,
      p_payload: event,
    }),
  })
  if (!response.ok) {
    const detail = await response.text()
    console.error('payment webhook processing failed', response.status, detail.slice(0, 500))
    return c.json({ error: 'Webhook could not be processed.' }, 502)
  }
  const processed = await response.json().catch(() => false)
  return c.json({ ok: true, processed: Boolean(processed) })
})

app.use('/api/*', bodyLimit({ maxSize: 16 * 1024, onError: (c) => c.json({ error: 'Request is too large.' }, 413) }))

app.get('/api/health', (c) => c.json({ ok: true }))

// Demo checkout: validates the order and returns a reference. Replace the body
// with a Stripe Checkout session (server-side secret via Sites → Secrets) or
// persist orders to D1 when you connect a database.
app.post('/api/orders', async (c) => {
  const order = await c.req.json<{ email?: unknown; items?: unknown }>().catch(() => null)
  if (typeof order?.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.email)) return c.json({ error: 'Enter a valid email address.' }, 400)
  if (!Array.isArray(order.items) || !order.items.length || order.items.length > 100) return c.json({ error: 'Add between 1 and 100 items to your bag.' }, 400)
  if (order.items.some((item) => !item || typeof item.id !== 'string' || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99)) return c.json({ error: 'Check the items in your bag.' }, 400)
  const reference = `YS-${Date.now().toString(36).toUpperCase().slice(-6)}`
  return c.json({ demo: true, reference })
})

app.post('/api/newsletter', async (c) => {
  const body = await c.req.json<{ email?: unknown }>().catch(() => null)
  if (typeof body?.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) return c.json({ error: 'Enter a valid email address.' }, 400)
  return c.json({ ok: true, demo: true })
})

app.all('/api/*', (c) => c.json({ error: 'Not found.' }, 404))

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default app

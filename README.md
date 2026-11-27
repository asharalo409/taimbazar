# Bazario — multi-vendor reseller marketplace

A Bengali-first marketplace and reseller SaaS for Bangladesh. The original
premium storefront is preserved and now sits alongside four role workspaces:
Super Admin, Seller, Reseller and Customer.

The interface defaults to Bengali, switches to English, and prices everything in
BDT. The catalogue and checkout are unchanged in look; the new SaaS layer adds
tenant stores, supplier distribution, orders, referrals, markup, subscriptions,
ads, training, support and a double-entry financial engine.

## Run the frontend

```sh
bun install
bun run dev        # http://localhost:3000
bun run typecheck
bun test tests
bun run build      # dist/client + dist/store Worker
```

Open:

| URL | Purpose |
| --- | --- |
| `/` | Existing marketplace storefront |
| `/reseller` | Public reseller programme page (preserved) |
| `/join` | Reseller / seller / customer registration |
| `/login` | Role sign-in / preview sessions |
| `/admin` | Super Admin workspace |
| `/seller` | Supplier workspace |
| `/reseller/dashboard` | Reseller workspace |
| `/account` | Customer account |
| `/s/nusrats-edit` | Seeded tenant storefront |
| `/s/nusrats-edit/p/our-story` | Seeded landing page |

## Local preview vs live Supabase

This build is a **local preview only**. All accounts, orders, ledgers, approvals,
withdrawals, tenant stores and media run through `src/saas/engine.ts` and persist
in this browser's `localStorage`. There is no Supabase browser client in this
build: no screen reads or writes cloud data, even if server environment variables
are present. Use the reset control in the sidebar to restore seed data.

The SQL migrations are a production blueprint. They have been executed against
**local PostgreSQL 16 with Supabase auth stubs**, including the seed and a full
COD/webhook order flow, but they are **not deployed to a hosted Supabase project**.
No live browser auth, storage, Realtime or RPC wiring is included. Connecting the
preview to Supabase is a separate integration, not a configuration switch.

## What is implemented

### Roles and registration
- Separate Super Admin, Admin/Staff, Seller, Reseller and Customer roles.
- Reseller registration requires a plan; paid plans start as `pending_payment`.
- Seller registration starts as `pending` until admin approval.
- Customers shop without any subscription.
- Role checks are enforced in the dashboard and in database RLS/RPCs.
- A user may hold both seller and reseller records; each has its own profile,
  permissions, payout data and dashboard.

### Admin control centre
Revenue and GMV, collections, platform markup, subscriptions, referral expense,
seller payables, reseller earnings, gateway fees, refunds, net revenue, active
sellers/resellers, products, stores, orders, withdrawals, applications, themes,
domains, campaigns, training and support.

Admin can configure:
- global markup, product/seller/reseller markup exceptions, fixed platform fees;
- referral percentage, referral on/off, eligibility through the settlement rules;
- distribution on/off, reseller confirmation/cancellation permissions;
- delivery fees, return window, minimum withdrawal, gateway fee;
- payment mode (`centralized` / seller `direct`);
- configurable plans and limit fields;
- theme publishing, domain verification (manual after DNS), ad review;
- training courses/lessons and support replies.

Plan limits currently enforced end-to-end in the preview: active product count,
monthly order count, landing-page count, theme tier, custom domain, advertising,
training access and active subscription period. `storeLimit`, `storageMb`,
`analyticsEnabled`, `prioritySupport` and `storeCustomization` are stored for a
future media/analytics release, but they are not enforced by a live service yet
and are not advertised as active plan limits.

### Financial rules
Money is integer **poisha** in the frontend engine and `numeric(14,2)` BDT in
Postgres. Markup is applied exactly once:

```
seller base ৳1,000
platform markup 5% = ৳50
reseller base ৳1,050
reseller selling price ৳1,250
gross profit ৳200
referral reward 1% of realised profit = ৳2 (deducted from profit)
reseller net ৳198
customer pays selling price + delivery
```

- Referral rewards are never calculated from gross order value.
- A reward exists only after payment is verified and the order settles; cancelled,
  returned and refunded orders never create a payable reward.
- Self-referrals and duplicate referrals are rejected by constraints and logic.
- Wallets are derived from immutable journal lines: pending, available, reserved,
  withdrawn, reversed. Balances are never overwritten in place.
- COD is not available before the courier remittance is recorded.
- Settlement requires delivery, verified payment and a closed return window.
- Refunds post a reversing journal entry; history is never deleted.
- Withdrawals reserve the exact source wallets, then pay or restore them on
  approval/rejection.
- Every journal entry is validated as balanced, in both TypeScript and Postgres.

### Tenant stores and themes
- Store name, slug, logo text, cover, description, contact, socials, colours,
  typography, navigation, footer, SEO, theme and publish state.
- Product listings reference the supplier product; inventory is owned by the
  supplier and decremented atomically at order placement.
- Reseller selling prices are validated against markup, minimum and maximum.
- Free themes are available while preparing a draft; Pro/Premium themes need an
  active plan, and publishing requires both approval and an active plan.
- Landing pages use typed, safe content blocks (`hero`, `heading`, `text`,
  `image`, `product`, `cta`, `testimonial`, `spacer`); no arbitrary scripts.
- Advertising has draft → pending → approved/active/rejected/paused states,
  tracked impressions/clicks/conversions and no guaranteed revenue.

### Training, support, notifications
- YouTube watch, share, Shorts and embed URLs are parsed, the ID must match
  exactly 11 URL-safe characters, and only that ID is embedded via
  `youtube-nocookie.com`; arbitrary HTML is never injected.
- Course/lesson access levels follow the subscription entitlement.
- Lesson completion is stored per user.
- Private support tickets with internal staff notes, status, replies and
  in-app notifications for order/payout/approval events.

### Payments and webhooks
`src/worker/index.ts` exposes `POST /api/payments/webhook`:
- raw-body HMAC-SHA256 verification with `PAYMENT_WEBHOOK_SECRET`;
- header `x-bazario-signature` (hex digest);
- rejects unconfigured (503), bad signature (401), invalid payload (400);
- calls the idempotent `fn_process_payment_event` RPC with the service role;
- duplicates return `{ ok: true, processed: false }` rather than crediting twice;
- COD must use the admin remittance RPC, not this endpoint.

## Supabase setup (production blueprint, not connected)

The migrations target a **new** marketplace project. Do not reuse the unrelated
project that was linked during an earlier session. Applying them does not change
this preview: the browser will keep using its local `localStorage` engine until a
live data adapter is implemented and tested.

```sh
# 1. Create/link a new Supabase project
supabase login
supabase link --project-ref <new-project-ref>

# 2. Apply schema, financial engine and RLS
supabase db push

# 3. Seed plans, themes and training samples
psql "$DATABASE_URL" -f supabase/seed.sql
# or: supabase db execute --file supabase/seed.sql
```

Migrations, in order:
1. `20261126090000_marketplace_core.sql` — enums, profiles, sellers/resellers,
   plans, referrals, markup, catalogue, stores, themes, landing pages, ads,
   training, support, orders, wallets/ledger, withdrawals, reconciliation, audit.
2. `20261126090100_financial_engine.sql` — pricing resolution, order placement,
   confirmation, shipping, COD recognition, settlement, refunds, withdrawals,
   subscription activation, webhook processing, courier reconciliation,
   registration/review RPCs.
3. `20261126090200_rls_security.sql` — RLS on every table, tenant isolation,
   public projections, function grants/revocations.
4. `20261126090300_entitlement_guards.sql` — database-enforced plan limits,
   seller approval, store/landing publication guards, custom-domain entitlement
   and failed-payment handling.

Create your first admin through **Authentication → Add user**, then:

```sql
insert into public.user_roles (user_id, role)
select id, 'super_admin' from auth.users where email = 'you@example.com'
on conflict do nothing;
```

### Environment
Copy `.env.example` to `.env.local`:

- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — Worker only, for webhooks and
  privileged RPCs. Never expose these to the browser.
- `PAYMENT_WEBHOOK_SECRET` — HMAC secret shared with the gateway.
- Optional Telegram notification values.

For Cloudflare, set secret values with `wrangler secret put` rather than
committing them.

### Security model
- RLS is enabled and forced on all tenant tables.
- `can_view_order()` limits an order to its customer, reseller, relevant sellers
  and admins.
- A reseller can never read another reseller's store, listings, orders, ledger,
  landing pages, customers or payout records.
- Only admins can write platform settings, plans, themes, markup and paid
  entitlements.
- Financial writes are `SECURITY DEFINER` functions. `fn_post_journal`,
  remittance, settlement, refunds, withdrawal decisions and subscription
  activation are revoked from `anon`/`authenticated`; only server/service-role
  callers and the functions themselves can use them.
- Ledger tables have update/delete triggers that raise; corrections are reversing
  entries.
- Public storefront reads go through narrow views, not tenant tables.

## Honest status

The storefront and the preview dashboards are fully usable now. The Supabase
schema, RPCs, RLS, seed and signed webhook endpoint are complete migrations and
server code, but **this build has no Supabase credentials**, so:

- The browser dashboards are **local-only**. There is no Supabase client in the
  app and no live query layer. The removed placeholder adapter was never wired in;
  treating these dashboards as production would be incorrect.
- No payment gateway is connected. Paid plans and prepaid orders require an
  admin-verified reference; the webhook must be configured before any online
  payment can be credited. COD records a real order and only becomes paid after
  the remittance step.
- No email/SMS/Telegram delivery is active; notifications are in-app.
- Custom domain UI records DNS verification intent; TLS/custom-host routing must
  be configured at the hosting layer (Vercel/Cloudflare) and is not provisioned
  by this repository.
- Seeded training videos are placeholders and should be replaced in Admin →
  Training before launch.
- Seller-audience plans can be configured in Admin → Plans, but the seller
  workspace has no self-serve billing screen yet; seller approval does not
  currently require a paid plan.

Do not treat a preview session as production authentication. Never type a real
password into the preview login page.

## Checks

Last run in this workspace:

```text
bun run typecheck   pass
bun test tests      15 pass, 0 fail (3 API/webhook + 12 financial/entitlement)
bun run build       pass (Vite + Worker)
SQL migrations      applied cleanly to local PostgreSQL 16 + seed
SQL smoke flow      order -> confirmation -> shipping -> COD -> settlement
SQL guards          low listing price, expired plan, reseller confirm and domain self-verify rejected
```

The visual preview is served by Vite; see the Browser panel. No hosted Supabase
project was touched or deployed. The local PostgreSQL harness used auth/role
stubs because this workspace has no Supabase credentials.

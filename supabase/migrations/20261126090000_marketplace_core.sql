-- Bazario Marketplace SaaS — core schema
-- Apply to a NEW Supabase project. The existing linked project in this workspace
-- contains an unrelated trading application and must not be reused.
--
-- Conventions:
--   * money is numeric(14,2) in BDT
--   * auth.users owns identity; public.profiles carries app identity
--   * every tenant-owned row carries reseller_id / seller_id and is RLS isolated
--   * financial writes happen only through SECURITY DEFINER functions

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type app_role as enum ('super_admin', 'admin', 'staff', 'seller', 'reseller', 'customer');
create type verification_status as enum ('pending', 'approved', 'rejected', 'suspended');
create type plan_audience as enum ('seller', 'reseller', 'both');
create type billing_cycle as enum ('monthly', 'yearly');
create type subscription_status as enum ('trialing', 'active', 'pending_payment', 'past_due', 'expired', 'cancelled');
create type settlement_mode as enum ('centralized', 'direct');
create type order_status as enum ('pending', 'confirmed', 'processing', 'ready_to_ship', 'shipped', 'delivered', 'cancelled', 'returned', 'refunded');
create type payment_status as enum ('unpaid', 'cod_pending', 'paid', 'partially_refunded', 'refunded', 'failed');
create type withdrawal_status as enum ('pending', 'approved', 'rejected', 'paid');
create type ticket_status as enum ('open', 'in_progress', 'waiting', 'resolved', 'closed');
create type ticket_priority as enum ('low', 'normal', 'high', 'urgent');
create type ad_status as enum ('draft', 'pending', 'approved', 'rejected', 'paused', 'active');
create type markup_scope as enum ('global', 'product', 'seller', 'reseller');
create type theme_tier as enum ('free', 'pro', 'premium');
create type access_level as enum ('free', 'pro', 'premium');
create type ledger_account_type as enum ('asset', 'liability', 'revenue', 'expense', 'equity');
create type referral_status as enum ('pending', 'active', 'reversed');
create type earning_status as enum ('pending', 'available', 'withdrawn', 'reversed');
create type courier_status as enum ('pending', 'ready', 'picked_up', 'in_transit', 'delivered', 'returned', 'cancelled');
create type ad_event_type as enum ('impression', 'click', 'conversion');
create type domain_status as enum ('pending', 'verifying', 'verified', 'failed');
create type landing_block_type as enum ('hero', 'heading', 'text', 'image', 'product', 'cta', 'testimonial', 'spacer');

-- ---------------------------------------------------------------------------
-- Identity & roles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  avatar_url text,
  locale text not null default 'bn',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_phone_shape check (phone is null or phone ~ '^\+?[0-9 ]{8,18}$')
);

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  granted_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.seller_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  business_name text not null,
  business_address text default '',
  city text default '',
  profile_image text,
  verification_status verification_status not null default 'pending',
  payout_method jsonb not null default '{}'::jsonb,
  rating numeric(3,2) not null default 0,
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reseller_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  business_address text default '',
  profile_image text,
  store_name text not null,
  verification_status verification_status not null default 'pending',
  payout_method jsonb not null default '{}'::jsonb,
  plan_id uuid,
  referred_by uuid references public.reseller_profiles(id),
  referral_code text not null unique,
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reseller_no_self_referral check (referred_by is null or referred_by <> id)
);

-- ---------------------------------------------------------------------------
-- Platform settings, plans & entitlements
-- ---------------------------------------------------------------------------
create table public.platform_settings (
  id boolean primary key default true check (id),
  platform_name text not null default 'Bazario',
  markup_percent numeric(6,3) not null default 5 check (markup_percent >= 0 and markup_percent <= 100),
  referral_percent numeric(6,3) not null default 1 check (referral_percent >= 0 and referral_percent <= 100),
  referral_enabled boolean not null default true,
  referral_hold_days integer not null default 7 check (referral_hold_days >= 0),
  default_payment_mode settlement_mode not null default 'centralized',
  gateway_fee_percent numeric(6,3) not null default 2.5 check (gateway_fee_percent >= 0),
  return_window_days integer not null default 7 check (return_window_days >= 0),
  min_withdrawal numeric(14,2) not null default 500 check (min_withdrawal >= 0),
  allow_reseller_confirm boolean not null default true,
  allow_reseller_cancel boolean not null default true,
  reseller_distribution_enabled boolean not null default true,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id) values (true) on conflict do nothing;

create table public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text not null default '',
  audience plan_audience not null default 'both',
  monthly_price numeric(14,2) not null default 0 check (monthly_price >= 0),
  yearly_price numeric(14,2) not null default 0 check (yearly_price >= 0),
  promo_monthly_price numeric(14,2),
  promo_ends_at timestamptz,
  trial_days integer not null default 0 check (trial_days >= 0),
  product_limit integer not null default 10 check (product_limit >= 0),
  order_limit integer not null default 100 check (order_limit >= 0),
  store_limit integer not null default 1 check (store_limit >= 0),
  landing_page_limit integer not null default 0 check (landing_page_limit >= 0),
  theme_limit integer not null default 1 check (theme_limit >= 0),
  storage_mb integer not null default 100 check (storage_mb >= 0),
  custom_domain boolean not null default false,
  ads_enabled boolean not null default false,
  analytics_enabled boolean not null default false,
  training_level access_level not null default 'free',
  priority_support boolean not null default false,
  store_customization boolean not null default false,
  active boolean not null default true,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Flexible key/value feature manager used by the admin plan builder. The typed
-- limit columns above are kept for fast entitlement checks; every limit is also
-- mirrored here so no code change is needed to add a new entitlement.
create table public.plan_features (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.subscription_plans(id) on delete cascade,
  feature_key text not null,
  feature_label text not null,
  value_type text not null check (value_type in ('boolean', 'number', 'text')),
  enabled boolean not null default true,
  limit_value numeric(14,2),
  text_value text,
  unique (plan_id, feature_key)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role plan_audience not null,
  plan_id uuid not null references public.subscription_plans(id),
  status subscription_status not null default 'pending_payment',
  billing_cycle billing_cycle not null default 'monthly',
  price_snapshot numeric(14,2) not null default 0,
  started_at timestamptz,
  current_period_end timestamptz,
  trial_ends_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subscriptions_user_idx on public.subscriptions (user_id, status);
create unique index subscriptions_one_active_idx on public.subscriptions (user_id, role) where status in ('active', 'trialing');

create table public.subscription_invoices (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null default 'BDT',
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'void')),
  gateway text,
  gateway_reference text,
  period_start timestamptz,
  period_end timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (subscription_id, period_start)
);

-- ---------------------------------------------------------------------------
-- Referrals & markup
-- ---------------------------------------------------------------------------
create table public.referral_codes (
  id uuid primary key default gen_random_uuid(),
  reseller_id uuid not null unique references public.reseller_profiles(id) on delete cascade,
  code text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_reseller_id uuid not null references public.reseller_profiles(id),
  referred_reseller_id uuid not null unique references public.reseller_profiles(id),
  referral_code_id uuid not null references public.referral_codes(id),
  status referral_status not null default 'active',
  created_at timestamptz not null default now(),
  constraint referral_no_self check (referrer_reseller_id <> referred_reseller_id)
);

create table public.referral_commissions (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references public.referrals(id),
  referrer_reseller_id uuid not null references public.reseller_profiles(id),
  order_id uuid not null,
  eligible_profit numeric(14,2) not null check (eligible_profit >= 0),
  rate numeric(6,3) not null check (rate >= 0 and rate <= 100),
  amount numeric(14,2) not null check (amount >= 0),
  status earning_status not null default 'pending',
  journal_entry_id uuid,
  created_at timestamptz not null default now(),
  unique (referral_id, order_id)
);

create table public.platform_markup_rules (
  id uuid primary key default gen_random_uuid(),
  scope markup_scope not null,
  product_id uuid,
  seller_id uuid references public.seller_profiles(id) on delete cascade,
  reseller_id uuid references public.reseller_profiles(id) on delete cascade,
  percent numeric(6,3) not null check (percent >= 0 and percent <= 100),
  active boolean not null default true,
  priority integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  constraint markup_scope_target check (
    (scope = 'global' and product_id is null and seller_id is null and reseller_id is null)
    or (scope = 'product' and product_id is not null)
    or (scope = 'seller' and seller_id is not null)
    or (scope = 'reseller' and reseller_id is not null)
  )
);

create unique index markup_product_idx on public.platform_markup_rules (product_id) where scope = 'product' and active;
create unique index markup_seller_idx on public.platform_markup_rules (seller_id) where scope = 'seller' and active;
create unique index markup_reseller_idx on public.platform_markup_rules (reseller_id) where scope = 'reseller' and active;

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.seller_profiles(id) on delete cascade,
  source_slug text unique,
  name jsonb not null,
  description jsonb not null default '{}'::jsonb,
  category text not null,
  image text,
  base_price numeric(14,2) not null check (base_price >= 0),
  compare_at_price numeric(14,2) check (compare_at_price is null or compare_at_price >= base_price),
  stock integer not null default 0 check (stock >= 0),
  rating numeric(3,2) not null default 0,
  review_count integer not null default 0,
  sold_count integer not null default 0,
  active boolean not null default true,
  resale_enabled boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index products_seller_idx on public.products (seller_id, active);
create index products_category_idx on public.products (category, active);

create table public.product_distribution_rules (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null unique references public.products(id) on delete cascade,
  resale_enabled boolean not null default true,
  min_selling_price numeric(14,2),
  max_selling_price numeric(14,2),
  fixed_commission numeric(14,2) not null default 0 check (fixed_commission >= 0),
  sync_policy text not null default 'supplier_price' check (sync_policy in ('supplier_price', 'manual_review')),
  updated_at timestamptz not null default now(),
  constraint distribution_price_order check (min_selling_price is null or max_selling_price is null or min_selling_price <= max_selling_price)
);

create table public.reseller_stores (
  id uuid primary key default gen_random_uuid(),
  reseller_id uuid not null unique references public.reseller_profiles(id) on delete cascade,
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,62}$'),
  logo_text text,
  logo_url text,
  cover_url text,
  tagline text default '',
  description text default '',
  contact jsonb not null default '{}'::jsonb,
  socials jsonb not null default '{}'::jsonb,
  colors jsonb not null default '{"primary":"#b4573b","accent":"#1b1915","surface":"#fffdfa"}'::jsonb,
  typography jsonb not null default '{"display":"serif","body":"sans"}'::jsonb,
  navigation jsonb not null default '[]'::jsonb,
  footer jsonb not null default '{}'::jsonb,
  seo jsonb not null default '{}'::jsonb,
  theme_id uuid,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reseller_products (
  id uuid primary key default gen_random_uuid(),
  reseller_id uuid not null references public.reseller_profiles(id) on delete cascade,
  store_id uuid not null references public.reseller_stores(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  selling_price numeric(14,2) not null check (selling_price >= 0),
  active boolean not null default true,
  clicks integer not null default 0 check (clicks >= 0),
  orders_count integer not null default 0 check (orders_count >= 0),
  added_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (reseller_id, product_id)
);

create index reseller_products_store_idx on public.reseller_products (store_id, active);

create table public.reseller_product_links (
  id uuid primary key default gen_random_uuid(),
  reseller_id uuid not null references public.reseller_profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  token text not null unique default encode(gen_random_bytes(9), 'hex'),
  clicks integer not null default 0 check (clicks >= 0),
  created_at timestamptz not null default now(),
  unique (reseller_id, product_id)
);

create table public.custom_domains (
  id uuid primary key default gen_random_uuid(),
  reseller_id uuid not null references public.reseller_profiles(id) on delete cascade,
  store_id uuid not null references public.reseller_stores(id) on delete cascade,
  domain text not null unique check (domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$'),
  verification_token text not null default encode(gen_random_bytes(16), 'hex'),
  status domain_status not null default 'pending',
  verified_at timestamptz,
  ssl_status text not null default 'pending',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Themes, landing pages, advertising
-- ---------------------------------------------------------------------------
create table public.themes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  category text not null default 'general',
  tier theme_tier not null default 'free',
  config jsonb not null default '{}'::jsonb,
  preview_image text,
  published boolean not null default false,
  active boolean not null default true,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.landing_pages (
  id uuid primary key default gen_random_uuid(),
  reseller_id uuid not null references public.reseller_profiles(id) on delete cascade,
  store_id uuid not null references public.reseller_stores(id) on delete cascade,
  title text not null,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  template text not null default 'blank',
  seo jsonb not null default '{}'::jsonb,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (reseller_id, slug)
);

create table public.landing_page_blocks (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.landing_pages(id) on delete cascade,
  block_type landing_block_type not null,
  position integer not null default 0,
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index landing_blocks_page_idx on public.landing_page_blocks (page_id, position);

create table public.advertisements (
  id uuid primary key default gen_random_uuid(),
  reseller_id uuid references public.reseller_profiles(id) on delete cascade,
  title text not null,
  image_url text,
  target_url text not null,
  placement text not null default 'marketplace_strip' check (placement in ('home_hero', 'marketplace_strip', 'store_banner', 'landing_inline')),
  status ad_status not null default 'pending',
  starts_at timestamptz,
  ends_at timestamptz,
  reviewed_by uuid references auth.users(id),
  rejection_reason text,
  created_at timestamptz not null default now(),
  constraint ad_window check (starts_at is null or ends_at is null or starts_at < ends_at)
);

create table public.ad_campaigns (
  id uuid primary key default gen_random_uuid(),
  advertisement_id uuid not null references public.advertisements(id) on delete cascade,
  reseller_id uuid references public.reseller_profiles(id) on delete cascade,
  budget numeric(14,2) not null default 0 check (budget >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.ad_events (
  id uuid primary key default gen_random_uuid(),
  advertisement_id uuid not null references public.advertisements(id) on delete cascade,
  campaign_id uuid references public.ad_campaigns(id) on delete set null,
  event_type ad_event_type not null,
  session_id text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Training, support, notifications
-- ---------------------------------------------------------------------------
create table public.training_courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  category text not null default 'getting-started',
  access_level access_level not null default 'free',
  published boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.training_lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.training_courses(id) on delete cascade,
  title text not null,
  description text default '',
  youtube_url text not null,
  youtube_id text not null,
  duration_seconds integer not null default 0,
  access_level access_level not null default 'free',
  position integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  constraint youtube_id_shape check (youtube_id ~ '^[A-Za-z0-9_-]{11}$')
);

create table public.lesson_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.training_lessons(id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_role app_role not null default 'customer',
  subject text not null,
  category text not null default 'general',
  priority ticket_priority not null default 'normal',
  status ticket_status not null default 'open',
  assigned_to uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id uuid not null references auth.users(id),
  sender_role app_role not null,
  body text not null check (char_length(body) between 1 and 5000),
  internal_note boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_idx on public.notifications (user_id, read_at, created_at desc);

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------
create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text default '',
  full_name text not null,
  phone text not null,
  address text not null,
  city text not null,
  zone text not null default 'outside' check (zone in ('dhaka', 'outside')),
  postcode text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.master_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default 'BZ-' || upper(encode(gen_random_bytes(4), 'hex')),
  customer_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  delivery_address jsonb not null,
  reseller_id uuid references public.reseller_profiles(id),
  storefront_id uuid references public.reseller_stores(id),
  seller_ids uuid[] not null default '{}',
  payment_mode settlement_mode not null default 'centralized',
  payment_status payment_status not null default 'unpaid',
  status order_status not null default 'pending',
  subtotal numeric(14,2) not null default 0 check (subtotal >= 0),
  delivery_charge numeric(14,2) not null default 0 check (delivery_charge >= 0),
  total numeric(14,2) not null default 0 check (total >= 0),
  currency text not null default 'BDT',
  idempotency_key text not null unique,
  pricing_snapshot jsonb not null default '{}'::jsonb,
  placed_at timestamptz not null default now(),
  confirmed_at timestamptz,
  delivered_at timestamptz,
  settled_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index master_orders_reseller_idx on public.master_orders (reseller_id, created_at desc);
create index master_orders_seller_idx on public.master_orders using gin (seller_ids);
create index master_orders_status_idx on public.master_orders (status, created_at desc);

create table public.reseller_orders (
  id uuid primary key default gen_random_uuid(),
  master_order_id uuid not null unique references public.master_orders(id) on delete cascade,
  reseller_id uuid not null references public.reseller_profiles(id),
  storefront_id uuid references public.reseller_stores(id),
  customer_id uuid references auth.users(id) on delete set null,
  reseller_profit numeric(14,2) not null default 0,
  referral_commission numeric(14,2) not null default 0,
  status order_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  master_order_id uuid not null references public.master_orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  seller_id uuid not null references public.seller_profiles(id),
  reseller_id uuid references public.reseller_profiles(id),
  product_name jsonb not null,
  quantity integer not null check (quantity > 0),
  seller_cost numeric(14,2) not null check (seller_cost >= 0),
  platform_markup numeric(14,2) not null default 0 check (platform_markup >= 0),
  reseller_base_price numeric(14,2) not null default 0 check (reseller_base_price >= 0),
  selling_price numeric(14,2) not null check (selling_price >= 0),
  reseller_profit numeric(14,2) not null default 0,
  referral_rate numeric(6,3) not null default 0,
  referral_commission numeric(14,2) not null default 0,
  markup_rule_id uuid references public.platform_markup_rules(id),
  created_at timestamptz not null default now()
);

create index order_items_order_idx on public.order_items (master_order_id);
create index order_items_seller_idx on public.order_items (seller_id);

create table public.product_price_snapshots (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null unique references public.order_items(id) on delete cascade,
  product_id uuid not null,
  seller_cost numeric(14,2) not null,
  platform_markup numeric(14,2) not null,
  reseller_base_price numeric(14,2) not null,
  selling_price numeric(14,2) not null,
  reseller_profit numeric(14,2) not null,
  referral_rate numeric(6,3) not null,
  referral_commission numeric(14,2) not null,
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create table public.order_activity_logs (
  id uuid primary key default gen_random_uuid(),
  master_order_id uuid not null references public.master_orders(id) on delete cascade,
  actor_id uuid references auth.users(id),
  actor_role app_role,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.order_confirmations (
  id uuid primary key default gen_random_uuid(),
  master_order_id uuid not null references public.master_orders(id) on delete cascade,
  actor_id uuid not null references auth.users(id),
  actor_role app_role not null,
  decision text not null check (decision in ('confirmed', 'rejected', 'cancellation_requested')),
  note text default '',
  created_at timestamptz not null default now(),
  unique (master_order_id, actor_role)
);

create table public.courier_shipments (
  id uuid primary key default gen_random_uuid(),
  master_order_id uuid not null unique references public.master_orders(id) on delete cascade,
  courier_name text,
  tracking_id text,
  status courier_status not null default 'pending',
  cod_amount numeric(14,2) not null default 0 check (cod_amount >= 0),
  delivery_fee numeric(14,2) not null default 0 check (delivery_fee >= 0),
  return_fee numeric(14,2) not null default 0 check (return_fee >= 0),
  courier_commission numeric(14,2) not null default 0 check (courier_commission >= 0),
  collected_amount numeric(14,2) not null default 0 check (collected_amount >= 0),
  remitted_amount numeric(14,2) not null default 0 check (remitted_amount >= 0),
  remitted_at timestamptz,
  updated_at timestamptz not null default now()
);

create table public.reseller_earnings (
  id uuid primary key default gen_random_uuid(),
  reseller_id uuid not null references public.reseller_profiles(id) on delete cascade,
  order_id uuid not null references public.master_orders(id) on delete cascade,
  amount numeric(14,2) not null default 0,
  status earning_status not null default 'pending',
  available_at timestamptz,
  created_at timestamptz not null default now(),
  unique (reseller_id, order_id)
);

create table public.supplier_payables (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.seller_profiles(id) on delete cascade,
  order_id uuid not null references public.master_orders(id) on delete cascade,
  amount numeric(14,2) not null default 0,
  status earning_status not null default 'pending',
  available_at timestamptz,
  created_at timestamptz not null default now(),
  unique (seller_id, order_id)
);

-- ---------------------------------------------------------------------------
-- Financial core
-- ---------------------------------------------------------------------------
create table public.financial_accounts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  account_type ledger_account_type not null,
  party_scoped boolean not null default false
);

insert into public.financial_accounts (code, name, account_type, party_scoped) values
  ('platform_cash', 'Platform cash', 'asset', false),
  ('customer_receipts', 'Customer receipts (held)', 'liability', false),
  ('seller_pending', 'Seller payable — pending', 'liability', true),
  ('seller_available', 'Seller payable — available', 'liability', true),
  ('reseller_pending', 'Reseller earnings — pending', 'liability', true),
  ('reseller_available', 'Reseller earnings — available', 'liability', true),
  ('referral_pending', 'Referral rewards — pending', 'liability', true),
  ('referral_available', 'Referral rewards — available', 'liability', true),
  ('withholding_reserved', 'Withdrawal reserved', 'liability', true),
  ('courier_payable', 'Courier payable', 'liability', false),
  ('refund_liability', 'Refund liability', 'liability', false),
  ('platform_markup_revenue', 'Platform markup revenue', 'revenue', false),
  ('platform_fee_revenue', 'Platform fee revenue', 'revenue', false),
  ('subscription_revenue', 'Subscription revenue', 'revenue', false),
  ('gateway_fee_expense', 'Payment gateway fees', 'expense', false),
  ('courier_cost_expense', 'Courier costs', 'expense', false),
  ('refund_expense', 'Refunds', 'expense', false),
  ('withdrawal_cash_out', 'Withdrawal cash out', 'equity', false)
on conflict (code) do nothing;

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  entry_type text not null,
  order_id uuid references public.master_orders(id),
  memo text not null default '',
  reverses_entry_id uuid references public.journal_entries(id),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create index journal_entries_order_idx on public.journal_entries (order_id);

create table public.journal_lines (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.journal_entries(id) on delete restrict,
  account_id uuid not null references public.financial_accounts(id),
  party_role app_role,
  party_user_id uuid references auth.users(id),
  debit numeric(16,2) not null default 0 check (debit >= 0),
  credit numeric(16,2) not null default 0 check (credit >= 0),
  memo text not null default '',
  created_at timestamptz not null default now(),
  constraint line_one_side check ((debit = 0) <> (credit = 0))
);

create index journal_lines_account_idx on public.journal_lines (account_id, created_at);
create index journal_lines_party_idx on public.journal_lines (party_role, party_user_id);

create table public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  role app_role not null check (role in ('seller', 'reseller')),
  amount numeric(14,2) not null check (amount > 0),
  method text not null,
  account_reference text,
  status withdrawal_status not null default 'pending',
  requested_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  rejection_reason text,
  paid_reference text,
  journal_entry_id uuid references public.journal_entries(id)
);

create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_id text not null,
  order_id uuid references public.master_orders(id),
  amount numeric(14,2) not null default 0,
  status text not null,
  signature_verified boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, provider_event_id)
);

create table public.courier_reconciliations (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.courier_shipments(id) on delete cascade,
  courier_report_reference text not null,
  collected_amount numeric(14,2) not null default 0,
  remitted_amount numeric(14,2) not null default 0,
  fees numeric(14,2) not null default 0,
  difference numeric(14,2) not null default 0,
  status text not null default 'pending' check (status in ('pending', 'matched', 'disputed')),
  reconciled_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (shipment_id, courier_report_reference)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  actor_role app_role,
  action text not null,
  entity text not null,
  entity_id text,
  before_state jsonb,
  after_state jsonb,
  created_at timestamptz not null default now()
);

create table public.financial_ledger as
  select l.id, e.id as entry_id, e.idempotency_key, e.entry_type, e.order_id,
         a.code as account_code, a.name as account_name, a.account_type,
         l.party_role, l.party_user_id, l.debit, l.credit, l.memo, l.created_at
  from public.journal_lines l
  join public.journal_entries e on e.id = l.entry_id
  join public.financial_accounts a on a.id = l.account_id;

-- Immutable ledger: never update or delete posted amounts.
create function public.fn_block_ledger_mutation() returns trigger
language plpgsql as $$
begin
  raise exception 'Financial ledger is append-only; post a reversing entry instead.';
end;
$$;

create trigger journal_entries_immutable before update or delete on public.journal_entries
for each row execute function public.fn_block_ledger_mutation();
create trigger journal_lines_immutable before update or delete on public.journal_lines
for each row execute function public.fn_block_ledger_mutation();

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.user_has_role(p_role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = p_role);
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role in ('super_admin', 'admin', 'staff')
  );
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'super_admin');
$$;

create or replace function public.current_seller_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.seller_profiles where user_id = auth.uid() limit 1;
$$;

create or replace function public.current_reseller_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.reseller_profiles where user_id = auth.uid() limit 1;
$$;

-- Public policy helpers use SECURITY DEFINER so RLS on seller/reseller rows does
-- not hide the very rows a public catalogue policy needs to inspect.
create or replace function public.fn_seller_approved(p_seller uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.seller_profiles where id = p_seller and verification_status = 'approved');
$$;

create or replace function public.fn_store_public(p_store uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.reseller_stores st
    join public.reseller_profiles r on r.id = st.reseller_id
    where st.id = p_store and st.published and r.verification_status = 'approved'
      and exists (
        select 1 from public.subscriptions s
        join public.subscription_plans p on p.id = s.plan_id
        where s.user_id = r.user_id and s.status in ('active', 'trialing')
          and (s.current_period_end is null or s.current_period_end > now())
          and p.active and not p.archived and p.audience in ('reseller', 'both')
      )
  );
$$;

create or replace function public.fn_reseller_ads_active(p_reseller uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.reseller_profiles r
    join public.subscriptions s on s.user_id = r.user_id and s.status in ('active', 'trialing')
    join public.subscription_plans p on p.id = s.plan_id
    where r.id = p_reseller and (s.current_period_end is null or s.current_period_end > now())
      and p.active and not p.archived and p.ads_enabled
  );
$$;

create or replace function public.can_view_order(p_order_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.master_orders o
    where o.id = p_order_id and (
      o.customer_id = auth.uid()
      or o.reseller_id = public.current_reseller_id()
      or exists (select 1 from public.order_items i where i.master_order_id = o.id and i.seller_id = public.current_seller_id())
      or public.is_admin()
    )
  );
$$;

create or replace function public.fn_plan_for_user(p_user_id uuid)
returns public.subscription_plans language sql stable security definer set search_path = public as $$
  select p.* from public.subscriptions s
  join public.subscription_plans p on p.id = s.plan_id
  where s.user_id = p_user_id and s.status in ('active', 'trialing')
    and (s.current_period_end is null or s.current_period_end > now())
  order by s.created_at desc limit 1;
$$;

create or replace function public.fn_entitlement(p_user_id uuid, p_key text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(
    (select jsonb_build_object('enabled', pf.enabled, 'limit', pf.limit_value, 'text', pf.text_value)
     from public.plan_features pf
     join public.subscriptions s on s.plan_id = pf.plan_id
     where s.user_id = p_user_id and s.status in ('active', 'trialing')
       and (s.current_period_end is null or s.current_period_end > now()) and pf.feature_key = p_key
     order by s.created_at desc limit 1),
    '{"enabled":false,"limit":0,"text":null}'::jsonb
  );
$$;

create or replace function public.fn_track_order_event(p_order uuid, p_actor uuid, p_role app_role, p_action text, p_meta jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.order_activity_logs (master_order_id, actor_id, actor_role, action, metadata)
  values (p_order, p_actor, p_role, p_action, coalesce(p_meta, '{}'::jsonb));
$$;

-- ---------------------------------------------------------------------------
-- Auth bootstrap
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  requested text := coalesce(new.raw_user_meta_data->>'role', 'customer');
  safe_role app_role;
begin
  insert into public.profiles (id, full_name, email, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email, new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;

  safe_role := case requested
    when 'seller' then 'seller'::app_role
    when 'reseller' then 'reseller'::app_role
    else 'customer'::app_role
  end;

  insert into public.user_roles (user_id, role) values (new.id, safe_role) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.fn_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles for each row execute function public.fn_touch_updated_at();
create trigger seller_touch before update on public.seller_profiles for each row execute function public.fn_touch_updated_at();
create trigger reseller_touch before update on public.reseller_profiles for each row execute function public.fn_touch_updated_at();
create trigger plans_touch before update on public.subscription_plans for each row execute function public.fn_touch_updated_at();
create trigger subscriptions_touch before update on public.subscriptions for each row execute function public.fn_touch_updated_at();
create trigger store_touch before update on public.reseller_stores for each row execute function public.fn_touch_updated_at();
create trigger orders_touch before update on public.master_orders for each row execute function public.fn_touch_updated_at();
create trigger ticket_touch before update on public.support_tickets for each row execute function public.fn_touch_updated_at();

-- ---------------------------------------------------------------------------
-- Public projections (safe tenant-facing data)
-- ---------------------------------------------------------------------------
create view public.public_sellers as
  select s.id, s.business_name, s.city, s.rating, s.created_at
  from public.seller_profiles s where s.verification_status = 'approved';

create view public.public_stores as
  select st.id, st.name, st.slug, st.tagline, st.description, st.logo_text, st.logo_url, st.cover_url,
         st.colors, st.typography, st.seo, st.theme_id, st.created_at, r.id as reseller_id
  from public.reseller_stores st
  join public.reseller_profiles r on r.id = st.reseller_id
  where st.published and r.verification_status = 'approved'
    and public.fn_store_public(st.id);

create view public.ledger_account_balances as
  select a.code, a.name, a.account_type, l.party_role, l.party_user_id,
         sum(l.debit) as total_debit, sum(l.credit) as total_credit,
         sum(l.credit - l.debit) as balance
  from public.journal_lines l
  join public.financial_accounts a on a.id = l.account_id
  group by a.code, a.name, a.account_type, l.party_role, l.party_user_id;

create or replace function public.fn_my_wallet()
returns table (account_code text, pending numeric, available numeric, reserved numeric)
language plpgsql stable security definer set search_path = public as $$
begin
  return query
  select b.code,
    coalesce(sum(case when b.party_user_id = auth.uid() and b.code in ('seller_pending','reseller_pending','referral_pending') then b.balance end), 0),
    coalesce(sum(case when b.party_user_id = auth.uid() and b.code in ('seller_available','reseller_available','referral_available') then b.balance end), 0),
    coalesce(sum(case when b.party_user_id = auth.uid() and b.code = 'withholding_reserved' then b.balance end), 0)
  from public.ledger_account_balances b
  group by b.code;
end;
$$;

-- Bazario marketplace seed data.
-- Apply after all four migrations. Safe to run more than once.

update public.platform_settings set
  platform_name = 'Bazario',
  markup_percent = 5,
  referral_percent = 1,
  referral_enabled = true,
  reseller_distribution_enabled = true,
  delivery_dhaka = 60,
  delivery_outside = 120,
  min_withdrawal = 500,
  return_window_days = 7
where id;

insert into public.subscription_plans (
  id, code, name, description, audience, monthly_price, yearly_price,
  product_limit, order_limit, store_limit, landing_page_limit, theme_limit,
  storage_mb, custom_domain, ads_enabled, analytics_enabled, training_level,
  priority_support, store_customization
) values
  ('00000000-0000-4000-8000-000000000001', 'free', 'Free',
   'Start a small store and learn the marketplace.', 'both', 0, 0,
   10, 30, 1, 1, 2, 100, false, false, false, 'free', false, false),
  ('00000000-0000-4000-8000-000000000002', 'pro', 'Pro',
   'For resellers selling every week.', 'reseller', 990, 9900,
   150, 500, 1, 8, 6, 1500, true, true, true, 'pro', true, true),
  ('00000000-0000-4000-8000-000000000003', 'premium', 'Premium',
   'Full brand toolkit, ads and premium themes.', 'reseller', 2490, 24900,
   1000, 5000, 3, 40, 20, 10000, true, true, true, 'premium', true, true),
  ('00000000-0000-4000-8000-000000000004', 'seller_pro', 'Seller Pro',
   'Supplier tools for growing catalogues.', 'seller', 1490, 14900,
   500, 2000, 1, 0, 0, 5000, false, false, true, 'pro', true, false)
on conflict (code) do update set
  name = excluded.name,
  description = excluded.description,
  monthly_price = excluded.monthly_price,
  yearly_price = excluded.yearly_price,
  product_limit = excluded.product_limit,
  order_limit = excluded.order_limit,
  landing_page_limit = excluded.landing_page_limit,
  theme_limit = excluded.theme_limit,
  storage_mb = excluded.storage_mb,
  custom_domain = excluded.custom_domain,
  ads_enabled = excluded.ads_enabled,
  analytics_enabled = excluded.analytics_enabled,
  training_level = excluded.training_level,
  priority_support = excluded.priority_support,
  store_customization = excluded.store_customization,
  active = true,
  archived = false;

-- Flexible feature manager rows mirror the typed limits so the admin UI can
-- add new entitlements without schema changes.
insert into public.plan_features (plan_id, feature_key, feature_label, value_type, enabled, limit_value)
select p.id, f.key, f.label, 'number', true, f.value
from public.subscription_plans p
cross join (values
  ('product_limit', 'Maximum products', 150),
  ('order_limit', 'Monthly orders', 500),
  ('landing_page_limit', 'Landing pages', 8),
  ('theme_limit', 'Themes', 6),
  ('storage_mb', 'Storage (MB)', 1500)
) as f(key, label, value)
where p.code = 'pro'
on conflict (plan_id, feature_key) do update set limit_value = excluded.limit_value, feature_label = excluded.feature_label;

insert into public.plan_features (plan_id, feature_key, feature_label, value_type, enabled)
select p.id, f.key, f.label, 'boolean', true
from public.subscription_plans p
cross join (values
  ('custom_domain', 'Custom domain'),
  ('ads_enabled', 'Advertising tools'),
  ('analytics_enabled', 'Analytics'),
  ('priority_support', 'Priority support')
) as f(key, label)
where p.code in ('pro', 'premium')
on conflict (plan_id, feature_key) do nothing;

insert into public.themes (id, name, description, category, tier, config, published, active)
values
  ('10000000-0000-4000-8000-000000000001', 'Editorial', 'Serif headlines, warm paper and generous space.', 'premium', 'free',
   '{"colors":{"primary":"#8a4b3f","accent":"#1d2a26","surface":"#fbf6ee"},"typography":"editorial"}', true, true),
  ('10000000-0000-4000-8000-000000000002', 'Modern', 'Clean sans-serif, strong product grid, cool neutrals.', 'minimal', 'pro',
   '{"colors":{"primary":"#26584a","accent":"#12201c","surface":"#f5f7f2"},"typography":"modern"}', true, true),
  ('10000000-0000-4000-8000-000000000003', 'Classic', 'A confident boutique look in ink and gold.', 'boutique', 'pro',
   '{"colors":{"primary":"#a98446","accent":"#211d16","surface":"#fdf9f1"},"typography":"classic"}', true, true),
  ('10000000-0000-4000-8000-000000000004', 'Noir', 'Dark, cinematic product-first layout.', 'bold', 'premium',
   '{"colors":{"primary":"#d8c4a5","accent":"#f4efe6","surface":"#171513"},"typography":"editorial"}', true, true),
  ('10000000-0000-4000-8000-000000000005', 'Coastal', 'Soft blue, airy product cards, relaxed copy.', 'minimal', 'premium',
   '{"colors":{"primary":"#2f6673","accent":"#17313a","surface":"#f3f7f7"},"typography":"modern"}', true, true)
on conflict (id) do nothing;

insert into public.training_courses (id, title, description, category, access_level, published, position)
values
  ('20000000-0000-4000-8000-000000000001', 'Start selling in seven days', 'Set up a store, choose products and take your first order.', 'getting-started', 'free', true, 1),
  ('20000000-0000-4000-8000-000000000002', 'Paid traffic without guesswork', 'Campaign links, budgets and reading your own numbers.', 'marketing', 'pro', true, 2),
  ('20000000-0000-4000-8000-000000000003', 'Build a brand people return to', 'Theme, landing pages and post-purchase care.', 'branding', 'premium', true, 3)
on conflict (id) do nothing;

insert into public.training_lessons (id, course_id, title, description, youtube_url, youtube_id, access_level, position, published)
values
  ('21000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
   'Choose a product you can explain', 'Replace this sample lesson with your own YouTube tutorial in Admin → Training.',
   'https://www.youtube.com/watch?v=M7lc1UVf-VE', 'M7lc1UVf-VE', 'free', 1, true),
  ('21000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001',
   'Write a product page that earns trust', 'Photos, delivery clarity and exactly what the buyer receives.',
   'https://www.youtube.com/watch?v=jNQXAC9IVRw', 'jNQXAC9IVRw', 'free', 2, true),
  ('21000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000002',
   'Campaign links and click tracking', 'Use ad tools responsibly; no impressions or revenue are guaranteed.',
   'https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'aqz-KE-bpKQ', 'pro', 1, true),
  ('21000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000003',
   'One theme, one promise', 'Premium store design and a consistent brand story.',
   'https://www.youtube.com/watch?v=ScMzIvxBSi4', 'ScMzIvxBSi4', 'premium', 1, true)
on conflict (id) do nothing;

-- Promote your first platform administrator after creating the account through
-- Supabase Auth (Dashboard → Authentication → Add user). Replace the email:
--
-- insert into public.user_roles (user_id, role)
-- select id, 'super_admin' from auth.users where email = 'you@example.com'
-- on conflict do nothing;

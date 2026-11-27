-- Bazario Marketplace SaaS — server-side entitlement & publication guards
-- Hiding a button is never the security boundary. These triggers and policies
-- enforce the same rules when a client calls the API directly.

-- ---------------------------------------------------------------------------
-- Store publishing requires an approved reseller
-- ---------------------------------------------------------------------------
create or replace function public.fn_guard_store_publish()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_status verification_status;
begin
  if new.published then
    select verification_status into v_status from public.reseller_profiles where id = new.reseller_id;
    if v_status is distinct from 'approved' then
      raise exception 'A store cannot be published until the reseller is approved.';
    end if;
    if not exists (
      select 1 from public.reseller_profiles rp
      join public.subscriptions s on s.user_id = rp.user_id and s.status in ('active', 'trialing')
        and (s.current_period_end is null or s.current_period_end > now())
      join public.subscription_plans p on p.id = s.plan_id
      where rp.id = new.reseller_id and p.active and not p.archived and p.audience in ('reseller', 'both')
    ) then
      raise exception 'A store cannot be published without an active reseller plan.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists store_publish_guard on public.reseller_stores;
create trigger store_publish_guard before insert or update of published on public.reseller_stores
for each row execute function public.fn_guard_store_publish();

-- ---------------------------------------------------------------------------
-- Theme access follows plan tier
-- ---------------------------------------------------------------------------
create or replace function public.fn_guard_store_theme()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_user uuid;
  v_tier theme_tier;
  v_training access_level;
  v_theme_rank integer;
  v_plan_rank integer;
begin
  if new.theme_id is null then return new; end if;
  select tier into v_tier from public.themes where id = new.theme_id and published and active;
  if v_tier is null then raise exception 'Theme is not available.'; end if;
  select user_id into v_user from public.reseller_profiles where id = new.reseller_id;
  select p.training_level into v_training from public.subscriptions s
    join public.subscription_plans p on p.id = s.plan_id
    where s.user_id = v_user and s.status in ('active', 'trialing')
      and (s.current_period_end is null or s.current_period_end > now())
    order by s.created_at desc limit 1;
  if v_training is null then
    if v_tier = 'free' then return new; end if;
    raise exception 'An active reseller plan is required for this theme.';
  end if;
  v_theme_rank := case v_tier when 'free' then 0 when 'pro' then 1 else 2 end;
  v_plan_rank := case v_training when 'free' then 0 when 'pro' then 1 else 2 end;
  if v_theme_rank > v_plan_rank then
    raise exception 'This theme requires the % plan.', v_tier;
  end if;
  return new;
end;
$$;

drop trigger if exists store_theme_guard on public.reseller_stores;
create trigger store_theme_guard before insert or update of theme_id on public.reseller_stores
for each row execute function public.fn_guard_store_theme();

-- Reseller listings cannot undercut the supplier price, markup or approved range.
create or replace function public.fn_guard_listing_price()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_product public.products;
  v_percent numeric;
  v_fixed numeric := 0;
  v_min numeric;
  v_max numeric;
  v_base numeric;
begin
  if not new.active then return new; end if;
  select * into v_product from public.products where id = new.product_id;
  if v_product.id is null then raise exception 'Product not found.'; end if;
  select coalesce(fn.percent, 0) into v_percent
    from public.fn_resolve_markup(v_product.id, v_product.seller_id, new.reseller_id) fn;
  select coalesce(d.fixed_commission, 0), d.min_selling_price, d.max_selling_price
    into v_fixed, v_min, v_max
    from public.product_distribution_rules d where d.product_id = new.product_id;
  v_fixed := coalesce(v_fixed, 0);
  v_base := v_product.base_price + round(v_product.base_price * coalesce(v_percent, 0) / 100, 2) + v_fixed;
  if new.selling_price < v_base then
    raise exception 'Selling price cannot be below the reseller base price plus platform fee.';
  end if;
  if (v_min is not null and new.selling_price < v_min) or (v_max is not null and new.selling_price > v_max) then
    raise exception 'Selling price is outside the approved range.';
  end if;
  return new;
end;
$$;

drop trigger if exists listing_price_guard on public.reseller_products;
create trigger listing_price_guard before insert or update of selling_price, product_id, active on public.reseller_products
for each row execute function public.fn_guard_listing_price();

-- Owners may edit domain records but may not verify themselves or replace the domain.
create or replace function public.fn_guard_domain_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if new.status <> 'pending' or new.ssl_status <> 'pending' or new.verified_at is not null then
      raise exception 'New domains must start pending verification.';
    end if;
    return new;
  end if;
  if new.domain <> old.domain or new.status <> old.status or new.ssl_status <> old.ssl_status
     or new.verification_token <> old.verification_token or new.verified_at is distinct from old.verified_at then
    raise exception 'Domain verification is managed by platform staff.';
  end if;
  return new;
end;
$$;

drop trigger if exists domain_status_guard on public.custom_domains;
create trigger domain_status_guard before insert or update on public.custom_domains
for each row execute function public.fn_guard_domain_status();

-- ---------------------------------------------------------------------------
-- Product listing limit and approved reseller check
-- ---------------------------------------------------------------------------
create or replace function public.fn_guard_reseller_product()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_user uuid;
  v_plan public.subscription_plans;
  v_count integer;
begin
  if tg_op = 'UPDATE' and old.active and new.active then
    return new;
  end if;
  select user_id into v_user from public.reseller_profiles where id = new.reseller_id;
  if v_user is null then raise exception 'Reseller not found.'; end if;
  select p.* into v_plan from public.subscriptions s
    join public.subscription_plans p on p.id = s.plan_id
    where s.user_id = v_user and s.status in ('active', 'trialing')
      and (s.current_period_end is null or s.current_period_end > now())
    order by s.created_at desc limit 1;
  if v_plan.id is null then raise exception 'An active reseller plan is required.'; end if;
  select count(*) into v_count from public.reseller_products
    where reseller_id = new.reseller_id and active;
  if v_count >= v_plan.product_limit then
    raise exception 'This plan allows % active products.', v_plan.product_limit;
  end if;
  return new;
end;
$$;

drop trigger if exists reseller_product_limit on public.reseller_products;
create trigger reseller_product_limit before insert or update of active on public.reseller_products
for each row execute function public.fn_guard_reseller_product();

-- ---------------------------------------------------------------------------
-- Landing page limit
-- ---------------------------------------------------------------------------
create or replace function public.fn_guard_landing_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_user uuid;
  v_plan public.subscription_plans;
  v_count integer;
begin
  select user_id into v_user from public.reseller_profiles where id = new.reseller_id;
  select p.* into v_plan from public.subscriptions s
    join public.subscription_plans p on p.id = s.plan_id
    where s.user_id = v_user and s.status in ('active', 'trialing')
      and (s.current_period_end is null or s.current_period_end > now())
    order by s.created_at desc limit 1;
  if v_plan.id is null then raise exception 'An active reseller plan is required.'; end if;
  select count(*) into v_count from public.landing_pages where reseller_id = new.reseller_id;
  if v_count >= v_plan.landing_page_limit then
    raise exception 'This plan allows % landing pages.', v_plan.landing_page_limit;
  end if;
  return new;
end;
$$;

drop trigger if exists landing_page_limit on public.landing_pages;
create trigger landing_page_limit before insert on public.landing_pages
for each row execute function public.fn_guard_landing_limit();

-- ---------------------------------------------------------------------------
-- Order placement requires an active plan and respects the monthly order limit
-- ---------------------------------------------------------------------------
create or replace function public.fn_guard_master_order()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_user uuid;
  v_plan public.subscription_plans;
  v_count integer;
begin
  select user_id into v_user from public.reseller_profiles where id = new.reseller_id;
  if v_user is null then raise exception 'A reseller is required for a reseller storefront order.'; end if;
  select p.* into v_plan from public.subscriptions s
    join public.subscription_plans p on p.id = s.plan_id
    where s.user_id = v_user and s.status in ('active', 'trialing')
      and (s.current_period_end is null or s.current_period_end > now())
    order by s.created_at desc limit 1;
  if v_plan.id is null then raise exception 'This store does not have an active reseller plan.'; end if;
  select count(*) into v_count from public.master_orders
    where reseller_id = new.reseller_id and status <> 'cancelled'
      and created_at >= date_trunc('month', now());
  if v_count >= v_plan.order_limit then
    raise exception 'This plan allows % orders per month.', v_plan.order_limit;
  end if;
  return new;
end;
$$;

drop trigger if exists master_order_entitlement on public.master_orders;
create trigger master_order_entitlement before insert on public.master_orders
for each row execute function public.fn_guard_master_order();

-- ---------------------------------------------------------------------------
-- Only approved sellers may publish products; pending sellers cannot bypass
-- the dashboard by calling the REST API directly.
-- ---------------------------------------------------------------------------
drop policy if exists products_seller_write on public.products;
create policy products_seller_write on public.products for insert
  with check (
    seller_id = public.current_seller_id()
    and exists (select 1 from public.seller_profiles s where s.id = seller_id and s.verification_status = 'approved')
  );
drop policy if exists products_seller_update on public.products;
create policy products_seller_update on public.products for update
  using (
    seller_id = public.current_seller_id()
    and exists (select 1 from public.seller_profiles s where s.id = seller_id and s.verification_status = 'approved')
  )
  with check (seller_id = public.current_seller_id());

-- ---------------------------------------------------------------------------
-- Public landing pages must belong to an approved, published store
-- ---------------------------------------------------------------------------
drop policy if exists pages_public_read on public.landing_pages;
create policy pages_public_read on public.landing_pages for select
  using (published and public.fn_store_public(store_id));

create or replace view public.public_landing_pages as
  select p.id, p.store_id, p.title, p.slug, p.template, p.seo, p.published_at, st.slug as store_slug
  from public.landing_pages p
  join public.reseller_stores st on st.id = p.store_id
  where p.published and public.fn_store_public(st.id);

create or replace view public.public_landing_blocks as
  select b.id, b.page_id, b.block_type, b.position, b.content
  from public.landing_page_blocks b
  join public.landing_pages p on p.id = b.page_id
  join public.reseller_stores st on st.id = p.store_id
  where p.published and public.fn_store_public(st.id);

drop policy if exists blocks_public_read on public.landing_page_blocks;
create policy blocks_public_read on public.landing_page_blocks for select
  using (exists (
    select 1 from public.landing_pages p
    where p.id = page_id and p.published and public.fn_store_public(p.store_id)
  ));

-- Public ads must come from an active plan; platform ads have no reseller.
drop policy if exists ads_public_read on public.advertisements;
create policy ads_public_read on public.advertisements for select
  using (
    (status = 'active' and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now())
      and (reseller_id is null or public.fn_reseller_ads_active(reseller_id)))
    or reseller_id = public.current_reseller_id() or public.is_admin()
  );

drop policy if exists campaigns_public_read on public.ad_campaigns;

create or replace view public.public_active_ads as
  select a.id, a.reseller_id, a.title, a.image_url, a.target_url, a.placement, a.starts_at, a.ends_at
  from public.advertisements a
  where a.status = 'active' and (a.starts_at is null or a.starts_at <= now()) and (a.ends_at is null or a.ends_at >= now())
    and (a.reseller_id is null or public.fn_reseller_ads_active(a.reseller_id));

-- ---------------------------------------------------------------------------
-- Custom domains require the plan entitlement. Owners still only see/edit their
-- own rows; the insert check adds the paid-plan gate.
-- ---------------------------------------------------------------------------
drop policy if exists domains_owner on public.custom_domains;
create policy domains_owner_read on public.custom_domains for select
  using (reseller_id = public.current_reseller_id() or public.is_admin());
create policy domains_owner_update on public.custom_domains for update
  using (reseller_id = public.current_reseller_id() or public.is_admin())
  with check (reseller_id = public.current_reseller_id() or public.is_admin());
create policy domains_owner_delete on public.custom_domains for delete
  using (reseller_id = public.current_reseller_id() or public.is_admin());
create policy domains_owner_insert on public.custom_domains for insert
  with check (
    reseller_id = public.current_reseller_id()
    and exists (
      select 1 from public.subscriptions s
      join public.subscription_plans p on p.id = s.plan_id
      where s.user_id = auth.uid() and s.status in ('active', 'trialing') and p.custom_domain
    )
  );

-- ---------------------------------------------------------------------------
-- Failed gateway events are recorded but must not mark an order paid.
-- ---------------------------------------------------------------------------
create or replace function public.fn_process_payment_event(
  p_provider text, p_event_id text, p_order uuid, p_amount numeric, p_status text,
  p_signature_verified boolean, p_payload jsonb default '{}'::jsonb
) returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_row public.payment_events;
  v_order public.master_orders;
  v_settings public.platform_settings;
  v_fee numeric := 0;
  v_lines jsonb := '[]'::jsonb;
  v_ref record;
  v_ref_user uuid;
  v_markup numeric := 0;
  v_fixed numeric := 0;
  v_profit numeric := 0;
  v_referral numeric := 0;
  v_rate numeric := 0;
begin
  insert into public.payment_events (provider, provider_event_id, order_id, amount, status, signature_verified, payload)
  values (p_provider, p_event_id, p_order, p_amount, p_status, p_signature_verified, coalesce(p_payload, '{}'::jsonb))
  on conflict (provider, provider_event_id) do nothing
  returning * into v_row;

  if v_row.id is null then return false; end if;
  if not p_signature_verified then
    update public.payment_events set processed_at = now() where id = v_row.id;
    return false;
  end if;

  select * into v_order from public.master_orders where id = p_order;
  if v_order.id is null then raise exception 'Order not found.'; end if;

  if p_status <> 'paid' then
    if p_status in ('failed', 'cancelled', 'expired') and v_order.payment_status in ('unpaid', 'cod_pending') then
      update public.master_orders set payment_status = 'failed' where id = p_order;
    end if;
    update public.payment_events set processed_at = now() where id = v_row.id;
    return false;
  end if;

  if v_order.payment_status = 'paid' then
    update public.payment_events set processed_at = now() where id = v_row.id;
    return false;
  end if;
  if v_order.status in ('cancelled', 'refunded') or v_order.payment_status = 'refunded' then
    raise exception 'A cancelled or refunded order cannot be paid.';
  end if;
  if round(p_amount, 2) <> round(v_order.total, 2) then
    raise exception 'Payment amount does not match the order total.';
  end if;

  select * into v_settings from public.platform_settings where id;
  v_fee := round(p_amount * v_settings.gateway_fee_percent / 100, 2);
  select coalesce(sum(platform_markup * quantity), 0), coalesce(sum(fixed_fee * quantity), 0),
         coalesce(sum(reseller_profit * quantity), 0), coalesce(sum(referral_commission * quantity), 0),
         coalesce(max(referral_rate), 0)
    into v_markup, v_fixed, v_profit, v_referral, v_rate
  from public.order_items where master_order_id = p_order;

  v_lines := jsonb_build_array(
    jsonb_build_object('account', 'platform_cash', 'debit', p_amount - v_fee, 'memo', p_provider || ' collection'),
    jsonb_build_object('account', 'gateway_fee_expense', 'debit', v_fee, 'memo', 'Gateway fee'),
    jsonb_build_object('account', 'customer_receipts', 'credit', p_amount, 'memo', 'Customer payment'),
    jsonb_build_object('account', 'customer_receipts', 'debit', p_amount, 'memo', 'Allocate order'),
    jsonb_build_object('account', 'courier_payable', 'credit', v_order.delivery_charge, 'memo', 'Delivery collected')
  );

  for v_ref in select oi.seller_id, sp.user_id, sum(oi.seller_cost * oi.quantity) as amount
              from public.order_items oi join public.seller_profiles sp on sp.id = oi.seller_id
              where oi.master_order_id = p_order group by oi.seller_id, sp.user_id loop
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'account', 'seller_pending', 'party_role', 'seller', 'party_user_id', v_ref.user_id,
      'credit', v_ref.amount, 'memo', 'Seller payable'));
    insert into public.supplier_payables (seller_id, order_id, amount, status)
    values (v_ref.seller_id, p_order, v_ref.amount, 'pending') on conflict (seller_id, order_id) do nothing;
  end loop;

  if v_markup > 0 then
    v_lines := v_lines || jsonb_build_array(jsonb_build_object('account', 'platform_markup_revenue', 'credit', v_markup, 'memo', 'Platform markup'));
  end if;
  if v_fixed > 0 then
    v_lines := v_lines || jsonb_build_array(jsonb_build_object('account', 'platform_fee_revenue', 'credit', v_fixed, 'memo', 'Platform product fee'));
  end if;
  if v_order.reseller_id is not null then
    insert into public.reseller_earnings (reseller_id, order_id, amount, status)
    values (v_order.reseller_id, p_order, round(v_profit - v_referral, 2), 'pending')
    on conflict (reseller_id, order_id) do nothing;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'account', 'reseller_pending', 'party_role', 'reseller',
      'party_user_id', (select user_id from public.reseller_profiles where id = v_order.reseller_id),
      'credit', round(v_profit - v_referral, 2), 'memo', 'Reseller profit'));
    if v_referral > 0 then
      select referrer_user_id into v_ref_user from public.fn_referral_context(v_order.reseller_id);
      if v_ref_user is not null then
        v_lines := v_lines || jsonb_build_array(jsonb_build_object(
          'account', 'referral_pending', 'party_role', 'reseller', 'party_user_id', v_ref_user,
          'credit', v_referral, 'memo', 'Referral reward'));
        insert into public.referral_commissions (referral_id, referrer_reseller_id, order_id, eligible_profit, rate, amount, status)
        select r.id, r.referrer_reseller_id, p_order, v_profit, v_rate, v_referral, 'pending'
        from public.referrals r
        where r.referred_reseller_id = v_order.reseller_id and r.status = 'active'
        on conflict (referral_id, order_id) do nothing;
      end if;
    end if;
  end if;

  perform public.fn_post_journal('payment:' || p_provider || ':' || p_event_id, 'payment_collected', p_order, 'Verified gateway collection', v_lines, null);
  update public.master_orders set payment_status = 'paid' where id = p_order;
  update public.payment_events set processed_at = now() where id = v_row.id;
  perform public.fn_track_order_event(p_order, null, 'customer', 'payment.' || p_provider || '.verified', jsonb_build_object('event_id', p_event_id));
  return true;
end;
$$;

revoke all on function public.fn_process_payment_event(text, text, uuid, numeric, text, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.fn_process_payment_event(text, text, uuid, numeric, text, boolean, jsonb) to service_role;

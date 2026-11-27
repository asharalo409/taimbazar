-- Bazario Marketplace SaaS — financial engine
-- All money movement is written through fn_post_journal. Wallet balances are
-- derived from the ledger, never stored or overwritten in place.

alter table public.platform_settings
  add column if not exists delivery_dhaka numeric(14,2) not null default 60 check (delivery_dhaka >= 0),
  add column if not exists delivery_outside numeric(14,2) not null default 120 check (delivery_outside >= 0),
  add column if not exists cancellation_window_hours integer not null default 12 check (cancellation_window_hours >= 0);

alter table public.withdrawals
  add column if not exists breakdown jsonb not null default '{}'::jsonb;

alter table public.seller_profiles
  add column if not exists plan_id uuid references public.subscription_plans(id);

alter table public.order_items
  add column if not exists fixed_fee numeric(14,2) not null default 0 check (fixed_fee >= 0);
alter table public.product_price_snapshots
  add column if not exists fixed_fee numeric(14,2) not null default 0 check (fixed_fee >= 0);

-- The ledger is a view over append-only lines, not a mutable copy.
drop table if exists public.financial_ledger;
create view public.financial_ledger as
  select l.id, e.id as entry_id, e.idempotency_key, e.entry_type, e.order_id,
         a.code as account_code, a.name as account_name, a.account_type,
         l.party_role, l.party_user_id, l.debit, l.credit, l.memo, l.created_at
  from public.journal_lines l
  join public.journal_entries e on e.id = l.entry_id
  join public.financial_accounts a on a.id = l.account_id;

drop function if exists public.fn_my_wallet();
create function public.fn_my_wallet()
returns table (pending_total numeric, available_total numeric, reserved_total numeric)
language sql stable security definer set search_path = public as $$
  select
    coalesce(sum(case when a.code in ('seller_pending','reseller_pending','referral_pending') then l.credit - l.debit end), 0),
    coalesce(sum(case when a.code in ('seller_available','reseller_available','referral_available') then l.credit - l.debit end), 0),
    coalesce(sum(case when a.code = 'withholding_reserved' then l.credit - l.debit end), 0)
  from public.journal_lines l
  join public.financial_accounts a on a.id = l.account_id
  where l.party_user_id = auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- Ledger primitive
-- ---------------------------------------------------------------------------
create or replace function public.fn_post_journal(
  p_key text,
  p_type text,
  p_order uuid,
  p_memo text,
  p_lines jsonb,
  p_created_by uuid default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_entry uuid;
  v_line jsonb;
  v_account uuid;
  v_debit numeric := 0;
  v_credit numeric := 0;
  v_sum_debit numeric := 0;
  v_sum_credit numeric := 0;
begin
  if p_lines is null or jsonb_array_length(p_lines) = 0 then
    raise exception 'A journal entry needs at least one line.';
  end if;

  insert into public.journal_entries (idempotency_key, entry_type, order_id, memo, created_by)
  values (p_key, p_type, p_order, coalesce(p_memo, ''), p_created_by)
  on conflict (idempotency_key) do nothing
  returning id into v_entry;

  if v_entry is null then
    select id into v_entry from public.journal_entries where idempotency_key = p_key;
    return v_entry; -- idempotent replay, never post twice
  end if;

  for v_line in select * from jsonb_array_elements(p_lines) loop
    select id into v_account from public.financial_accounts where code = v_line->>'account';
    if v_account is null then raise exception 'Unknown ledger account %', v_line->>'account'; end if;
    v_debit := coalesce((v_line->>'debit')::numeric, 0);
    v_credit := coalesce((v_line->>'credit')::numeric, 0);
    if v_debit < 0 or v_credit < 0 or (v_debit = 0 and v_credit = 0) then
      raise exception 'Invalid journal line for %', v_line->>'account';
    end if;
    v_sum_debit := v_sum_debit + v_debit;
    v_sum_credit := v_sum_credit + v_credit;
    insert into public.journal_lines (entry_id, account_id, party_role, party_user_id, debit, credit, memo)
    values (
      v_entry, v_account,
      nullif(v_line->>'party_role', '')::app_role,
      nullif(v_line->>'party_user_id', '')::uuid,
      v_debit, v_credit, coalesce(v_line->>'memo', '')
    );
  end loop;

  if round(v_sum_debit, 2) <> round(v_sum_credit, 2) then
    raise exception 'Unbalanced journal entry %. debit=% credit=%', p_key, v_sum_debit, v_sum_credit;
  end if;

  return v_entry;
end;
$$;

-- ---------------------------------------------------------------------------
-- Pricing
-- ---------------------------------------------------------------------------
create or replace function public.fn_resolve_markup(p_product uuid, p_seller uuid, p_reseller uuid)
returns table (percent numeric, rule_id uuid)
language sql stable security definer set search_path = public as $$
  with candidate as (
    select r.percent, r.id, r.priority, 1 as rank
    from public.platform_markup_rules r
    where r.active and r.scope = 'reseller' and r.reseller_id = p_reseller
      and (r.starts_at is null or r.starts_at <= now()) and (r.ends_at is null or r.ends_at >= now())
    union all
    select r.percent, r.id, r.priority, 2
    from public.platform_markup_rules r
    where r.active and r.scope = 'product' and r.product_id = p_product
      and (r.starts_at is null or r.starts_at <= now()) and (r.ends_at is null or r.ends_at >= now())
    union all
    select r.percent, r.id, r.priority, 3
    from public.platform_markup_rules r
    where r.active and r.scope = 'seller' and r.seller_id = p_seller
      and (r.starts_at is null or r.starts_at <= now()) and (r.ends_at is null or r.ends_at >= now())
    union all
    select r.percent, r.id, r.priority, 4
    from public.platform_markup_rules r
    where r.active and r.scope = 'global'
      and (r.starts_at is null or r.starts_at <= now()) and (r.ends_at is null or r.ends_at >= now())
  )
  select coalesce((select c.percent from candidate c order by c.rank, c.priority desc limit 1), s.markup_percent),
         (select c.id from candidate c order by c.rank, c.priority desc limit 1)
  from public.platform_settings s where s.id;
$$;

create or replace function public.fn_referral_context(p_reseller uuid)
returns table (referrer_reseller_id uuid, referrer_user_id uuid, rate numeric)
language sql stable security definer set search_path = public as $$
  select r.referrer_reseller_id, rp.user_id,
         case when s.referral_enabled then s.referral_percent else 0 end
  from public.referrals r
  join public.reseller_profiles rp on rp.id = r.referrer_reseller_id
  cross join public.platform_settings s
  where r.referred_reseller_id = p_reseller and r.status = 'active'
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Place order (guest or authenticated). Prices are snapshotted server-side.
-- ---------------------------------------------------------------------------
create or replace function public.fn_place_order(
  p_store_slug text,
  p_items jsonb,
  p_customer jsonb,
  p_idempotency_key text,
  p_payment_mode settlement_mode default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_store public.reseller_stores;
  v_reseller public.reseller_profiles;
  v_settings public.platform_settings;
  v_item jsonb;
  v_product public.products;
  v_rp public.reseller_products;
  v_rule record;
  v_referral record;
  v_order uuid;
  v_existing uuid;
  v_qty integer;
  v_selling numeric(14,2);
  v_markup numeric(14,2);
  v_fixed numeric(14,2);
  v_min numeric(14,2);
  v_max numeric(14,2);
  v_profit numeric(14,2);
  v_referral_amt numeric(14,2);
  v_subtotal numeric(14,2) := 0;
  v_delivery numeric(14,2) := 0;
  v_total numeric(14,2);
  v_seller_ids uuid[] := '{}';
  v_zone text;
  v_seller_user uuid;
  v_order_number text;
  v_item_id uuid;
begin
  if p_idempotency_key is null or length(p_idempotency_key) < 8 then
    raise exception 'An idempotency key is required.';
  end if;
  if length(coalesce(p_customer->>'name', '')) < 2
     or length(coalesce(p_customer->>'phone', '')) < 8
     or length(coalesce(p_customer->>'address', '')) < 6 then
    raise exception 'Complete customer name, phone and delivery address are required.';
  end if;

  select id into v_existing from public.master_orders where idempotency_key = p_idempotency_key;
  if v_existing is not null then return v_existing; end if;

  select * into v_settings from public.platform_settings where id;
  if not v_settings.reseller_distribution_enabled then
    raise exception 'Reseller distribution is currently disabled.';
  end if;

  select st.* into v_store from public.reseller_stores st
  join public.reseller_profiles rp on rp.id = st.reseller_id
  where st.slug = p_store_slug and st.published and rp.verification_status = 'approved';
  if v_store.id is null then raise exception 'Storefront is not available.'; end if;
  select * into v_reseller from public.reseller_profiles where id = v_store.reseller_id;

  select * into v_referral from public.fn_referral_context(v_reseller.id);
  v_zone := coalesce(p_customer->>'zone', 'outside');
  v_delivery := case when v_zone = 'dhaka' then v_settings.delivery_dhaka else v_settings.delivery_outside end;

  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'Order has no items.'; end if;
  if jsonb_array_length(p_items) > 50 then raise exception 'Too many items in one order.'; end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((v_item->>'quantity')::integer, 1);
    if v_qty < 1 or v_qty > 20 then raise exception 'Invalid quantity.'; end if;

    select * into v_product from public.products
    where id = (v_item->>'product_id')::uuid and active and resale_enabled
    for update;
    if v_product.id is null then raise exception 'A product in this order is unavailable.'; end if;
    if not exists (select 1 from public.seller_profiles sp where sp.id = v_product.seller_id and sp.verification_status = 'approved') then
      raise exception 'The supplier for this product is not approved.';
    end if;

    select * into v_rp from public.reseller_products
    where reseller_id = v_reseller.id and product_id = v_product.id and active
    for update;
    if v_rp.id is null then raise exception 'This product is not listed in the reseller store.'; end if;
    if v_product.stock < v_qty then raise exception 'Insufficient stock for %', v_product.name->>'en'; end if;

    select * into v_rule from public.fn_resolve_markup(v_product.id, v_product.seller_id, v_reseller.id);
    select coalesce(d.fixed_commission, 0), d.min_selling_price, d.max_selling_price
      into v_fixed, v_min, v_max
      from public.product_distribution_rules d where d.product_id = v_product.id;
    v_fixed := coalesce(v_fixed, 0);
    v_markup := round(v_product.base_price * coalesce(v_rule.percent, 0) / 100, 2);
    v_selling := v_rp.selling_price;
    if v_selling < v_product.base_price + v_markup + v_fixed then
      raise exception 'Selling price for % is below the reseller base price plus platform fee.', v_product.name->>'en';
    end if;
    if (v_min is not null and v_selling < v_min) or (v_max is not null and v_selling > v_max) then
      raise exception 'Selling price for % is outside the approved range.', v_product.name->>'en';
    end if;

    v_profit := round(v_selling - v_product.base_price - v_markup - v_fixed, 2);
    v_referral_amt := round(v_profit * coalesce(v_referral.rate, 0) / 100, 2);
    v_subtotal := v_subtotal + v_selling * v_qty;

    update public.products set stock = stock - v_qty, sold_count = sold_count + v_qty where id = v_product.id;
    update public.reseller_products set orders_count = orders_count + 1 where id = v_rp.id;

    v_seller_ids := array(select distinct unnest(v_seller_ids || v_product.seller_id));
  end loop;

  v_total := v_subtotal + v_delivery;

  insert into public.master_orders (
    customer_id, customer_name, customer_phone, customer_email, delivery_address,
    reseller_id, storefront_id, seller_ids, payment_mode, payment_status, status,
    subtotal, delivery_charge, total, idempotency_key, pricing_snapshot
  ) values (
    auth.uid(),
    coalesce(p_customer->>'name', 'Guest customer'),
    coalesce(p_customer->>'phone', ''),
    p_customer->>'email',
    jsonb_build_object('address', p_customer->>'address', 'city', p_customer->>'city', 'zone', v_zone),
    v_reseller.id, v_store.id, v_seller_ids,
    coalesce(p_payment_mode, v_settings.default_payment_mode),
    'cod_pending', 'pending', v_subtotal, v_delivery, v_total, p_idempotency_key,
    jsonb_build_object('markup_percent', v_settings.markup_percent, 'referral_rate', coalesce(v_referral.rate, 0))
  ) returning id, order_number into v_order, v_order_number;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((v_item->>'quantity')::integer, 1);
    select * into v_product from public.products where id = (v_item->>'product_id')::uuid;
    select * into v_rp from public.reseller_products where reseller_id = v_reseller.id and product_id = v_product.id;
    select * into v_rule from public.fn_resolve_markup(v_product.id, v_product.seller_id, v_reseller.id);
    select coalesce(d.fixed_commission, 0), d.min_selling_price, d.max_selling_price
      into v_fixed, v_min, v_max
      from public.product_distribution_rules d where d.product_id = v_product.id;
    v_fixed := coalesce(v_fixed, 0);
    v_markup := round(v_product.base_price * coalesce(v_rule.percent, 0) / 100, 2);
    v_selling := v_rp.selling_price;
    v_profit := round(v_selling - v_product.base_price - v_markup - v_fixed, 2);
    v_referral_amt := round(v_profit * coalesce(v_referral.rate, 0) / 100, 2);

    insert into public.order_items (
      master_order_id, product_id, seller_id, reseller_id, product_name, quantity,
      seller_cost, platform_markup, fixed_fee, reseller_base_price, selling_price, reseller_profit,
      referral_rate, referral_commission, markup_rule_id
    ) values (
      v_order, v_product.id, v_product.seller_id, v_reseller.id, v_product.name, v_qty,
      v_product.base_price, v_markup, v_fixed, v_product.base_price + v_markup, v_selling, v_profit,
      coalesce(v_referral.rate, 0), v_referral_amt, v_rule.rule_id
    ) returning id into v_item_id;

    insert into public.product_price_snapshots (
      order_item_id, product_id, seller_cost, platform_markup, fixed_fee, reseller_base_price,
      selling_price, reseller_profit, referral_rate, referral_commission, snapshot
    ) values (
      v_item_id, v_product.id, v_product.base_price, v_markup, v_fixed, v_product.base_price + v_markup,
      v_selling, v_profit, coalesce(v_referral.rate, 0), v_referral_amt,
      to_jsonb(v_product.*) - 'description'
    );
  end loop;

  insert into public.reseller_orders (master_order_id, reseller_id, storefront_id, customer_id, reseller_profit, referral_commission, status)
  select v_order, v_reseller.id, v_store.id, auth.uid(),
         coalesce(sum(reseller_profit * quantity), 0), coalesce(sum(referral_commission * quantity), 0), 'pending'
  from public.order_items where master_order_id = v_order;

  insert into public.courier_shipments (master_order_id, cod_amount) values (v_order, v_total);

  perform public.fn_track_order_event(v_order, auth.uid(), 'customer', 'order.placed',
    jsonb_build_object('total', v_total, 'store', v_store.slug));

  insert into public.notifications (user_id, type, title, body, data)
  select rp.user_id, 'order', 'New reseller order', 'Order ' || v_order_number || ' was placed from your store.', jsonb_build_object('order_id', v_order)
  from public.reseller_profiles rp where rp.id = v_reseller.id;

  insert into public.notifications (user_id, type, title, body, data)
  select sp.user_id, 'order', 'New order for your product', 'Order ' || v_order_number || ' needs stock confirmation.', jsonb_build_object('order_id', v_order)
  from public.seller_profiles sp where sp.id = any(v_seller_ids);

  insert into public.notifications (user_id, type, title, body, data)
  select ur.user_id, 'order', 'New master order', 'Order ' || v_order_number || ' placed via ' || v_store.name, jsonb_build_object('order_id', v_order)
  from public.user_roles ur where ur.role in ('super_admin', 'admin');

  return v_order;
end;
$$;

-- ---------------------------------------------------------------------------
-- Order lifecycle
-- ---------------------------------------------------------------------------
create or replace function public.fn_confirm_order(p_order uuid, p_decision text, p_note text default '')
returns void language plpgsql security definer set search_path = public as $$
declare
  v_order public.master_orders;
  v_seller boolean;
  v_reseller boolean;
  v_role app_role;
  v_admin boolean;
begin
  select * into v_order from public.master_orders where id = p_order for update;
  if v_order.id is null then raise exception 'Order not found.'; end if;
  v_admin := public.is_admin();
  v_seller := exists (select 1 from public.order_items where master_order_id = p_order and seller_id = public.current_seller_id());
  v_reseller := v_order.reseller_id = public.current_reseller_id();
  if not (v_admin or v_seller or v_reseller) then raise exception 'Not allowed.'; end if;
  if p_decision not in ('confirmed', 'rejected', 'cancellation_requested') then raise exception 'Invalid decision.'; end if;

  if p_decision = 'cancellation_requested' and not (v_admin or (v_reseller and (select allow_reseller_cancel from public.platform_settings where id))) then
    raise exception 'Cancellation requests are disabled.';
  end if;
  if p_decision = 'confirmed' and v_reseller and not (v_admin or v_seller)
     and not (select allow_reseller_confirm from public.platform_settings where id) then
    raise exception 'Reseller order confirmation is disabled.';
  end if;
  if v_order.status not in ('pending', 'confirmed') then raise exception 'Order can no longer be changed.'; end if;

  v_role := case when v_admin then 'admin' when v_seller then 'seller' else 'reseller' end;
  insert into public.order_confirmations (master_order_id, actor_id, actor_role, decision, note)
  values (p_order, auth.uid(), v_role, p_decision, coalesce(p_note, ''))
  on conflict (master_order_id, actor_role) do nothing;

  if p_decision = 'confirmed' then
    update public.master_orders set status = 'confirmed', confirmed_at = coalesce(confirmed_at, now()) where id = p_order and status = 'pending';
    update public.reseller_orders set status = 'confirmed' where master_order_id = p_order and status = 'pending';
  elsif p_decision = 'rejected' and v_admin then
    update public.master_orders set status = 'cancelled', cancelled_at = now() where id = p_order;
    update public.reseller_orders set status = 'cancelled' where master_order_id = p_order;
    update public.products p set stock = p.stock + oi.quantity
      from public.order_items oi where oi.master_order_id = p_order and oi.product_id = p.id;
  end if;

  perform public.fn_track_order_event(p_order, auth.uid(), v_role, 'order.' || p_decision, jsonb_build_object('note', p_note));

  insert into public.notifications (user_id, type, title, body, data)
  select rp.user_id, 'order', 'Order ' || p_decision, 'Order ' || v_order.order_number || ' — ' || p_decision, jsonb_build_object('order_id', p_order)
  from public.reseller_profiles rp where rp.id = v_order.reseller_id
  on conflict do nothing;
end;
$$;

create or replace function public.fn_advance_order(p_order uuid, p_status order_status, p_courier jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_order public.master_orders;
  v_role app_role;
  v_allowed boolean;
begin
  select * into v_order from public.master_orders where id = p_order for update;
  if v_order.id is null then raise exception 'Order not found.'; end if;
  v_role := case when public.is_admin() then 'admin' when exists (select 1 from public.order_items where master_order_id = p_order and seller_id = public.current_seller_id()) then 'seller' else null end;
  if v_role is null then raise exception 'Not allowed.'; end if;

  v_allowed := case v_order.status
    when 'pending' then p_status in ('confirmed', 'cancelled')
    when 'confirmed' then p_status in ('processing', 'cancelled')
    when 'processing' then p_status = 'ready_to_ship'
    when 'ready_to_ship' then p_status = 'shipped'
    when 'shipped' then p_status in ('delivered', 'returned')
    when 'delivered' then p_status = 'returned'
    else false end;
  if not v_allowed then raise exception 'Invalid transition from % to %.', v_order.status, p_status; end if;
  if p_status = 'shipped' and (coalesce(p_courier->>'courier_name', '') = '' or coalesce(p_courier->>'tracking_id', '') = '') then
    raise exception 'Courier name and tracking ID are required before shipping.';
  end if;

  update public.master_orders set
    status = p_status,
    cancelled_at = case when p_status = 'cancelled' then now() else cancelled_at end,
    delivered_at = case when p_status = 'delivered' then now() else delivered_at end
  where id = p_order;
  update public.reseller_orders set status = p_status where master_order_id = p_order;

  if p_status in ('cancelled', 'returned') then
    update public.products p set stock = p.stock + oi.quantity
      from public.order_items oi where oi.master_order_id = p_order and oi.product_id = p.id;
  end if;

  if p_status in ('shipped', 'delivered', 'returned') then
    insert into public.courier_shipments (master_order_id, courier_name, tracking_id, status, cod_amount)
    values (p_order, p_courier->>'courier_name', p_courier->>'tracking_id',
      case p_status when 'shipped' then 'in_transit'::courier_status when 'delivered' then 'delivered'::courier_status else 'returned'::courier_status end,
      v_order.total)
    on conflict (master_order_id) do update set
      courier_name = coalesce(excluded.courier_name, public.courier_shipments.courier_name),
      tracking_id = coalesce(excluded.tracking_id, public.courier_shipments.tracking_id),
      status = excluded.status;
  end if;

  perform public.fn_track_order_event(p_order, auth.uid(), v_role, 'order.' || p_status, p_courier);

  insert into public.notifications (user_id, type, title, body, data)
  select rp.user_id, 'order', 'Order ' || p_status, 'Order ' || v_order.order_number || ' is now ' || p_status || '.', jsonb_build_object('order_id', p_order)
  from public.reseller_profiles rp where rp.id = v_order.reseller_id;

  insert into public.notifications (user_id, type, title, body, data)
  select ur.user_id, 'order', 'Order ' || p_status, 'Order ' || v_order.order_number || ' is now ' || p_status || '.', jsonb_build_object('order_id', p_order)
  from public.user_roles ur where ur.role in ('super_admin', 'admin');
end;
$$;

-- ---------------------------------------------------------------------------
-- COD remittance: recognise cash, seller payable, markup, reseller profit, referral
-- ---------------------------------------------------------------------------
create or replace function public.fn_record_cod_remittance(p_order uuid, p_amount numeric, p_reference text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_order public.master_orders;
  v_lines jsonb := '[]'::jsonb;
  v_seller_cost numeric := 0;
  v_markup numeric := 0;
  v_fixed numeric := 0;
  v_profit numeric := 0;
  v_referral numeric := 0;
  v_ref record;
  v_entry uuid;
  v_ref_user uuid;
begin
  if not public.is_admin() then raise exception 'Admin only.'; end if;
  select * into v_order from public.master_orders where id = p_order for update;
  if v_order.id is null then raise exception 'Order not found.'; end if;
  if v_order.status <> 'delivered' then raise exception 'Only delivered orders can be reconciled.'; end if;
  if v_order.payment_status = 'paid' then raise exception 'Order is already paid.'; end if;
  if round(p_amount, 2) <> round(v_order.total, 2) then raise exception 'Remitted amount must match the order total.'; end if;

  select coalesce(sum(seller_cost * quantity), 0), coalesce(sum(platform_markup * quantity), 0),
         coalesce(sum(fixed_fee * quantity), 0),
         coalesce(sum(reseller_profit * quantity), 0), coalesce(sum(referral_commission * quantity), 0)
    into v_seller_cost, v_markup, v_fixed, v_profit, v_referral
  from public.order_items where master_order_id = p_order;

  v_lines := jsonb_build_array(
    jsonb_build_object('account', 'platform_cash', 'debit', p_amount, 'memo', 'COD remittance ' || p_reference),
    jsonb_build_object('account', 'customer_receipts', 'credit', p_amount, 'memo', 'COD collected'),
    jsonb_build_object('account', 'customer_receipts', 'debit', p_amount, 'memo', 'Allocate order ' || v_order.order_number),
    jsonb_build_object('account', 'courier_payable', 'credit', v_order.delivery_charge, 'memo', 'Delivery collected')
  );

  for v_ref in select seller_id, sp.user_id, sum(seller_cost * quantity) as amount
              from public.order_items oi join public.seller_profiles sp on sp.id = oi.seller_id
              where master_order_id = p_order group by seller_id, sp.user_id loop
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'account', 'seller_pending', 'party_role', 'seller', 'party_user_id', v_ref.user_id,
      'credit', v_ref.amount, 'memo', 'Seller payable'));
    insert into public.supplier_payables (seller_id, order_id, amount, status)
    values (v_ref.seller_id, p_order, v_ref.amount, 'pending')
    on conflict (seller_id, order_id) do nothing;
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

        insert into public.referral_commissions (
          referral_id, referrer_reseller_id, order_id, eligible_profit, rate, amount, status
        )
        select r.id, r.referrer_reseller_id, p_order, v_profit, s.referral_percent, v_referral, 'pending'
        from public.referrals r cross join public.platform_settings s
        where r.referred_reseller_id = v_order.reseller_id and r.status = 'active'
        on conflict (referral_id, order_id) do nothing;
      end if;
    end if;
  end if;

  v_entry := public.fn_post_journal('order:' || p_order || ':cod', 'cod_remittance', p_order, 'COD remittance', v_lines, auth.uid());

  update public.master_orders set payment_status = 'paid' where id = p_order;
  update public.courier_shipments set collected_amount = p_amount, remitted_amount = p_amount,
    remitted_at = now(), status = 'delivered' where master_order_id = p_order;
  update public.payment_events set processed_at = now()
    where order_id = p_order and provider = 'cod';

  perform public.fn_track_order_event(p_order, auth.uid(), 'admin', 'payment.cod_remitted', jsonb_build_object('reference', p_reference, 'amount', p_amount));

  insert into public.notifications (user_id, type, title, body, data)
  select rp.user_id, 'payment', 'COD payment recorded', 'Order ' || v_order.order_number || ' is paid.', jsonb_build_object('order_id', p_order)
  from public.reseller_profiles rp where rp.id = v_order.reseller_id;

  return v_entry;
end;
$$;

-- ---------------------------------------------------------------------------
-- Release pending earnings after the return window
-- ---------------------------------------------------------------------------
create or replace function public.fn_settle_order(p_order uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_order public.master_orders;
  v_lines jsonb := '[]'::jsonb;
  v_ref record;
  v_entry uuid;
begin
  if not public.is_admin() then raise exception 'Admin only.'; end if;
  select * into v_order from public.master_orders where id = p_order for update;
  if v_order.id is null then raise exception 'Order not found.'; end if;
  if v_order.status <> 'delivered' or v_order.payment_status <> 'paid' then
    raise exception 'Order must be delivered and paid before settlement.';
  end if;
  if v_order.settled_at is not null then raise exception 'Order already settled.'; end if;
  if v_order.delivered_at is not null and v_order.delivered_at + (select return_window_days || ' days' from public.platform_settings where id)::interval > now() then
    raise exception 'The return window has not closed yet.';
  end if;

  for v_ref in select sp.user_id, sum(oi.seller_cost * oi.quantity) as amount, sp.id
              from public.order_items oi join public.seller_profiles sp on sp.id = oi.seller_id
              where oi.master_order_id = p_order group by sp.user_id, sp.id loop
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object('account', 'seller_pending', 'party_role', 'seller', 'party_user_id', v_ref.user_id, 'debit', v_ref.amount),
      jsonb_build_object('account', 'seller_available', 'party_role', 'seller', 'party_user_id', v_ref.user_id, 'credit', v_ref.amount)
    );
    update public.supplier_payables set status = 'available', available_at = now()
      where seller_id = v_ref.id and order_id = p_order;
  end loop;

  if v_order.reseller_id is not null then
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object('account', 'reseller_pending', 'party_role', 'reseller',
        'party_user_id', (select user_id from public.reseller_profiles where id = v_order.reseller_id),
        'debit', (select round(sum(reseller_profit - referral_commission), 2) from public.order_items where master_order_id = p_order)),
      jsonb_build_object('account', 'reseller_available', 'party_role', 'reseller',
        'party_user_id', (select user_id from public.reseller_profiles where id = v_order.reseller_id),
        'credit', (select round(sum(reseller_profit - referral_commission), 2) from public.order_items where master_order_id = p_order))
    );
    update public.reseller_earnings set status = 'available', available_at = now()
      where reseller_id = v_order.reseller_id and order_id = p_order;

    for v_ref in select rc.referrer_reseller_id, rp.user_id, rc.amount, rc.id
                from public.referral_commissions rc
                join public.reseller_profiles rp on rp.id = rc.referrer_reseller_id
                where rc.order_id = p_order and rc.status = 'pending' loop
      v_lines := v_lines || jsonb_build_array(
        jsonb_build_object('account', 'referral_pending', 'party_role', 'reseller', 'party_user_id', v_ref.user_id, 'debit', v_ref.amount),
        jsonb_build_object('account', 'referral_available', 'party_role', 'reseller', 'party_user_id', v_ref.user_id, 'credit', v_ref.amount)
      );
      update public.referral_commissions set status = 'available' where id = v_ref.id;
    end loop;
  end if;

  if jsonb_array_length(v_lines) = 0 then raise exception 'Nothing to settle.'; end if;
  v_entry := public.fn_post_journal('order:' || p_order || ':settle', 'earning_release', p_order, 'Return window closed', v_lines, auth.uid());
  update public.master_orders set settled_at = now() where id = p_order;
  perform public.fn_track_order_event(p_order, auth.uid(), 'admin', 'order.settled', '{}'::jsonb);

  insert into public.notifications (user_id, type, title, body, data)
  select rp.user_id, 'payment', 'Earnings available', 'Order ' || v_order.order_number || ' settled. Your profit is now withdrawable.', jsonb_build_object('order_id', p_order)
  from public.reseller_profiles rp where rp.id = v_order.reseller_id;

  return v_entry;
end;
$$;

-- ---------------------------------------------------------------------------
-- Refund / reversal
-- ---------------------------------------------------------------------------
create or replace function public.fn_refund_order(p_order uuid, p_reason text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_order public.master_orders;
  v_entry uuid;
  v_lines jsonb;
begin
  if not public.is_admin() then raise exception 'Admin only.'; end if;
  select * into v_order from public.master_orders where id = p_order for update;
  if v_order.id is null then raise exception 'Order not found.'; end if;
  if v_order.payment_status = 'refunded' then raise exception 'Order already refunded.'; end if;
  if v_order.payment_status <> 'paid' then raise exception 'Only paid orders can be refunded.'; end if;

  select jsonb_agg(jsonb_build_object(
    'account', a.code,
    'party_role', l.party_role,
    'party_user_id', l.party_user_id,
    'debit', l.credit,
    'credit', l.debit,
    'memo', 'Reversal: ' || coalesce(p_reason, 'refund')
  )) into v_lines
  from public.journal_lines l
  join public.journal_entries e on e.id = l.entry_id
  join public.financial_accounts a on a.id = l.account_id
  where e.order_id = p_order and e.entry_type <> 'refund_reversal';

  if v_lines is null then raise exception 'No ledger entry to reverse.'; end if;
  v_entry := public.fn_post_journal('order:' || p_order || ':refund', 'refund_reversal', p_order, coalesce(p_reason, 'Refund'), v_lines, auth.uid());

  if v_order.status <> 'returned' then
    update public.products p set stock = p.stock + oi.quantity
      from public.order_items oi where oi.master_order_id = p_order and oi.product_id = p.id;
  end if;
  update public.master_orders set status = 'refunded', payment_status = 'refunded' where id = p_order;
  update public.reseller_orders set status = 'refunded' where master_order_id = p_order;
  update public.reseller_earnings set status = 'reversed' where order_id = p_order;
  update public.supplier_payables set status = 'reversed' where order_id = p_order;
  update public.referral_commissions set status = 'reversed' where order_id = p_order;
  perform public.fn_track_order_event(p_order, auth.uid(), 'admin', 'order.refunded', jsonb_build_object('reason', p_reason));
  return v_entry;
end;
$$;

-- ---------------------------------------------------------------------------
-- Wallet withdrawals
-- ---------------------------------------------------------------------------
create or replace function public.fn_request_withdrawal(p_amount numeric, p_method text, p_account_reference text default '')
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_role app_role;
  v_settings public.platform_settings;
  v_balance numeric := 0;
  v_remaining numeric;
  v_line jsonb := '[]'::jsonb;
  v_breakdown jsonb := '{}'::jsonb;
  v_take numeric;
  v_ref record;
  v_id uuid;
  v_entry uuid;
begin
  select role into v_role from public.user_roles where user_id = auth.uid() and role in ('seller', 'reseller') limit 1;
  if v_role is null then raise exception 'Only sellers and resellers can withdraw.'; end if;
  select * into v_settings from public.platform_settings where id;
  if p_amount <= 0 or p_amount < v_settings.min_withdrawal then raise exception 'Minimum withdrawal is %.', v_settings.min_withdrawal; end if;

  select coalesce(sum(l.credit - l.debit), 0) into v_balance
  from public.journal_lines l join public.financial_accounts a on a.id = l.account_id
  where l.party_user_id = auth.uid()
    and ((v_role = 'seller' and a.code = 'seller_available')
      or (v_role = 'reseller' and a.code in ('reseller_available', 'referral_available')));
  if v_balance < p_amount then raise exception 'Insufficient available balance.'; end if;

  insert into public.withdrawals (user_id, role, amount, method, account_reference)
  values (auth.uid(), v_role, p_amount, p_method, p_account_reference) returning id into v_id;

  v_remaining := p_amount;
  for v_ref in
    select a.code, sum(l.credit - l.debit) as balance
    from public.journal_lines l join public.financial_accounts a on a.id = l.account_id
    where l.party_user_id = auth.uid()
      and ((v_role = 'seller' and a.code = 'seller_available')
        or (v_role = 'reseller' and a.code in ('reseller_available', 'referral_available')))
    group by a.code
    having sum(l.credit - l.debit) > 0
    order by (a.code = 'referral_available') asc
  loop
    exit when v_remaining <= 0;
    v_take := least(v_ref.balance, v_remaining);
    v_line := v_line || jsonb_build_array(jsonb_build_object(
      'account', v_ref.code, 'party_role', v_role, 'party_user_id', auth.uid(), 'debit', v_take));
    v_breakdown := jsonb_set(v_breakdown, array[v_ref.code], to_jsonb(v_take));
    v_remaining := round(v_remaining - v_take, 2);
  end loop;

  v_line := v_line || jsonb_build_array(jsonb_build_object(
    'account', 'withholding_reserved', 'party_role', v_role, 'party_user_id', auth.uid(), 'credit', p_amount));

  v_entry := public.fn_post_journal('withdrawal:' || v_id || ':reserve', 'withdrawal_reserve', null, 'Withdrawal reserved', v_line, auth.uid());
  update public.withdrawals set journal_entry_id = v_entry, breakdown = v_breakdown where id = v_id;

  insert into public.notifications (user_id, type, title, body, data)
  select ur.user_id, 'withdrawal', 'Withdrawal requested', 'A withdrawal of ' || p_amount || ' BDT is waiting for review.', jsonb_build_object('withdrawal_id', v_id)
  from public.user_roles ur where ur.role in ('super_admin', 'admin');

  return v_id;
end;
$$;

create or replace function public.fn_decide_withdrawal(p_withdrawal uuid, p_approved boolean, p_reason text default '', p_reference text default '')
returns void language plpgsql security definer set search_path = public as $$
declare
  v_w public.withdrawals;
  v_entry uuid;
  v_line jsonb := '[]'::jsonb;
  v_key text;
begin
  if not public.is_admin() then raise exception 'Admin only.'; end if;
  select * into v_w from public.withdrawals where id = p_withdrawal for update;
  if v_w.id is null or v_w.status <> 'pending' then raise exception 'Withdrawal is not pending.'; end if;

  if p_approved then
    v_entry := public.fn_post_journal('withdrawal:' || v_w.id || ':pay', 'withdrawal_paid', null, 'Withdrawal paid', jsonb_build_array(
      jsonb_build_object('account', 'withholding_reserved', 'party_role', v_w.role, 'party_user_id', v_w.user_id, 'debit', v_w.amount),
      jsonb_build_object('account', 'platform_cash', 'credit', v_w.amount, 'memo', coalesce(p_reference, ''))
    ), auth.uid());
    update public.withdrawals set status = 'paid', reviewed_by = auth.uid(), reviewed_at = now(),
      paid_reference = p_reference, journal_entry_id = v_entry where id = v_w.id;
  else
    -- Restore the exact source accounts that were reserved.
    select jsonb_agg(jsonb_build_object(
      'account', key, 'party_role', v_w.role, 'party_user_id', v_w.user_id, 'credit', (value)::numeric
    )) into v_line from jsonb_each_text(v_w.breakdown);
    v_entry := public.fn_post_journal('withdrawal:' || v_w.id || ':reject', 'withdrawal_rejected', null, coalesce(p_reason, 'Rejected'), 
      v_line || jsonb_build_array(jsonb_build_object('account', 'withholding_reserved', 'party_role', v_w.role, 'party_user_id', v_w.user_id, 'debit', v_w.amount)), auth.uid());
    update public.withdrawals set status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now(),
      rejection_reason = p_reason, journal_entry_id = v_entry where id = v_w.id;
  end if;

  insert into public.notifications (user_id, type, title, body, data)
  values (v_w.user_id, 'withdrawal', case when p_approved then 'Withdrawal approved' else 'Withdrawal rejected' end,
    case when p_approved then 'Your withdrawal was approved.' else coalesce(p_reason, 'Your withdrawal was rejected.') end,
    jsonb_build_object('withdrawal_id', v_w.id));
end;
$$;

-- ---------------------------------------------------------------------------
-- Subscription activation (manual verification or verified gateway webhook)
-- ---------------------------------------------------------------------------
create or replace function public.fn_activate_subscription(
  p_user uuid, p_plan uuid, p_cycle billing_cycle, p_price numeric, p_reference text, p_days integer default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_sub uuid;
  v_days integer;
  v_plan public.subscription_plans;
begin
  if not public.is_admin() then raise exception 'Admin only.'; end if;
  select * into v_plan from public.subscription_plans where id = p_plan and active and not archived;
  if v_plan.id is null then raise exception 'Plan is unavailable.'; end if;
  v_days := coalesce(p_days, case when p_cycle = 'yearly' then 365 else 30 end);

  update public.subscriptions set status = 'expired', updated_at = now()
    where user_id = p_user and status in ('active', 'trialing', 'past_due', 'pending_payment');

  insert into public.subscriptions (user_id, role, plan_id, status, billing_cycle, price_snapshot, started_at, current_period_end)
  values (p_user, v_plan.audience, p_plan, 'active', p_cycle, p_price, now(), now() + (v_days || ' days')::interval)
  returning id into v_sub;

  insert into public.subscription_invoices (subscription_id, amount, status, gateway, gateway_reference, period_start, period_end, paid_at)
  values (v_sub, p_price, 'paid', 'manual', p_reference, now(), now() + (v_days || ' days')::interval, now());

  if p_price > 0 then
    perform public.fn_post_journal('subscription:' || v_sub, 'subscription_payment', null, 'Subscription payment', jsonb_build_array(
      jsonb_build_object('account', 'platform_cash', 'debit', p_price),
      jsonb_build_object('account', 'subscription_revenue', 'credit', p_price)
    ), auth.uid());
  end if;

  update public.reseller_profiles set plan_id = p_plan where user_id = p_user;
  update public.seller_profiles set plan_id = p_plan where user_id = p_user;

  insert into public.notifications (user_id, type, title, body, data)
  values (p_user, 'subscription', 'Subscription active', v_plan.name || ' is now active.', jsonb_build_object('subscription_id', v_sub));

  return v_sub;
end;
$$;

-- ---------------------------------------------------------------------------
-- Gateway webhook (signature must be verified before calling)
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
  v_profit numeric := 0;
  v_referral numeric := 0;
begin
  insert into public.payment_events (provider, provider_event_id, order_id, amount, status, signature_verified, payload)
  values (p_provider, p_event_id, p_order, p_amount, p_status, p_signature_verified, coalesce(p_payload, '{}'::jsonb))
  on conflict (provider, provider_event_id) do nothing
  returning * into v_row;

  if v_row.id is null then return false; end if; -- duplicate webhook ignored
  if not p_signature_verified then
    update public.payment_events set processed_at = now() where id = v_row.id;
    return false;
  end if;
  if p_status <> 'paid' then
    update public.payment_events set processed_at = now() where id = v_row.id;
    return false;
  end if;

  if exists (select 1 from public.master_orders where id = p_order and payment_status = 'paid') then
    update public.payment_events set processed_at = now() where id = v_row.id;
    return false;
  end if;

  select * into v_order from public.master_orders where id = p_order;
  if v_order.id is null then raise exception 'Order not found.'; end if;
  if round(p_amount, 2) <> round(v_order.total, 2) then raise exception 'Payment amount does not match the order total.'; end if;
  select * into v_settings from public.platform_settings where id;
  v_fee := round(p_amount * v_settings.gateway_fee_percent / 100, 2);

  select coalesce(sum(platform_markup * quantity), 0), coalesce(sum(reseller_profit * quantity), 0),
         coalesce(sum(referral_commission * quantity), 0)
    into v_markup, v_profit, v_referral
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
        select r.id, r.referrer_reseller_id, p_order, v_profit, s.referral_percent, v_referral, 'pending'
        from public.referrals r cross join public.platform_settings s
        where r.referred_reseller_id = v_order.reseller_id and r.status = 'active'
        on conflict (referral_id, order_id) do nothing;
      end if;
    end if;
  end if;

  perform public.fn_post_journal('payment:' || p_provider || ':' || p_event_id, 'payment_collected', p_order, 'Verified gateway collection', v_lines, null);

  update public.master_orders set payment_status = 'paid' where id = p_order;
  perform public.fn_track_order_event(p_order, null, 'customer', 'payment.' || p_provider || '.verified', jsonb_build_object('event_id', p_event_id));
  update public.payment_events set processed_at = now() where id = v_row.id;
  return true;
end;
$$;

create or replace function public.fn_reconcile_courier(
  p_shipment uuid, p_report_ref text, p_collected numeric, p_remitted numeric, p_fees numeric
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if not public.is_admin() then raise exception 'Admin only.'; end if;
  insert into public.courier_reconciliations (
    shipment_id, courier_report_reference, collected_amount, remitted_amount, fees, difference, status, reconciled_by
  ) values (p_shipment, p_report_ref, p_collected, p_remitted, p_fees, round(p_collected - p_remitted - p_fees, 2),
    case when round(p_collected - p_remitted - p_fees, 2) = 0 then 'matched' else 'disputed' end, auth.uid())
  on conflict (shipment_id, courier_report_reference) do update set reconciled_by = auth.uid()
  returning id into v_id;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Registration RPCs (authenticated, after Supabase Auth sign-up)
-- ---------------------------------------------------------------------------
create or replace function public.fn_register_seller(p_business_name text, p_address text default '', p_city text default '')
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required.'; end if;
  insert into public.seller_profiles (user_id, business_name, business_address, city)
  values (auth.uid(), p_business_name, p_address, p_city)
  on conflict (user_id) do update set business_name = excluded.business_name, business_address = excluded.business_address, city = excluded.city
  returning id into v_id;
  insert into public.user_roles (user_id, role) values (auth.uid(), 'seller') on conflict do nothing;
  return v_id;
end;
$$;

create or replace function public.fn_register_reseller(
  p_full_name text, p_store_name text, p_slug text, p_phone text default '', p_address text default '',
  p_plan uuid default null, p_referral_code text default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_reseller uuid;
  v_store uuid;
  v_plan public.subscription_plans;
  v_referrer public.reseller_profiles;
  v_code text;
  v_ref_code public.referral_codes;
begin
  if auth.uid() is null then raise exception 'Authentication required.'; end if;
  if p_slug !~ '^[a-z0-9][a-z0-9-]{2,62}$' then raise exception 'Invalid store slug.'; end if;
  v_code := upper(substr(encode(gen_random_bytes(5), 'hex'), 1, 7));

  insert into public.reseller_profiles (user_id, full_name, phone, business_address, store_name, referral_code, plan_id, verification_status)
  values (auth.uid(), p_full_name, p_phone, p_address, p_store_name, v_code, p_plan, 'pending')
  on conflict (user_id) do update set full_name = excluded.full_name, store_name = excluded.store_name
  returning id into v_reseller;

  insert into public.reseller_stores (reseller_id, name, slug, tagline)
  values (v_reseller, p_store_name, p_slug, 'Curated by ' || p_full_name)
  on conflict (reseller_id) do update set name = excluded.name
  returning id into v_store;

  insert into public.referral_codes (reseller_id, code) values (v_reseller, v_code) on conflict (reseller_id) do nothing;

  if nullif(p_referral_code, '') is not null then
    select * into v_ref_code from public.referral_codes where code = upper(p_referral_code) and active;
    select * into v_referrer from public.reseller_profiles where id = v_ref_code.reseller_id;
    if v_referrer.id is not null and v_referrer.id <> v_reseller then
      insert into public.referrals (referrer_reseller_id, referred_reseller_id, referral_code_id)
      values (v_referrer.id, v_reseller, v_ref_code.id) on conflict (referred_reseller_id) do nothing;
    end if;
  end if;

  insert into public.user_roles (user_id, role) values (auth.uid(), 'reseller') on conflict do nothing;

  if p_plan is not null then
    select * into v_plan from public.subscription_plans where id = p_plan and active;
    if v_plan.id is not null then
      insert into public.subscriptions (user_id, role, plan_id, status, billing_cycle, price_snapshot)
      values (auth.uid(), 'reseller', p_plan, case when v_plan.monthly_price = 0 then 'active'::subscription_status else 'pending_payment'::subscription_status end,
        'monthly', v_plan.monthly_price);
    end if;
  end if;

  insert into public.notifications (user_id, type, title, body, data)
  select ur.user_id, 'approval', 'New reseller application', p_store_name || ' is waiting for approval.', jsonb_build_object('reseller_id', v_reseller)
  from public.user_roles ur where ur.role in ('super_admin', 'admin');

  return v_reseller;
end;
$$;

create or replace function public.fn_review_seller(p_seller uuid, p_status verification_status)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin only.'; end if;
  update public.seller_profiles set verification_status = p_status, approved_by = auth.uid(),
    approved_at = case when p_status = 'approved' then now() else approved_at end where id = p_seller;
  insert into public.audit_logs (actor_id, actor_role, action, entity, entity_id, after_state)
  values (auth.uid(), 'admin', 'seller.' || p_status, 'seller_profiles', p_seller::text, jsonb_build_object('status', p_status));
end;
$$;

create or replace function public.fn_review_reseller(p_reseller uuid, p_status verification_status)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin only.'; end if;
  update public.reseller_profiles set verification_status = p_status, approved_by = auth.uid(),
    approved_at = case when p_status = 'approved' then now() else approved_at end where id = p_reseller;
  if p_status = 'approved' then
    update public.reseller_stores set published = true where reseller_id = p_reseller;
  end if;
  insert into public.audit_logs (actor_id, actor_role, action, entity, entity_id, after_state)
  values (auth.uid(), 'admin', 'reseller.' || p_status, 'reseller_profiles', p_reseller::text, jsonb_build_object('status', p_status));
end;
$$;

-- Grants: order placement is intentionally callable by guests.
grant execute on function public.fn_place_order(text, jsonb, jsonb, text, settlement_mode) to anon, authenticated;
grant execute on function public.fn_register_seller(text, text, text) to authenticated;
grant execute on function public.fn_register_reseller(text, text, text, text, text, uuid, text) to authenticated;
grant execute on function public.fn_confirm_order(uuid, text, text) to authenticated;
grant execute on function public.fn_advance_order(uuid, order_status, jsonb) to authenticated;
grant execute on function public.fn_my_wallet() to authenticated;
grant execute on function public.fn_request_withdrawal(numeric, text, text) to authenticated;

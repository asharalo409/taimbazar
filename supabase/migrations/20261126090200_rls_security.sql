-- Bazario Marketplace SaaS — row level security & tenant isolation
-- Every tenant table is default-deny. Public storefront reads go through the
-- narrow views at the bottom; private dashboards stay owner/admin only.

do $$
declare t text;
begin
  foreach t in array array[
    'profiles','user_roles','seller_profiles','reseller_profiles','platform_settings',
    'subscription_plans','plan_features','subscriptions','subscription_invoices',
    'referral_codes','referrals','referral_commissions','platform_markup_rules',
    'products','product_distribution_rules','reseller_stores','reseller_products',
    'reseller_product_links','custom_domains','themes','landing_pages','landing_page_blocks',
    'advertisements','ad_campaigns','ad_events','training_courses','training_lessons',
    'lesson_progress','support_tickets','support_messages','notifications','customer_addresses',
    'master_orders','reseller_orders','order_items','product_price_snapshots','order_activity_logs',
    'order_confirmations','courier_shipments','reseller_earnings','supplier_payables',
    'financial_accounts','journal_entries','journal_lines','withdrawals','payment_events',
    'courier_reconciliations','audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
  end loop;
end $$;

-- Identity ------------------------------------------------------------------
create policy profiles_self_read on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy profiles_self_update on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_admin on public.profiles for all
  using (public.is_admin()) with check (public.is_admin());

create policy roles_self_read on public.user_roles for select
  using (user_id = auth.uid() or public.is_admin());
create policy roles_super_admin on public.user_roles for all
  using (public.is_super_admin()) with check (public.is_super_admin());

create policy seller_self_read on public.seller_profiles for select
  using (user_id = auth.uid() or public.is_admin());
create policy seller_admin on public.seller_profiles for all
  using (public.is_admin()) with check (public.is_admin());

create policy reseller_self_read on public.reseller_profiles for select
  using (user_id = auth.uid() or public.is_admin());
create policy reseller_admin on public.reseller_profiles for all
  using (public.is_admin()) with check (public.is_admin());

-- Configuration -------------------------------------------------------------
create policy settings_read on public.platform_settings for select
  using (true);
create policy settings_super_admin on public.platform_settings for all
  using (public.is_super_admin()) with check (public.is_super_admin());

create policy plans_public_read on public.subscription_plans for select
  using (active and not archived);
create policy plans_admin on public.subscription_plans for all
  using (public.is_admin()) with check (public.is_admin());

create policy features_public_read on public.plan_features for select using (true);
create policy features_admin on public.plan_features for all
  using (public.is_admin()) with check (public.is_admin());

create policy subscriptions_self_read on public.subscriptions for select
  using (user_id = auth.uid() or public.is_admin());
create policy subscription_admin_write on public.subscriptions for all
  using (public.is_admin()) with check (public.is_admin());

create policy invoices_self_read on public.subscription_invoices for select
  using (exists (select 1 from public.subscriptions s where s.id = subscription_id and (s.user_id = auth.uid() or public.is_admin())));
create policy invoices_admin_write on public.subscription_invoices for all
  using (public.is_admin()) with check (public.is_admin());

-- Referrals -----------------------------------------------------------------
create policy referral_codes_owner_read on public.referral_codes for select
  using (reseller_id = public.current_reseller_id() or public.is_admin());
create policy referral_codes_admin on public.referral_codes for all
  using (public.is_admin()) with check (public.is_admin());

create policy referrals_owner_read on public.referrals for select
  using (referrer_reseller_id = public.current_reseller_id()
      or referred_reseller_id = public.current_reseller_id()
      or public.is_admin());
create policy referrals_admin on public.referrals for all
  using (public.is_admin()) with check (public.is_admin());

create policy commissions_owner_read on public.referral_commissions for select
  using (referrer_reseller_id = public.current_reseller_id() or public.is_admin());
create policy commissions_admin on public.referral_commissions for all
  using (public.is_admin()) with check (public.is_admin());

create policy markup_admin_only on public.platform_markup_rules for all
  using (public.is_admin()) with check (public.is_admin());

-- Catalogue -----------------------------------------------------------------
create policy products_public_read on public.products for select
  using (
    (active and public.fn_seller_approved(seller_id))
    or seller_id = public.current_seller_id() or public.is_admin()
  );
create policy products_seller_write on public.products for insert
  with check (seller_id = public.current_seller_id() and public.user_has_role('seller'));
create policy products_seller_update on public.products for update
  using (seller_id = public.current_seller_id()) with check (seller_id = public.current_seller_id());
create policy products_seller_delete on public.products for delete
  using (seller_id = public.current_seller_id());
create policy products_admin on public.products for all
  using (public.is_admin()) with check (public.is_admin());

create policy distribution_public_read on public.product_distribution_rules for select
  using (public.is_admin()
    or exists (select 1 from public.products p join public.seller_profiles s on s.id = p.seller_id
      where p.id = product_id and p.seller_id = public.current_seller_id())
    or exists (select 1 from public.products p
      where p.id = product_id and p.active and p.resale_enabled and public.fn_seller_approved(p.seller_id)));
create policy distribution_seller_write on public.product_distribution_rules for all
  using (exists (select 1 from public.products p where p.id = product_id and p.seller_id = public.current_seller_id()))
  with check (exists (select 1 from public.products p where p.id = product_id and p.seller_id = public.current_seller_id()));
create policy distribution_admin on public.product_distribution_rules for all
  using (public.is_admin()) with check (public.is_admin());

-- Reseller tenancy ----------------------------------------------------------
create policy stores_owner on public.reseller_stores for all
  using (reseller_id = public.current_reseller_id() or public.is_admin())
  with check (reseller_id = public.current_reseller_id() or public.is_admin());
create policy reseller_products_owner on public.reseller_products for all
  using (reseller_id = public.current_reseller_id() or public.is_admin())
  with check (reseller_id = public.current_reseller_id() or public.is_admin());
create policy links_owner on public.reseller_product_links for all
  using (reseller_id = public.current_reseller_id() or public.is_admin())
  with check (reseller_id = public.current_reseller_id() or public.is_admin());
create policy domains_owner on public.custom_domains for all
  using (reseller_id = public.current_reseller_id() or public.is_admin())
  with check (reseller_id = public.current_reseller_id() or public.is_admin());

create policy themes_public_read on public.themes for select
  using ((published and active) or public.is_admin());
create policy themes_admin on public.themes for all
  using (public.is_admin()) with check (public.is_admin());

create policy pages_owner on public.landing_pages for all
  using (reseller_id = public.current_reseller_id() or public.is_admin())
  with check (reseller_id = public.current_reseller_id() or public.is_admin());
create policy pages_public_read on public.landing_pages for select using (published);

create policy blocks_owner on public.landing_page_blocks for all
  using (exists (select 1 from public.landing_pages p where p.id = page_id
    and (p.reseller_id = public.current_reseller_id() or public.is_admin())))
  with check (exists (select 1 from public.landing_pages p where p.id = page_id
    and (p.reseller_id = public.current_reseller_id() or public.is_admin())));
create policy blocks_public_read on public.landing_page_blocks for select
  using (exists (select 1 from public.landing_pages p where p.id = page_id and p.published));

-- Advertising ---------------------------------------------------------------
create policy ads_public_read on public.advertisements for select
  using ((status = 'active' and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now()))
    or reseller_id = public.current_reseller_id() or public.is_admin());
create policy ads_owner_insert on public.advertisements for insert
  with check (reseller_id = public.current_reseller_id() and status in ('draft', 'pending')
    and exists (select 1 from public.subscription_plans p join public.subscriptions s on s.plan_id = p.id
      where s.user_id = auth.uid() and s.status in ('active', 'trialing') and p.ads_enabled));
create policy ads_owner_update on public.advertisements for update
  using (reseller_id = public.current_reseller_id())
  with check (reseller_id = public.current_reseller_id() and status in ('draft', 'pending', 'paused'));
create policy ads_owner_delete on public.advertisements for delete
  using (reseller_id = public.current_reseller_id() and status in ('draft', 'pending'));
create policy ads_admin on public.advertisements for all
  using (public.is_admin()) with check (public.is_admin());

create policy campaigns_owner on public.ad_campaigns for all
  using (reseller_id = public.current_reseller_id() or public.is_admin())
  with check (reseller_id = public.current_reseller_id() or public.is_admin());
create policy campaigns_public_read on public.ad_campaigns for select using (true);

create policy ad_events_public_write on public.ad_events for insert
  with check (exists (select 1 from public.advertisements a where a.id = advertisement_id and a.status = 'active'));
create policy ad_events_owner_read on public.ad_events for select
  using (exists (select 1 from public.advertisements a where a.id = advertisement_id
    and (a.reseller_id = public.current_reseller_id() or public.is_admin())));

-- Training ------------------------------------------------------------------
create or replace function public.fn_has_training_access(p_level access_level)
returns boolean language sql stable security definer set search_path = public as $$
  select p_level = 'free' or exists (
    select 1 from public.subscriptions s
    join public.subscription_plans p on p.id = s.plan_id
    where s.user_id = auth.uid() and s.status in ('active', 'trialing') and p.training_level >= p_level
  );
$$;

create policy courses_read on public.training_courses for select
  using (published and public.fn_has_training_access(access_level));
create policy courses_admin on public.training_courses for all
  using (public.is_admin()) with check (public.is_admin());

create policy lessons_read on public.training_lessons for select
  using (published and public.fn_has_training_access(access_level));
create policy lessons_admin on public.training_lessons for all
  using (public.is_admin()) with check (public.is_admin());

create policy progress_owner on public.lesson_progress for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Support -------------------------------------------------------------------
create policy tickets_owner_read on public.support_tickets for select
  using (user_id = auth.uid() or assigned_to = auth.uid() or public.is_admin());
create policy tickets_owner_insert on public.support_tickets for insert
  with check (user_id = auth.uid());
create policy tickets_owner_update on public.support_tickets for update
  using (user_id = auth.uid() or assigned_to = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or assigned_to = auth.uid() or public.is_admin());
create policy tickets_admin on public.support_tickets for all
  using (public.is_admin()) with check (public.is_admin());

create policy messages_participant_read on public.support_messages for select
  using ((not internal_note and exists (select 1 from public.support_tickets t where t.id = ticket_id and (t.user_id = auth.uid() or t.assigned_to = auth.uid())))
    or public.is_admin());
create policy messages_participant_insert on public.support_messages for insert
  with check (sender_id = auth.uid() and exists (
    select 1 from public.support_tickets t where t.id = ticket_id
      and (t.user_id = auth.uid() or t.assigned_to = auth.uid() or public.is_admin())));

create policy notifications_owner_read on public.notifications for select using (user_id = auth.uid());
create policy notifications_owner_update on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_admin on public.notifications for all
  using (public.is_admin()) with check (public.is_admin());

create policy addresses_owner on public.customer_addresses for all
  using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

-- Orders (writes only through RPCs) -----------------------------------------
create policy orders_visible on public.master_orders for select using (public.can_view_order(id));
create policy orders_admin on public.master_orders for all
  using (public.is_admin()) with check (public.is_admin());

create policy reseller_orders_visible on public.reseller_orders for select
  using (reseller_id = public.current_reseller_id() or public.is_admin());
create policy reseller_orders_admin on public.reseller_orders for all
  using (public.is_admin()) with check (public.is_admin());

create policy order_items_visible on public.order_items for select using (public.can_view_order(master_order_id));
create policy order_items_admin on public.order_items for all
  using (public.is_admin()) with check (public.is_admin());

create policy snapshots_visible on public.product_price_snapshots for select
  using (exists (select 1 from public.order_items i where i.id = order_item_id and public.can_view_order(i.master_order_id)));
create policy snapshots_admin on public.product_price_snapshots for all
  using (public.is_admin()) with check (public.is_admin());

create policy activity_visible on public.order_activity_logs for select using (public.can_view_order(master_order_id));
create policy confirmations_visible on public.order_confirmations for select using (public.can_view_order(master_order_id));
create policy confirmations_admin on public.order_confirmations for all
  using (public.is_admin()) with check (public.is_admin());
create policy courier_visible on public.courier_shipments for select
  using (exists (select 1 from public.master_orders o where o.id = master_order_id and public.can_view_order(o.id)));
create policy courier_admin on public.courier_shipments for all
  using (public.is_admin()) with check (public.is_admin());

create policy earnings_owner_read on public.reseller_earnings for select
  using (reseller_id = public.current_reseller_id() or public.is_admin());
create policy earnings_admin on public.reseller_earnings for all
  using (public.is_admin()) with check (public.is_admin());
create policy payables_owner_read on public.supplier_payables for select
  using (seller_id = public.current_seller_id() or public.is_admin());
create policy payables_admin on public.supplier_payables for all
  using (public.is_admin()) with check (public.is_admin());

-- Finance (admin read only; writes via SECURITY DEFINER functions) ----------
create policy accounts_admin_read on public.financial_accounts for select using (public.is_admin());
create policy accounts_admin_write on public.financial_accounts for all using (public.is_admin()) with check (public.is_admin());
create policy entries_admin_read on public.journal_entries for select using (public.is_admin());
create policy lines_admin_read on public.journal_lines for select using (public.is_admin());
create policy withdrawals_owner_read on public.withdrawals for select
  using (user_id = auth.uid() or public.is_admin());
create policy withdrawals_admin on public.withdrawals for all
  using (public.is_admin()) with check (public.is_admin());
create policy payments_admin on public.payment_events for all
  using (public.is_admin()) with check (public.is_admin());
create policy reconciliation_admin on public.courier_reconciliations for all
  using (public.is_admin()) with check (public.is_admin());
create policy audit_admin on public.audit_logs for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Public projections + grants
-- ---------------------------------------------------------------------------
create or replace view public.public_store_products as
  select rp.id, rp.store_id, rp.selling_price, rp.product_id, rp.orders_count,
         p.name, p.description, p.image, p.category, p.stock, p.rating, p.review_count,
         p.resale_enabled, st.slug
  from public.reseller_products rp
  join public.reseller_stores st on st.id = rp.store_id
  join public.reseller_profiles r on r.id = st.reseller_id
  join public.products p on p.id = rp.product_id
  where rp.active and public.fn_store_public(st.id)
    and p.active and p.resale_enabled and public.fn_seller_approved(p.seller_id);

create or replace view public.public_landing_pages as
  select p.id, p.store_id, p.title, p.slug, p.template, p.seo, p.published_at, st.slug as store_slug
  from public.landing_pages p join public.reseller_stores st on st.id = p.store_id
  where p.published;

create or replace view public.public_landing_blocks as
  select b.id, b.page_id, b.block_type, b.position, b.content
  from public.landing_page_blocks b
  join public.landing_pages p on p.id = b.page_id
  where p.published;

create or replace view public.public_active_ads as
  select a.id, a.reseller_id, a.title, a.image_url, a.target_url, a.placement, a.starts_at, a.ends_at
  from public.advertisements a
  where a.status = 'active' and (a.starts_at is null or a.starts_at <= now()) and (a.ends_at is null or a.ends_at >= now());

grant select on public.public_sellers, public.public_stores, public.public_store_products,
  public.public_landing_pages, public.public_landing_blocks, public.public_active_ads
  to anon, authenticated;

revoke all on public.ledger_account_balances from anon, authenticated;
revoke all on public.financial_ledger from anon, authenticated;

-- Internal accounting functions must never be callable from a client session.
revoke all on function public.fn_post_journal(text, text, uuid, text, jsonb, uuid) from public, anon, authenticated;
revoke all on function public.fn_record_cod_remittance(uuid, numeric, text) from public, anon, authenticated;
revoke all on function public.fn_settle_order(uuid) from public, anon, authenticated;
revoke all on function public.fn_refund_order(uuid, text) from public, anon, authenticated;
revoke all on function public.fn_decide_withdrawal(uuid, boolean, text, text) from public, anon, authenticated;
revoke all on function public.fn_activate_subscription(uuid, uuid, billing_cycle, numeric, text, integer) from public, anon, authenticated;
revoke all on function public.fn_process_payment_event(text, text, uuid, numeric, text, boolean, jsonb) from public, anon, authenticated;
revoke all on function public.fn_reconcile_courier(uuid, text, numeric, numeric, numeric) from public, anon, authenticated;
revoke all on function public.fn_review_seller(uuid, verification_status) from public, anon, authenticated;
revoke all on function public.fn_review_reseller(uuid, verification_status) from public, anon, authenticated;
revoke all on function public.fn_resolve_markup(uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.fn_referral_context(uuid) from public, anon, authenticated;
revoke all on function public.fn_track_order_event(uuid, uuid, app_role, text, jsonb) from public, anon, authenticated;

grant execute on function public.fn_confirm_order(uuid, text, text) to authenticated;
grant execute on function public.fn_advance_order(uuid, order_status, jsonb) to authenticated;
grant execute on function public.fn_request_withdrawal(numeric, text, text) to authenticated;
grant execute on function public.fn_my_wallet() to authenticated;
grant execute on function public.fn_place_order(text, jsonb, jsonb, text, settlement_mode) to anon, authenticated;
grant execute on function public.fn_register_seller(text, text, text) to authenticated;
grant execute on function public.fn_register_reseller(text, text, text, text, text, uuid, text) to authenticated;
grant execute on function public.fn_has_training_access(access_level) to anon, authenticated;

-- Server-only integrations (webhooks, scheduled settlement jobs) use the
-- service role. This role bypasses RLS but still needs an explicit function
-- grant after the PUBLIC grant was revoked above.
grant execute on function public.fn_process_payment_event(text, text, uuid, numeric, text, boolean, jsonb) to service_role;
grant execute on function public.fn_record_cod_remittance(uuid, numeric, text) to service_role;
grant execute on function public.fn_settle_order(uuid) to service_role;
grant execute on function public.fn_refund_order(uuid, text) to service_role;
grant execute on function public.fn_decide_withdrawal(uuid, boolean, text, text) to service_role;
grant execute on function public.fn_activate_subscription(uuid, uuid, billing_cycle, numeric, text, integer) to service_role;
grant execute on function public.fn_post_journal(text, text, uuid, text, jsonb, uuid) to service_role;

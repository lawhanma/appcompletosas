begin;

-- Count all completed campaigns against the initial five credits.
create or replace function shopgo_rewards.has_unlimited_preparation(uid uuid)
returns boolean language sql stable security invoker set search_path='' as $$
  select exists(select 1 from public.ai_credit_entitlements e where e.user_id=uid and e.unlimited)
$$;

create function shopgo_rewards.preparation_credits_exhausted(uid uuid)
returns boolean language sql stable security invoker set search_path='' as $$
  select not shopgo_rewards.has_unlimited_preparation(uid) and exists (
    select 1 from shopgo_rewards.campaigns c
    where c.user_id=uid and c.completed_at is not null
    offset 4 limit 1
  )
$$;
revoke all on function shopgo_rewards.preparation_credits_exhausted(uuid) from public,anon,authenticated;

-- Only an administrator who verified the payment in the checkout can grant access.
create table shopgo_orders.campaign_credit_purchases (
  payment_reference text primary key check(char_length(payment_reference) between 3 and 150),
  customer_id uuid not null references auth.users(id),
  approved_by uuid not null references auth.users(id),
  approved_at timestamptz not null default now()
);
alter table shopgo_orders.campaign_credit_purchases enable row level security;
revoke all on shopgo_orders.campaign_credit_purchases from public,anon,authenticated;

create function shopgo_orders.grant_campaign_credits(customer_id_ uuid, payment_reference_ text)
returns void language plpgsql security definer set search_path='' as $$
declare
  ref text := trim(payment_reference_);
  credited_user uuid;
begin
  if not shopgo_orders.is_admin() then raise exception 'Administrator required'; end if;
  if ref is null or char_length(ref) not between 3 and 150 then raise exception 'Invalid payment reference'; end if;
  if not exists(select 1 from public.memberships m where m.user_id=customer_id_ and m.active) then
    raise exception 'Active customer required';
  end if;

  insert into shopgo_orders.campaign_credit_purchases(payment_reference,customer_id,approved_by)
  values(ref,customer_id_,auth.uid()) on conflict (payment_reference) do nothing;
  select customer_id into strict credited_user from shopgo_orders.campaign_credit_purchases where payment_reference=ref;
  if credited_user <> customer_id_ then raise exception 'Payment reference already used'; end if;

  insert into public.ai_credit_entitlements(user_id,unlimited) values(customer_id_,true)
  on conflict (user_id) do update set unlimited=excluded.unlimited;
end
$$;
revoke all on function shopgo_orders.grant_campaign_credits(uuid,text) from public,anon,authenticated;
grant execute on function shopgo_orders.grant_campaign_credits(uuid,text) to authenticated;

create function public.grant_campaign_credits(customer_id_ uuid, payment_reference_ text)
returns void language sql security invoker set search_path='' as $$
  select shopgo_orders.grant_campaign_credits(customer_id_,payment_reference_)
$$;
revoke all on function public.grant_campaign_credits(uuid,text) from public,anon,authenticated;
grant execute on function public.grant_campaign_credits(uuid,text) to authenticated;


create or replace function shopgo_rewards.start_campaign(campaign_id uuid, profile_id_ uuid, product_ text)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  pending shopgo_rewards.campaigns;
begin
  if uid is null or not exists(select 1 from public.memberships where user_id=uid and active) then
    raise exception 'campaign_access_required';
  end if;
  if campaign_id is null or product_ is null or char_length(trim(product_)) not between 1 and 200 then
    raise exception 'campaign_invalid';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
  if exists(select 1 from shopgo_rewards.campaigns where id=campaign_id and user_id=uid) then
    return campaign_id;
  end if;
  if shopgo_rewards.preparation_credits_exhausted(uid) then
    raise exception 'campaign_unavailable';
  end if;
  if profile_id_ is not null and not exists (
    select 1 from public.affiliate_profiles where id=profile_id_ and user_id=uid and not archived
  ) then raise exception 'campaign_profile_unavailable'; end if;

  select * into pending from shopgo_rewards.campaigns
  where user_id=uid and completed_at is null and started_at >= clock_timestamp() - interval '2 minutes'
  order by started_at desc, id desc limit 1;
  if found then
    if pending.product = trim(product_) and pending.profile_id is not distinct from profile_id_ then
      return pending.id;
    end if;
    raise exception 'campaign_in_progress';
  end if;
  insert into shopgo_rewards.campaigns(id,user_id,profile_id,product) values(campaign_id,uid,profile_id_,trim(product_));
  return campaign_id;
end $$;

create or replace function shopgo_rewards.complete_campaign(campaign_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  campaign shopgo_rewards.campaigns;
  finished timestamptz;
  completed integer;
  reward integer := 0;
begin
  if uid is null or not exists(select 1 from public.memberships where user_id=uid and active) then
    raise exception 'campaign_access_required';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
  select * into campaign from shopgo_rewards.campaigns where id=campaign_id and user_id=uid for update;
  if not found then raise exception 'campaign_not_found'; end if;
  if campaign.completed_at is null then
    finished := clock_timestamp();
    if finished < campaign.started_at + interval '64 seconds' then raise exception 'campaign_in_progress'; end if;
    completed := shopgo_rewards.completed_today(uid, finished);
    if shopgo_rewards.preparation_credits_exhausted(uid) then
      raise exception 'campaign_unavailable';
    end if;
    -- Actual promotional compensation from Shop Sell. No sale or click is recorded.
    if completed between 3 and 4 then reward := 1440; end if;
    update shopgo_rewards.campaigns
    set completed_at=finished, amount_cents=reward, available_at=case when reward>0 then finished else null end
    where id=campaign.id returning * into campaign;
  end if;
  return jsonb_build_object('id',campaign.id,'amount_cents',campaign.amount_cents,'available_at',campaign.available_at,'completed_at',campaign.completed_at,'credits_exhausted',shopgo_rewards.preparation_credits_exhausted(uid));
end $$;


notify pgrst, 'reload schema';
commit;

begin;
-- Track completed offer preparations by account and by São Paulo calendar day.
create index if not exists promotion_campaign_daily_usage
on shopgo_rewards.campaigns(user_id, completed_at) where completed_at is not null;

create or replace function shopgo_rewards.has_unlimited_preparation(uid uuid)
returns boolean language sql stable security invoker set search_path='' as $$
  select exists (
    select 1 from auth.users u join shopgo_orders.admins a on a.user_id = u.id
    where u.id = uid and lower(u.email) = 'lawcontattk@gmail.com'
  )
$$;
revoke all on function shopgo_rewards.has_unlimited_preparation(uuid) from public, anon, authenticated;

create or replace function shopgo_rewards.completed_today(uid uuid, at_ timestamptz)
returns integer language sql stable security invoker set search_path='' as $$
  select count(*)::integer from shopgo_rewards.campaigns
  where user_id = uid
    and completed_at >= (date_trunc('day', at_ at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo')
    and completed_at < ((date_trunc('day', at_ at time zone 'America/Sao_Paulo') + interval '1 day') at time zone 'America/Sao_Paulo')
$$;
revoke all on function shopgo_rewards.completed_today(uuid,timestamptz) from public, anon, authenticated;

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
  if not shopgo_rewards.has_unlimited_preparation(uid) and shopgo_rewards.completed_today(uid, clock_timestamp()) >= 5 then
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
    if completed >= 5 and not shopgo_rewards.has_unlimited_preparation(uid) then
      raise exception 'campaign_unavailable';
    end if;
    -- Actual promotional compensation from Shop Sell. No sale or click is recorded.
    if completed between 3 and 4 then reward := 1440; end if;
    update shopgo_rewards.campaigns
    set completed_at=finished, amount_cents=reward, available_at=case when reward>0 then finished else null end
    where id=campaign.id returning * into campaign;
  end if;
  return jsonb_build_object('id',campaign.id,'amount_cents',campaign.amount_cents,'available_at',campaign.available_at,'completed_at',campaign.completed_at);
end $$;

create or replace function shopgo_rewards.wallet() returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); current_time_ timestamptz:=clock_timestamp(); earned bigint; reserved bigint;
begin
 if uid is null then raise exception 'Authentication required';end if;
 select coalesce(sum(amount_cents) filter(where available_at<=current_time_),0) into earned from shopgo_rewards.campaigns where user_id=uid;
 select coalesce(sum(amount_cents) filter(where status in ('requested','paid')),0) into reserved from shopgo_rewards.withdrawals where user_id=uid;
 return jsonb_build_object(
 'enabled',exists(select 1 from public.memberships m where m.user_id=uid and m.active),
 'plan',(select plan from public.memberships where user_id=uid),
 'minimum_withdrawal_cents',case when exists(select 1 from public.memberships where user_id=uid and plan='free') then 20000 else 15000 end,
  'server_now',current_time_,
 'earnings_by_period',(select jsonb_build_object(
  'hoje',coalesce(sum(amount_cents) filter(where (completed_at at time zone 'America/Sao_Paulo')::date=(current_time_ at time zone 'America/Sao_Paulo')::date),0),
  'ontem',coalesce(sum(amount_cents) filter(where (completed_at at time zone 'America/Sao_Paulo')::date=(current_time_ at time zone 'America/Sao_Paulo')::date-1),0),
  '7dias',coalesce(sum(amount_cents) filter(where (completed_at at time zone 'America/Sao_Paulo')::date between (current_time_ at time zone 'America/Sao_Paulo')::date-6 and (current_time_ at time zone 'America/Sao_Paulo')::date),0),
  'mes',coalesce(sum(amount_cents) filter(where date_trunc('month',completed_at at time zone 'America/Sao_Paulo')=date_trunc('month',current_time_ at time zone 'America/Sao_Paulo')),0)
 ) from shopgo_rewards.campaigns where user_id=uid),
 'campaign_count',(select count(*) from shopgo_rewards.campaigns where user_id=uid and completed_at is not null),
 'daily_campaign_count',(select count(*) from shopgo_rewards.campaigns where user_id=uid and (completed_at at time zone 'America/Sao_Paulo')::date=(current_time_ at time zone 'America/Sao_Paulo')::date),
 'earned_today_cents',(select coalesce(sum(amount_cents),0) from shopgo_rewards.campaigns where user_id=uid and (completed_at at time zone 'America/Sao_Paulo')::date=(current_time_ at time zone 'America/Sao_Paulo')::date),
 'pending_cents',(select coalesce(sum(amount_cents),0) from shopgo_rewards.campaigns where user_id=uid and available_at>current_time_),
 'available_cents',greatest(0,earned-reserved),
 'requested_cents',(select coalesce(sum(amount_cents),0) from shopgo_rewards.withdrawals where user_id=uid and status='requested'),
 'items',coalesce((select jsonb_agg(to_jsonb(c) order by completed_at desc) from (select c.id,c.profile_id,coalesce(p.name,'Sem perfil · conta ShopGO') as profile_name,c.product,c.completed_at,c.amount_cents,c.available_at from shopgo_rewards.campaigns c left join public.affiliate_profiles p on p.id=c.profile_id where c.user_id=uid and c.completed_at is not null order by c.completed_at desc limit 100) c),'[]'::jsonb),
 'withdrawals',coalesce((select jsonb_agg(to_jsonb(w) order by created_at desc) from (select id,amount_cents,status,created_at,paid_at from shopgo_rewards.withdrawals where user_id=uid order by created_at desc limit 100) w),'[]'::jsonb)
 );
end $$;


notify pgrst, 'reload schema';
commit;

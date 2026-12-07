begin;

do $$
declare
  ordinary_user uuid := gen_random_uuid();
  another_user uuid := gen_random_uuid();
  admin_id uuid;
  campaign_id uuid;
  report jsonb;
  ref text := 'qa-' || gen_random_uuid();
begin
  select user_id into strict admin_id from shopgo_orders.admins order by user_id limit 1;

  insert into auth.users(id,email,raw_user_meta_data) values
    (ordinary_user,'credit-qa-'||ordinary_user||'@example.invalid',jsonb_build_object('purchase_code','121314')),
    (another_user,'credit-qa-'||another_user||'@example.invalid',jsonb_build_object('purchase_code','121314'));
  perform set_config('request.jwt.claim.sub',ordinary_user::text,true);

  insert into shopgo_rewards.campaigns(id,user_id,product,completed_at)
  select gen_random_uuid(),ordinary_user,'QA',clock_timestamp()-days*interval '1 day'
  from generate_series(1,4) days;

  campaign_id := public.start_promotion_campaign(gen_random_uuid(),null,'QA');
  update shopgo_rewards.campaigns c set started_at=clock_timestamp()-interval '65 seconds' where c.id=campaign_id;
  report := public.complete_promotion_campaign(campaign_id);
  assert (report->>'credits_exhausted')::boolean, 'Fifth completion did not trigger renewal';

  begin
    perform public.start_promotion_campaign(gen_random_uuid(),null,'QA');
    raise exception 'Sixth campaign without payment accepted';
  exception when raise_exception then
    if sqlerrm <> 'campaign_unavailable' then raise; end if;
  end;

  begin
    perform public.grant_campaign_credits(ordinary_user,ref);
    raise exception 'Customer could grant themselves credits';
  exception when raise_exception then
    if sqlerrm <> 'Administrator required' then raise; end if;
  end;

  perform set_config('request.jwt.claim.sub',admin_id::text,true);
  perform public.grant_campaign_credits(ordinary_user,ref);
  perform public.grant_campaign_credits(ordinary_user,ref);
  assert (select count(*) from shopgo_orders.campaign_credit_purchases p where p.payment_reference=ref)=1,
    'Duplicate payment recorded';
  begin
    perform public.grant_campaign_credits(another_user,ref);
    raise exception 'Payment used for two accounts';
  exception when raise_exception then
    if sqlerrm <> 'Payment reference already used' then raise; end if;
  end;

  perform set_config('request.jwt.claim.sub',ordinary_user::text,true);
  campaign_id := public.start_promotion_campaign(gen_random_uuid(),null,'QA');
  update shopgo_rewards.campaigns c set started_at=clock_timestamp()-interval '65 seconds' where c.id=campaign_id;
  report := public.complete_promotion_campaign(campaign_id);
  assert not (report->>'credits_exhausted')::boolean, 'Paid entitlement did not unlock new campaigns';
end $$;

rollback;

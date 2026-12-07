begin;

do $$
declare
  test_user uuid := gen_random_uuid();
  test_campaign uuid;
  now_ timestamptz := clock_timestamp();
  award jsonb;
  expected integer;
begin
  insert into auth.users(id,email,raw_user_meta_data) values
    (test_user,'campaign-qa-'||test_user||'@example.invalid',jsonb_build_object('purchase_code','121314'));
  perform set_config('request.jwt.claim.sub',test_user::text,true);

  for ordinal in 1..5 loop
    test_campaign := public.start_promotion_campaign(gen_random_uuid(),null,'QA');
    update shopgo_rewards.campaigns set started_at=clock_timestamp()-interval '65 seconds' where id=test_campaign;
    award := public.complete_promotion_campaign(test_campaign);
    expected := case when ordinal >= 4 then 1440 else 0 end;
    assert (award->>'amount_cents')::integer = expected, 'Wrong campaign compensation';
    assert public.complete_promotion_campaign(test_campaign) = award, 'Retry duplicated compensation';
  end loop;

  assert shopgo_rewards.completed_today(test_user, now_) = 5, 'Wrong campaign count';
  assert shopgo_rewards.completed_today(test_user, now_+interval '1 day') = 0, 'Allowance failed to reset';
  assert (public.get_promotion_wallet()->>'available_cents')::integer = 2880, 'Wallet differs from the ledger';
  assert not shopgo_rewards.has_unlimited_preparation(test_user), 'Ordinary account bypassed allowance';

  begin
    perform public.start_promotion_campaign(gen_random_uuid(),null,'QA');
    raise exception 'Sixth campaign was allowed';
  exception when raise_exception then
    if sqlerrm <> 'campaign_unavailable' then raise; end if;
  end;

  assert not exists(
    select 1 from auth.users u join shopgo_orders.admins a on a.user_id=u.id
    where lower(u.email)='lawcontattk@gmail.com' and not shopgo_rewards.has_unlimited_preparation(u.id)
  ), 'Authorized account is missing the exception';
end $$;

rollback;

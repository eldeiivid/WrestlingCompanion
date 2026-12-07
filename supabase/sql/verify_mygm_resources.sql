-- Supabase SQL Editor, AFTER installation. No persistent fixtures: ROLLBACK.
-- Requires one existing MyGM career for its valid difficulty/pricing ruleset.
-- Uses actual authenticated grants and policies, not privileged RPC execution.
begin;
do $setup$
declare
  v_owner uuid; v_game uuid := gen_random_uuid(); v_template uuid;
begin
  select g.id,g.owner_id into v_template,v_owner
  from public.wc_games g join public.wc_mygm_settings s on s.game_id=g.id
  where g.mode='mygm' order by g.created_at,g.id limit 1;
  if v_owner is null then raise exception 'An existing MyGM career is required for verification.'; end if;
  perform set_config('request.jwt.claim.sub',v_owner::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_owner,'role','authenticated')::text,true);
  insert into public.wc_games(id,owner_id,name,mode,current_tick)
    values(v_game,v_owner,'Resource verification (rolled back)','mygm',53);
  insert into public.wc_mygm_settings(game_id,mode,difficulty,finances_enabled,fans_enabled,
    initial_money,initial_fans,start_tick,pricing_ruleset_id)
    select v_game,'mygm',difficulty,true,true,1000,100,48,pricing_ruleset_id
    from public.wc_mygm_settings where game_id=v_template;
  perform set_config('wc.resource_verification',jsonb_build_object('game',v_game,'owner',v_owner)::text,true);
end;
$setup$;
set local role authenticated;
do $verify$
declare
  v_context jsonb := current_setting('wc.resource_verification')::jsonb;
  v_game uuid := (v_context->>'game')::uuid;
  v_owner uuid := (v_context->>'owner')::uuid;
  v_request uuid := gen_random_uuid(); v_first jsonb; v_result jsonb; v_failed boolean;
begin
  -- Backdated fixtures are test-only direct inserts, never manual adjustments.
  insert into public.wc_money_movements(game_id,tick,category,amount,description)
  values(v_game,48,'verification',200,'Verification credit'),
        (v_game,50,'verification',-100,'Verification debit'),
        (v_game,51,'season_opening',300,'Starting money adjustment for season 2.');
  v_result := public.wc_get_mygm_resource_overview(v_game,'money',49,53);
  if v_result->>'current_total'<>'1400' or v_result#>>'{weeks,0,opening_total}'<>'1200'
    or v_result#>>'{weeks,0,closing_total}'<>'1200'
    or v_result#>>'{weeks,2,season}'<>'2' or v_result#>>'{weeks,2,week}'<>'1'
    or v_result#>>'{completed_comparison,absolute_change}'<>'0' then
    raise exception 'Totals, empty weeks, range opening or season mapping failed.'; end if;
  v_first := public.wc_adjust_mygm_resource(v_game,'money','100','Verification correction',v_request);
  perform public.wc_adjust_mygm_resource(v_game,'money','-50','Verification compensating entry',gen_random_uuid());
  if v_first->>'current_total'<>'1500'
    or v_first<>public.wc_adjust_mygm_resource(v_game,'money','100','Verification correction',v_request) then
    raise exception 'The original adjustment response was not preserved on retry.'; end if;
  v_failed := false;
  begin
    perform public.wc_adjust_mygm_resource(v_game,'fans','100','Verification correction',v_request);
  exception when raise_exception then
    if sqlerrm<>'This request ID has already been used with a different payload.' then raise; end if;
    v_failed:=true;
  end;
  if not v_failed then raise exception 'A reused request ID accepted a different payload.'; end if;
  v_failed:=false;
  begin
    perform public.wc_adjust_mygm_resource(v_game,'money','-1451','Overdraft test',gen_random_uuid());
  exception when raise_exception then
    if sqlerrm<>'The movement would leave the total below zero.' then raise; end if;
    v_failed:=true;
  end;
  if not v_failed then raise exception 'A negative total was accepted.'; end if;
  perform public.wc_adjust_mygm_resource(v_game,'fans','-100','Zero balance test',gen_random_uuid());
  if public.wc_get_mygm_resource_overview(v_game,'fans')->>'current_total'<>'0' then
    raise exception 'The fan total did not reach zero.'; end if;
  insert into public.wc_events(game_id,name,kind,tick,status)
    values(v_game,'Pending verification show','weekly',53,'draft');
  v_failed:=false;
  begin
    perform public.wc_adjust_mygm_resource(v_game,'money','1','Pending show test',gen_random_uuid());
  exception when raise_exception then
    if sqlerrm<>'Complete all pending shows before recording a manual adjustment.' then raise; end if;
    v_failed:=true;
  end;
  if not v_failed then raise exception 'A pending show allowed a manual adjustment.'; end if;
  if public.wc_get_mygm_resource_history(v_game,'money',1,2)->>'total_count'<>'5' then
    raise exception 'History count or pagination failed.'; end if;
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('request.jwt.claim.sub'),'role','authenticated')::text,true);
  v_failed:=false;
  begin
    perform public.wc_get_mygm_resource_overview(v_game,'money');
  exception when raise_exception then
    if sqlerrm<>'Career could not be found.' then raise; end if;
    v_failed:=true;
  end;
  if not v_failed or exists(select 1 from public.wc_mygm_resource_requests where game_id=v_game)
    or exists(select 1 from public.wc_money_movements where game_id=v_game) then
    raise exception 'Cross-owner isolation failed.'; end if;
  perform set_config('request.jwt.claim.sub',v_owner::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_owner,'role','authenticated')::text,true);
  if has_function_privilege('anon','public.wc_adjust_mygm_resource(uuid,text,text,text,uuid)','EXECUTE') then
    raise exception 'Anonymous execution must not be allowed.'; end if;
  raise notice 'Resource smoke checks passed against the connected database. Fixtures will roll back.';
end;
$verify$;
set constraints all immediate;
rollback;

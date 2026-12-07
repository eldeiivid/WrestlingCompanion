-- LOCAL TEST FIXTURE ONLY: function bodies supplied by the user; not an installation script.
create or replace function public.wc_validate_mygm_show_results(p_game_id uuid, p_event_id uuid, p_results jsonb) returns void language plpgsql security invoker set search_path = '' as $legacy$

declare
  v_game public.wc_games%rowtype;
  v_event public.wc_events%rowtype;
  v_settings public.wc_mygm_settings%rowtype;

  v_segment record;
  v_result jsonb;
  v_feud jsonb;
  v_action_ids text[] := array[]::text[];
  v_action_id text;

  v_side integer;
  v_stars numeric;
  v_rating_id text;
  v_action text;
  v_value text;
  v_amount numeric;

  v_current_balance numeric;
  v_final_balance numeric;
  v_difference numeric;
  v_total_cost numeric;

  v_member_count integer;
  v_expected_members integer;
  v_supports_feud boolean;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required.';
  end if;

  select *
  into v_game
  from public.wc_games
  where id = p_game_id
    and owner_id = auth.uid()
    and mode = 'mygm';

  if not found then
    raise exception 'Career could not be found.';
  end if;

  select *
  into v_event
  from public.wc_events
  where id = p_event_id
    and game_id = p_game_id;

  if not found then
    raise exception 'Show could not be found.';
  end if;

  if v_event.status <> 'confirmed' then
    raise exception 'A confirmed show is required.';
  end if;

  if v_event.tick <> v_game.current_tick then
    raise exception 'Only the current show can be closed.';
  end if;

  if v_game.current_tick = 2147483647 then
    raise exception 'The career week limit has been reached.';
  end if;

  select *
  into v_settings
  from public.wc_mygm_settings
  where game_id = p_game_id;

  if not found then
    raise exception 'Career settings could not be found.';
  end if;

  if jsonb_typeof(p_results) is distinct from 'object' then
    raise exception 'The results payload must be an object.';
  end if;

  if jsonb_typeof(p_results -> 'version') is distinct from 'number'
     or coalesce(p_results ->> 'version', '') not in ('1', '2') then
    raise exception 'The results payload version is unsupported.';
  end if;

  if p_results ->> 'eventId' is distinct from p_event_id::text then
    raise exception 'The results belong to a different show.';
  end if;

  if jsonb_typeof(p_results -> 'matches') is distinct from 'object'
     or jsonb_typeof(p_results -> 'promos') is distinct from 'object'
     or jsonb_typeof(p_results -> 'feuds') is distinct from 'object'
     or jsonb_typeof(p_results -> 'show') is distinct from 'object' then
    raise exception 'The results payload is incomplete.';
  end if;

  -- Reject results for matches outside this show.
  if exists (
    select 1
    from jsonb_object_keys(p_results -> 'matches') as k(segment_id)
    where not exists (
      select 1
      from public.wc_segments s
      where s.game_id = p_game_id
        and s.event_id = p_event_id
        and s.kind = 'match'
        and s.id::text = k.segment_id
    )
  ) then
    raise exception 'The payload contains an invalid match.';
  end if;

  -- Reject results for promos outside this show.
  if exists (
    select 1
    from jsonb_object_keys(p_results -> 'promos') as k(segment_id)
    where not exists (
      select 1
      from public.wc_segments s
      where s.game_id = p_game_id
        and s.event_id = p_event_id
        and s.kind = 'promo'
        and s.id::text = k.segment_id
    )
  ) then
    raise exception 'The payload contains an invalid promo.';
  end if;

  -- Rivalry actions must also belong to this show.
  if exists (
    select 1
    from jsonb_object_keys(p_results -> 'feuds') as k(segment_id)
    where not exists (
      select 1
      from public.wc_segments s
      where s.game_id = p_game_id
        and s.event_id = p_event_id
        and s.id::text = k.segment_id
    )
  ) then
    raise exception 'The payload contains an invalid rivalry segment.';
  end if;

  if not exists (
    select 1
    from public.wc_segments
    where game_id = p_game_id
      and event_id = p_event_id
      and kind = 'match'
  ) then
    raise exception 'The show must contain matches.';
  end if;

  for v_segment in
    select
      s.id,
      s.kind,
      p.promo_type_id
    from public.wc_segments s
    left join public.wc_promos p
      on p.game_id = s.game_id
     and p.segment_id = s.id
    where s.game_id = p_game_id
      and s.event_id = p_event_id
    order by s.position
  loop
    if v_segment.kind = 'match' then
      v_result := p_results -> 'matches' -> v_segment.id::text;

      if jsonb_typeof(v_result) is distinct from 'object' then
        raise exception 'Every match requires a result.';
      end if;

      if jsonb_typeof(v_result -> 'winningSide') is distinct from 'number'
         or coalesce(v_result ->> 'winningSide', '') !~ '^[1-9][0-9]*$' then
        raise exception 'Every match requires a valid winning side.';
      end if;

      if (v_result ->> 'winningSide')::numeric > 32767 then
        raise exception 'The winning side is invalid.';
      end if;

      v_side := (v_result ->> 'winningSide')::integer;

      if not exists (
        select 1
        from public.wc_match_participants
        where game_id = p_game_id
          and segment_id = v_segment.id
          and side = v_side
      ) then
        raise exception 'The winning side does not participate in the match.';
      end if;

      if jsonb_typeof(v_result -> 'ratingStars') is distinct from 'number' then
        raise exception 'Every match requires a star rating.';
      end if;

      v_stars := (v_result ->> 'ratingStars')::numeric;

      if not exists (
        select 1
        from public.wc_match_ratings
        where stars = v_stars
      ) then
        raise exception 'The match rating is invalid.';
      end if;
    else
      v_result := p_results -> 'promos' -> v_segment.id::text;

      if jsonb_typeof(v_result) is distinct from 'object' then
        raise exception 'Every promo requires a result.';
      end if;

      if jsonb_typeof(v_result -> 'ratingId') is distinct from 'string' then
        raise exception 'Every promo requires a rating.';
      end if;

      v_rating_id := v_result ->> 'ratingId';

      if not exists (
        select 1
        from public.wc_promo_ratings
        where id = v_rating_id
      ) then
        raise exception 'The promo rating is invalid.';
      end if;

      if v_segment.promo_type_id = 'ad_break'
         and v_settings.finances_enabled then
        v_value := v_result #>> '{effects,moneyChange}';

        if jsonb_typeof(
          v_result #> '{effects,moneyChange}'
        ) is distinct from 'string'
           or coalesce(v_value, '') !~ '^-?[0-9]+$' then
          raise exception 'Ad Break requires a money change, including zero.';
        end if;

        v_amount := v_value::numeric;

        if v_amount < -9223372036854775808::numeric
           or v_amount > 9223372036854775807::numeric then
          raise exception 'The promo money change is outside the supported range.';
        end if;
      end if;

      if v_segment.promo_type_id in ('charity', 'invasion')
         and v_settings.fans_enabled then
        v_value := v_result #>> '{effects,fansChange}';

        if jsonb_typeof(
          v_result #> '{effects,fansChange}'
        ) is distinct from 'string'
           or coalesce(v_value, '') !~ '^-?[0-9]+$' then
          raise exception 'This promo requires a fan change, including zero.';
        end if;

        v_amount := v_value::numeric;

        if v_amount < -9223372036854775808::numeric
           or v_amount > 9223372036854775807::numeric then
          raise exception 'The promo fan change is outside the supported range.';
        end if;

        if v_segment.promo_type_id = 'invasion'
           and v_amount < 0 then
          raise exception 'Invasion cannot have a negative fan gain.';
        end if;
      end if;

      if v_segment.promo_type_id in ('turn', 'class_change') then
        select count(*)
        into v_member_count
        from public.wc_promo_participants
        where game_id = p_game_id
          and segment_id = v_segment.id
          and role = 'initiator';

        if v_member_count <> 1 then
          raise exception 'This promo requires exactly one performing wrestler.';
        end if;
      end if;

      if v_segment.promo_type_id = 'class_change' then
        if not exists (
          select 1
          from public.wc_promo_participants pp
          join public.wc_game_wrestlers w
            on w.game_id = pp.game_id
           and w.id = pp.wrestler_id
          where pp.game_id = p_game_id
            and pp.segment_id = v_segment.id
            and pp.role = 'initiator'
            and w.in_ring_skill >= 15
            and nullif(btrim(w.primary_class), '') is not null
            and nullif(btrim(w.secondary_class), '') is not null
            and lower(btrim(w.primary_class))
                <> lower(btrim(w.secondary_class))
        ) then
          raise exception
            'Class Change requires an in-ring level of at least 15 and two different classes.';
        end if;
      end if;
    end if;

    v_supports_feud :=
      v_segment.kind = 'match'
      or coalesce(
        v_segment.promo_type_id in ('call_out', 'tag_call_out'),
        false
      );

    v_feud := p_results -> 'feuds' -> v_segment.id::text;

    if not v_supports_feud then
      if v_feud is not null then
        raise exception 'This promo does not support rivalry actions.';
      end if;

      continue;
    end if;

    for v_feud in
      select item.value
      from jsonb_array_elements(
        public.wc_mygm_result_feud_actions(
          p_results,
          v_segment.id
        )
      ) as item(value)
    loop
      v_action_id := v_feud ->> 'id';

      if v_action_id = any(v_action_ids) then
        raise exception
          'Rivalry action identifiers must be unique within the show.';
      end if;

      v_action_ids := array_append(v_action_ids, v_action_id);

if jsonb_typeof(v_feud) is distinct from 'object' then
      raise exception 'Choose a rivalry outcome for every match and Call Out.';
    end if;

    v_action := v_feud ->> 'action';

    if v_action is null
       or v_action not in ('none', 'create', 'increase', 'resolve') then
      raise exception 'The rivalry action is invalid.';
    end if;

    if v_action = 'create' then
      if coalesce(v_feud ->> 'kind', '') not in ('singles', 'tag_team') then
        raise exception 'The new rivalry type is invalid.';
      end if;

      if jsonb_typeof(v_feud -> 'members') is distinct from 'array' then
        raise exception 'The new rivalry requires participants.';
      end if;

      if exists (
        select 1
        from jsonb_array_elements(v_feud -> 'members') as m(value)
        where jsonb_typeof(m.value) is distinct from 'object'
          or jsonb_typeof(m.value -> 'wrestlerId') is distinct from 'string'
          or coalesce(btrim(m.value ->> 'wrestlerId'), '') = ''
          or jsonb_typeof(m.value -> 'side') is distinct from 'number'
          or coalesce(m.value ->> 'side', '') not in ('1', '2')
      ) then
        raise exception 'The rivalry participants are invalid.';
      end if;

      v_expected_members := case
        when v_feud ->> 'kind' = 'singles' then 2
        else 4
      end;

      if jsonb_array_length(v_feud -> 'members') <> v_expected_members then
        raise exception 'The rivalry has an invalid participant count.';
      end if;

      select count(distinct m.value ->> 'wrestlerId')
      into v_member_count
      from jsonb_array_elements(v_feud -> 'members') as m(value);

      if v_member_count <> v_expected_members then
        raise exception 'A wrestler cannot appear twice in the same rivalry.';
      end if;

      select count(*)
      into v_member_count
      from jsonb_array_elements(v_feud -> 'members') as m(value)
      where m.value ->> 'side' = '1';

      if v_member_count <> v_expected_members / 2 then
        raise exception 'The rivalry sides must have equal participant counts.';
      end if;
    end if;

    if v_action in ('increase', 'resolve') then
      if jsonb_typeof(v_feud -> 'feudId') is distinct from 'string'
         or coalesce(btrim(v_feud ->> 'feudId'), '') = '' then
        raise exception 'Choose a rivalry to update.';
      end if;
    end if;

    if v_action = 'resolve' then
      if not (v_feud ? 'winningSide') then
        raise exception 'The rivalry winner selection is missing.';
      end if;

      if v_feud -> 'winningSide' <> 'null'::jsonb then
        if jsonb_typeof(v_feud -> 'winningSide') is distinct from 'number'
           or coalesce(v_feud ->> 'winningSide', '') not in ('1', '2') then
          raise exception 'The rivalry winning side is invalid.';
        end if;
      end if;
    end if;
  
    end loop;
  end loop;

  if v_settings.finances_enabled then
    v_value := p_results #>> '{show,finalMoney}';

    if jsonb_typeof(
      p_results #> '{show,finalMoney}'
    ) is distinct from 'string'
       or coalesce(v_value, '') !~ '^[0-9]+$' then
      raise exception 'Enter the final money balance.';
    end if;

    v_final_balance := v_value::numeric;

    if v_final_balance > 9223372036854775807::numeric then
      raise exception 'The final money balance is outside the supported range.';
    end if;

    select
      v_settings.initial_money::numeric
      + coalesce(sum(amount::numeric), 0)
    into v_current_balance
    from public.wc_money_movements
    where game_id = p_game_id;

    select coalesce(sum(cost::numeric), 0)
    into v_total_cost
    from public.wc_segments
    where game_id = p_game_id
      and event_id = p_event_id;

    if v_total_cost > v_current_balance then
      raise exception 'The show cost exceeds the available budget.';
    end if;

    v_difference := v_final_balance - v_current_balance;

    if v_difference < -9223372036854775808::numeric
       or v_difference > 9223372036854775807::numeric then
      raise exception 'The money settlement is outside the supported range.';
    end if;
  end if;

  if v_settings.fans_enabled then
    v_value := p_results #>> '{show,finalFans}';

    if jsonb_typeof(
      p_results #> '{show,finalFans}'
    ) is distinct from 'string'
       or coalesce(v_value, '') !~ '^[0-9]+$' then
      raise exception 'Enter the final fan total.';
    end if;

    v_final_balance := v_value::numeric;

    if v_final_balance > 9223372036854775807::numeric then
      raise exception 'The final fan total is outside the supported range.';
    end if;

    select
      v_settings.initial_fans::numeric
      + coalesce(sum(amount::numeric), 0)
    into v_current_balance
    from public.wc_fan_movements
    where game_id = p_game_id;

    v_difference := v_final_balance - v_current_balance;

    if v_difference < -9223372036854775808::numeric
       or v_difference > 9223372036854775807::numeric then
      raise exception 'The fan settlement is outside the supported range.';
    end if;
  end if;
end;

$legacy$;
create or replace function public.wc_close_mygm_show(p_game_id uuid, p_event_id uuid, p_results jsonb) returns uuid language plpgsql security invoker set search_path = '' as $legacy$

declare
  v_game public.wc_games%rowtype;
  v_event public.wc_events%rowtype;
  v_settings public.wc_mygm_settings%rowtype;

  v_segment record;
  v_result jsonb;
  v_feud_result jsonb;
  v_segment_feud_ids uuid[];

  v_match_count integer;
  v_promo_count integer;
  v_segment_count integer;
  v_first_kind text;
  v_last_kind text;
  v_is_ple boolean;

  v_winning_side integer;
  v_winners uuid[];

  v_title public.wc_game_titles%rowtype;
  v_reign public.wc_title_reigns%rowtype;
  v_title_count integer;
  v_reign_count integer;
  v_has_reign boolean;
  v_expected_holders integer;
  v_holders uuid[];
  v_holder_count integer;
  v_holder_sides integer;
  v_new_reign_id uuid;

  v_feud public.wc_feuds%rowtype;
  v_feud_id uuid;
  v_feud_kind text;
  v_feud_members jsonb;
  v_action text;
  v_reference text;
  v_created_feuds jsonb := '{}'::jsonb;

  v_first_ids text[];
  v_second_ids text[];
  v_initiator_ids text[];
  v_target_ids text[];
  v_expected_side_size integer;

  v_compatible boolean;
  v_via_interference boolean;
  v_log_kind text;
  v_log_level integer;

  v_current_balance numeric;
  v_final_balance numeric;
  v_difference numeric;
  v_show_rating numeric;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required.';
  end if;

  -- Serialize operations within this career.
  select *
  into v_game
  from public.wc_games
  where id = p_game_id
    and owner_id = auth.uid()
    and mode = 'mygm'
  for update;

  if not found then
    raise exception 'Career could not be found.';
  end if;

  select *
  into v_event
  from public.wc_events
  where id = p_event_id
    and game_id = p_game_id
  for update;

  if not found then
    raise exception 'Show could not be found.';
  end if;

  -- An identical retry must not apply the results twice.
  if v_event.status = 'completed' then
    if v_event.results_payload is not null
       and v_event.results_payload = p_results then
      return v_event.id;
    end if;

    raise exception 'This show has already been completed.';
  end if;

  if v_event.status <> 'confirmed'
     or v_event.tick <> v_game.current_tick then
    raise exception 'Only the confirmed current show can be closed.';
  end if;

  select *
  into v_settings
  from public.wc_mygm_settings
  where game_id = p_game_id
  for update;

  if not found then
    raise exception 'Career settings could not be found.';
  end if;

  perform s.id
  from public.wc_segments s
  where s.game_id = p_game_id
    and s.event_id = p_event_id
  order by s.position
  for update;

  perform public.wc_validate_mygm_show_results(
    p_game_id,
    p_event_id,
    p_results
  );

  -- Existing persisted results require review, not another application.
  if v_event.rating is not null
     or v_event.completed_at is not null
     or v_event.results_payload is not null
     or exists (
       select 1
       from public.wc_segments s
       left join public.wc_matches m
         on m.game_id = s.game_id
        and m.segment_id = s.id
       left join public.wc_promos p
         on p.game_id = s.game_id
        and p.segment_id = s.id
       where s.game_id = p_game_id
         and s.event_id = p_event_id
         and (
           s.rating is not null
           or m.outcome is not null
           or p.rating_id is not null
           or p.reported_money_change is not null
           or p.reported_fan_change is not null
         )
     )
     or exists (
       select 1
       from public.wc_match_participants mp
       join public.wc_segments s
         on s.game_id = mp.game_id
        and s.id = mp.segment_id
       where s.game_id = p_game_id
         and s.event_id = p_event_id
         and mp.result is not null
     )
     or exists (
       select 1
       from public.wc_money_movements
       where game_id = p_game_id
         and event_id = p_event_id
     )
     or exists (
       select 1
       from public.wc_fan_movements
       where game_id = p_game_id
         and event_id = p_event_id
     ) then
    raise exception
      'This show already contains persisted results or movements. Review its data before closing.';
  end if;

  v_is_ple := mod(v_event.tick, 5) = 0;

  if v_event.kind <> (
  case when v_is_ple then 'ple' else 'weekly' end
) then
  raise exception 'The show type does not match the career calendar.';
end if;

  select
    count(*) filter (where kind = 'match'),
    count(*) filter (where kind = 'promo'),
    count(*)
  into v_match_count, v_promo_count, v_segment_count
  from public.wc_segments
  where game_id = p_game_id
    and event_id = p_event_id;

  if v_match_count < 2
   or v_match_count > (
     case when v_is_ple then 2 else 5 end
   )
   or v_promo_count > (
     case when v_is_ple then 2 else 4 end
   ) then
  raise exception 'The show has an invalid number of matches or promos.';
end if;

  if exists (
    select 1
    from public.wc_segments
    where game_id = p_game_id
      and event_id = p_event_id
    having min(position) <> 1
       or max(position) <> v_segment_count
  ) then
    raise exception 'The segment positions must be consecutive.';
  end if;

  select kind
  into v_first_kind
  from public.wc_segments
  where game_id = p_game_id
    and event_id = p_event_id
  order by position
  limit 1;

  select kind
  into v_last_kind
  from public.wc_segments
  where game_id = p_game_id
    and event_id = p_event_id
  order by position desc
  limit 1;

  if v_first_kind <> 'match'
     or (not v_is_ple and v_last_kind <> 'match') then
    raise exception 'The opening or closing segment is invalid.';
  end if;

  if exists (
    select 1
    from public.wc_segments first_segment
    join public.wc_segments next_segment
      on next_segment.game_id = first_segment.game_id
     and next_segment.event_id = first_segment.event_id
     and next_segment.position = first_segment.position + 1
    where first_segment.game_id = p_game_id
      and first_segment.event_id = p_event_id
      and first_segment.kind = 'promo'
      and next_segment.kind = 'promo'
  ) then
    raise exception 'Two promos cannot occupy consecutive positions.';
  end if;

  -- Verify that all involved wrestlers belong to the active roster.
  if exists (
    select 1
    from (
      select mp.wrestler_id
      from public.wc_match_participants mp
      join public.wc_segments s
        on s.game_id = mp.game_id
       and s.id = mp.segment_id
      where s.game_id = p_game_id
        and s.event_id = p_event_id

      union

      select pp.wrestler_id
      from public.wc_promo_participants pp
      join public.wc_segments s
        on s.game_id = pp.game_id
       and s.id = pp.segment_id
      where s.game_id = p_game_id
        and s.event_id = p_event_id

      union

      select i.wrestler_id
      from public.wc_segment_interferences i
      join public.wc_segments s
        on s.game_id = i.game_id
       and s.id = i.segment_id
      where s.game_id = p_game_id
        and s.event_id = p_event_id
    ) involved
    where not exists (
      select 1
      from public.wc_roster_memberships rm
      where rm.game_id = p_game_id
        and rm.brand_id = v_event.brand_id
        and rm.wrestler_id = involved.wrestler_id
        and rm.joined_tick <= v_event.tick
        and (rm.left_tick is null or rm.left_tick > v_event.tick)
        and (
          rm.contract_end_tick is null
          or rm.contract_end_tick >= v_event.tick
        )
    )
  ) then
    raise exception 'A participant is no longer available on this roster.';
  end if;

  for v_segment in
    select
      s.id,
      s.kind,
      s.position,
      p.promo_type_id
    from public.wc_segments s
    left join public.wc_promos p
      on p.game_id = s.game_id
     and p.segment_id = s.id
    where s.game_id = p_game_id
      and s.event_id = p_event_id
    order by s.position
  loop
    if v_segment.kind = 'match' then
      v_result := p_results -> 'matches' -> v_segment.id::text;
      v_winning_side := (v_result ->> 'winningSide')::integer;

      update public.wc_matches
      set outcome = 'decisive'
      where game_id = p_game_id
        and segment_id = v_segment.id;

      update public.wc_match_participants
      set result = case
        when side = v_winning_side then 'winner'
        else 'loser'
      end
      where game_id = p_game_id
        and segment_id = v_segment.id;

      update public.wc_segments
      set rating = (v_result ->> 'ratingStars')::numeric
      where game_id = p_game_id
        and id = v_segment.id;

      select array_agg(wrestler_id order by wrestler_id)
      into v_winners
      from public.wc_match_participants
      where game_id = p_game_id
        and segment_id = v_segment.id
        and side = v_winning_side;

      select count(*)
      into v_title_count
      from public.wc_match_titles
      where game_id = p_game_id
        and segment_id = v_segment.id;

      if v_title_count > 1 then
        raise exception 'A match can have only one title at stake.';
      end if;

      if v_title_count = 1 then
        select t.*
        into v_title
        from public.wc_match_titles mt
        join public.wc_game_titles t
          on t.game_id = mt.game_id
         and t.id = mt.title_id
        where mt.game_id = p_game_id
          and mt.segment_id = v_segment.id
        for update of t;

        if not found then
          raise exception 'The match title could not be found.';
        end if;

        if not v_title.is_active
           or v_title.brand_id is distinct from v_event.brand_id
           or v_title.category = 'mitb' then
          raise exception 'The selected title is unavailable for this match.';
        end if;

        v_expected_holders := case
          when v_title.division = 'tag_team' then 2
          else 1
        end;

        if exists (
          select 1
          from public.wc_match_participants
          where game_id = p_game_id
            and segment_id = v_segment.id
          group by side
          having count(*) <> v_expected_holders
        ) then
          raise exception 'The match teams do not match the title division.';
        end if;

        if v_title.gender in ('male', 'female')
           and exists (
             select 1
             from public.wc_match_participants mp
             join public.wc_game_wrestlers w
               on w.game_id = mp.game_id
              and w.id = mp.wrestler_id
             where mp.game_id = p_game_id
               and mp.segment_id = v_segment.id
               and w.gender <> v_title.gender
           ) then
          raise exception 'The participants do not match the title gender.';
        end if;

        select count(*)
        into v_reign_count
        from public.wc_title_reigns
        where game_id = p_game_id
          and title_id = v_title.id
          and lost_tick is null;

        if v_reign_count > 1 then
          raise exception 'The title has multiple active reigns.';
        end if;

        select *
        into v_reign
        from public.wc_title_reigns
        where game_id = p_game_id
          and title_id = v_title.id
          and lost_tick is null
        for update;

        v_has_reign := found;
        v_holders := null;

        if v_has_reign then
          select array_agg(wrestler_id order by wrestler_id)
          into v_holders
          from public.wc_reign_holders
          where game_id = p_game_id
            and reign_id = v_reign.id;

          if coalesce(cardinality(v_holders), 0) <> v_expected_holders then
            raise exception 'The current reign has an invalid number of champions.';
          end if;

          select
            count(*),
            count(distinct mp.side)
          into v_holder_count, v_holder_sides
          from public.wc_reign_holders rh
          join public.wc_match_participants mp
            on mp.game_id = rh.game_id
           and mp.wrestler_id = rh.wrestler_id
           and mp.segment_id = v_segment.id
          where rh.game_id = p_game_id
            and rh.reign_id = v_reign.id;

          if v_holder_count <> v_expected_holders
             or v_holder_sides <> 1 then
            raise exception 'All current champions must participate on the same side.';
          end if;
        end if;

        update public.wc_match_titles
        set is_defense = v_has_reign
        where game_id = p_game_id
          and segment_id = v_segment.id
          and title_id = v_title.id;

        if v_has_reign and v_holders = v_winners then
          insert into public.wc_title_defenses (
            game_id,
            reign_id,
            segment_id
          )
          values (
            p_game_id,
            v_reign.id,
            v_segment.id
          );
        else
          if v_has_reign then
            update public.wc_title_reigns
            set
              lost_tick = v_event.tick,
              lost_segment_id = v_segment.id
            where game_id = p_game_id
              and id = v_reign.id;
          end if;

          v_new_reign_id := pg_catalog.gen_random_uuid();

          insert into public.wc_title_reigns (
            id,
            game_id,
            title_id,
            won_tick,
            won_segment_id
          )
          values (
            v_new_reign_id,
            p_game_id,
            v_title.id,
            v_event.tick,
            v_segment.id
          );

          insert into public.wc_reign_holders (
            game_id,
            reign_id,
            wrestler_id
          )
          select
            p_game_id,
            v_new_reign_id,
            winner.wrestler_id
          from unnest(v_winners) as winner(wrestler_id);
        end if;
      end if;
    else
      v_result := p_results -> 'promos' -> v_segment.id::text;

      update public.wc_promos
set
  rating_id = v_result ->> 'ratingId',

  reported_money_change = case
    when promo_type_id = 'ad_break'
         and v_settings.finances_enabled
      then nullif(
        v_result #>> '{effects,moneyChange}',
        ''
      )::bigint
    else null
  end,

  reported_fan_change = case
    when promo_type_id in ('charity', 'invasion')
         and v_settings.fans_enabled
      then nullif(
        v_result #>> '{effects,fansChange}',
        ''
      )::bigint
    else null
  end

where game_id = p_game_id
  and segment_id = v_segment.id;

      if v_segment.promo_type_id = 'turn' then
        update public.wc_game_wrestlers w
        set role = case
          when w.role = 'face' then 'heel'
          else 'face'
        end
        where w.game_id = p_game_id
          and exists (
            select 1
            from public.wc_promo_participants pp
            where pp.game_id = w.game_id
              and pp.wrestler_id = w.id
              and pp.segment_id = v_segment.id
              and pp.role = 'initiator'
          );
      end if;

      if v_segment.promo_type_id = 'class_change' then
        update public.wc_game_wrestlers w
        set
          primary_class = w.secondary_class,
          secondary_class = w.primary_class
        where w.game_id = p_game_id
          and exists (
            select 1
            from public.wc_promo_participants pp
            where pp.game_id = w.game_id
              and pp.wrestler_id = w.id
              and pp.segment_id = v_segment.id
              and pp.role = 'initiator'
          );
      end if;
    end if;

    -- Apply rivalry actions in the same order as the card.
    v_segment_feud_ids := array[]::uuid[];

    if v_segment.kind = 'match'
       or coalesce(
         v_segment.promo_type_id in ('call_out', 'tag_call_out'),
         false
       ) then
      for v_feud_result in
        select item.value
        from jsonb_array_elements(
          public.wc_mygm_result_feud_actions(
            p_results,
            v_segment.id
          )
        ) with ordinality as item(value, position)
        order by item.position
      loop
    v_action := v_feud_result ->> 'action';

    if v_action is null or v_action = 'none' then
      continue;
    end if;

    v_via_interference := false;

    if v_action = 'create' then
      v_feud_kind := v_feud_result ->> 'kind';
      v_feud_members := v_feud_result -> 'members';

      if exists (
        select 1
        from jsonb_array_elements(v_feud_members) as member(value)
        where not exists (
          select 1
          from public.wc_game_wrestlers w
          where w.game_id = p_game_id
            and w.id::text = member.value ->> 'wrestlerId'
        )
      ) then
        raise exception 'A rivalry participant does not belong to this career.';
      end if;
    else
      v_reference := v_feud_result ->> 'feudId';

      if v_created_feuds ? v_reference then
        v_feud_id := (v_created_feuds ->> v_reference)::uuid;
      elsif v_reference ~* (
        '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-'
        || '[0-9a-f]{4}-[0-9a-f]{12}$'
      ) then
        v_feud_id := v_reference::uuid;
      else
        raise exception 'The referenced rivalry has not been created.';
      end if;

      select *
      into v_feud
      from public.wc_feuds
      where game_id = p_game_id
        and id = v_feud_id
        and status = 'active'
      for update;

      if not found then
        raise exception 'The selected rivalry is no longer active.';
      end if;

      if v_feud.kind not in ('singles', 'tag_team') then
        raise exception 'This rivalry type is unsupported in show results.';
      end if;

      v_feud_kind := v_feud.kind;

      select jsonb_agg(
        jsonb_build_object(
          'wrestlerId', wrestler_id::text,
          'side', side
        )
        order by side, wrestler_id
      )
      into v_feud_members
      from public.wc_feud_members
      where game_id = p_game_id
        and feud_id = v_feud_id;
    end if;

    select
      array_agg(member.value ->> 'wrestlerId'
        order by member.value ->> 'wrestlerId')
        filter (where member.value ->> 'side' = '1'),
      array_agg(member.value ->> 'wrestlerId'
        order by member.value ->> 'wrestlerId')
        filter (where member.value ->> 'side' = '2')
    into v_first_ids, v_second_ids
    from jsonb_array_elements(v_feud_members) as member(value);

    v_expected_side_size := case
      when v_feud_kind = 'tag_team' then 2
      else 1
    end;

    if coalesce(cardinality(v_first_ids), 0) <> v_expected_side_size
       or coalesce(cardinality(v_second_ids), 0) <> v_expected_side_size then
      raise exception 'The rivalry sides have invalid participant counts.';
    end if;

    v_compatible := false;

    if v_segment.kind = 'match' then
      with match_sides as (
        select
          side,
          array_agg(wrestler_id::text order by wrestler_id::text) as ids
        from public.wc_match_participants
        where game_id = p_game_id
          and segment_id = v_segment.id
        group by side
      )
      select exists (
        select 1
        from match_sides first_side
        cross join match_sides second_side
        where first_side.side <> second_side.side
          and first_side.ids = v_first_ids
          and second_side.ids = v_second_ids
      )
      into v_compatible;

      if not v_compatible and v_feud_kind = 'singles' then
        select exists (
          select 1
          from public.wc_segment_interferences i
          where i.game_id = p_game_id
            and i.segment_id = v_segment.id
            and (
              (
                i.wrestler_id::text = v_first_ids[1]
                and i.target_wrestler_id::text = v_second_ids[1]
              )
              or (
                i.wrestler_id::text = v_second_ids[1]
                and i.target_wrestler_id::text = v_first_ids[1]
              )
            )
        )
        into v_via_interference;

        v_compatible := v_via_interference;
      end if;
    else
      select
        array_agg(wrestler_id::text order by wrestler_id::text)
          filter (where role = 'initiator'),
        array_agg(wrestler_id::text order by wrestler_id::text)
          filter (where role = 'target')
      into v_initiator_ids, v_target_ids
      from public.wc_promo_participants
      where game_id = p_game_id
        and segment_id = v_segment.id;

      v_compatible := coalesce(
        (
          v_first_ids = v_initiator_ids
          and v_second_ids = v_target_ids
        )
        or (
          v_first_ids = v_target_ids
          and v_second_ids = v_initiator_ids
        ),
        false
      );
    end if;

    if not v_compatible then
      raise exception
        'The rivalry participants do not match opposing sides in this segment.';
    end if;

    if v_action = 'create' then
      if exists (
        select 1
        from public.wc_feuds f
        cross join lateral (
          select
            array_agg(fm.wrestler_id::text order by fm.wrestler_id::text)
              filter (where fm.side = 1) as first_ids,
            array_agg(fm.wrestler_id::text order by fm.wrestler_id::text)
              filter (where fm.side = 2) as second_ids
          from public.wc_feud_members fm
          where fm.game_id = f.game_id
            and fm.feud_id = f.id
        ) members
        where f.game_id = p_game_id
          and f.status = 'active'
          and f.kind = v_feud_kind
          and (
            (
              members.first_ids = v_first_ids
              and members.second_ids = v_second_ids
            )
            or (
              members.first_ids = v_second_ids
              and members.second_ids = v_first_ids
            )
          )
      ) then
        raise exception 'These participants already have an active rivalry.';
      end if;

      v_feud_id := pg_catalog.gen_random_uuid();

      insert into public.wc_feuds (
        id,
        game_id,
        kind,
        level,
        status,
        started_tick
      )
      values (
        v_feud_id,
        p_game_id,
        v_feud_kind,
        1,
        'active',
        v_event.tick
      );

      insert into public.wc_feud_members (
        game_id,
        feud_id,
        wrestler_id,
        side
      )
      select
        p_game_id,
        v_feud_id,
        (member.value ->> 'wrestlerId')::uuid,
        (member.value ->> 'side')::smallint
      from jsonb_array_elements(v_feud_members) as member(value);

      v_created_feuds := v_created_feuds || jsonb_build_object(
        case
          when p_results ->> 'version' = '1'
            then 'draft:' || v_segment.id::text
          else
            'draft:' || v_segment.id::text
            || ':' || (v_feud_result ->> 'id')
        end,
        v_feud_id::text
      );

      v_log_kind := case
        when v_via_interference then 'interference'
        else v_segment.kind
      end;

      v_log_level := 1;
    elsif v_action = 'increase' then
      if v_feud.level >= 4 then
        raise exception 'This rivalry has already reached level 4.';
      end if;

      v_log_level := v_feud.level + 1;
      v_log_kind := 'level_change';

      update public.wc_feuds
      set level = v_log_level
      where game_id = p_game_id
        and id = v_feud_id;
    else
      v_log_level := v_feud.level;
      v_log_kind := 'resolution';

      update public.wc_feuds
      set
        status = 'resolved',
        ended_tick = v_event.tick,
        winning_side = (v_feud_result ->> 'winningSide')::smallint
      where game_id = p_game_id
        and id = v_feud_id;
    end if;

    if v_feud_id = any(v_segment_feud_ids) then
      raise exception
        'A rivalry can receive only one action per segment.';
    end if;

    v_segment_feud_ids := array_append(
      v_segment_feud_ids,
      v_feud_id
    );

    -- Keep the first rivalry as the legacy primary reference.
    -- All actions are recorded in wc_feud_log.
    if cardinality(v_segment_feud_ids) = 1 then
      update public.wc_segments
      set feud_id = v_feud_id
      where game_id = p_game_id
        and id = v_segment.id;
    end if;

    insert into public.wc_feud_log (
      id,
      game_id,
      feud_id,
      tick,
      segment_id,
      kind,
      new_level,
      notes
    )
    values (
      pg_catalog.gen_random_uuid(),
      p_game_id,
      v_feud_id,
      v_event.tick,
      v_segment.id,
      v_log_kind,
      v_log_level,
      'Recorded when the show was closed.'
    );
      end loop;
    end if;
  end loop;

  -- Settle directly to the final balance reported by the user.
  -- Promo amounts are informational and are not added here.
  if v_settings.finances_enabled then
    select
      v_settings.initial_money::numeric
      + coalesce(sum(amount::numeric), 0)
    into v_current_balance
    from public.wc_money_movements
    where game_id = p_game_id;

    v_final_balance := (p_results #>> '{show,finalMoney}')::numeric;
    v_difference := v_final_balance - v_current_balance;

    if v_difference <> 0 then
      insert into public.wc_money_movements (
        id,
        game_id,
        tick,
        event_id,
        category,
        amount,
        description
      )
      values (
        pg_catalog.gen_random_uuid(),
        p_game_id,
        v_event.tick,
        p_event_id,
        'show_settlement',
        v_difference::bigint,
        'Adjustment to the final money balance reported after the show.'
      );
    end if;
  end if;

  if v_settings.fans_enabled then
    select
      v_settings.initial_fans::numeric
      + coalesce(sum(amount::numeric), 0)
    into v_current_balance
    from public.wc_fan_movements
    where game_id = p_game_id;

    v_final_balance := (p_results #>> '{show,finalFans}')::numeric;
    v_difference := v_final_balance - v_current_balance;

    if v_difference <> 0 then
      insert into public.wc_fan_movements (
        id,
        game_id,
        tick,
        event_id,
        amount,
        description
      )
      values (
        pg_catalog.gen_random_uuid(),
        p_game_id,
        v_event.tick,
        p_event_id,
        v_difference::bigint,
        'Adjustment to the final fan total reported after the show.'
      );
    end if;
  end if;

  -- PostgreSQL calculates the average from the saved match ratings.
  select avg(rating)
  into v_show_rating
  from public.wc_segments
  where game_id = p_game_id
    and event_id = p_event_id
    and kind = 'match';

  update public.wc_events
  set
    rating = round(v_show_rating, 2),
    status = 'completed',
    completed_at = now(),
    results_payload = p_results
  where game_id = p_game_id
    and id = p_event_id;

  update public.wc_games
  set current_tick = current_tick + 1
  where id = p_game_id;

  return p_event_id;
end;

$legacy$;

CREATE OR REPLACE FUNCTION public.wc_mygm_result_feud_actions(p_results jsonb, p_segment_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  v_version text;
  v_raw jsonb;
  v_entry jsonb;
  v_actions jsonb := '[]'::jsonb;
  v_action_id text;
begin
  v_version := p_results ->> 'version';
  v_raw := p_results -> 'feuds' -> p_segment_id::text;

  if v_version = '1' then
    if jsonb_typeof(v_raw) is distinct from 'object' then
      raise exception
        'Choose a rivalry outcome for every match and Call Out.';
    end if;

    return jsonb_build_array(
      v_raw || jsonb_build_object('id', p_segment_id::text)
    );
  end if;

  if v_version is distinct from '2' then
    raise exception 'The results payload version is unsupported.';
  end if;

  if jsonb_typeof(v_raw) is distinct from 'array' then
    raise exception 'Each rivalry segment requires a list of actions.';
  end if;

  if jsonb_array_length(v_raw) = 0 then
    raise exception
      'Choose no rivalry change or add at least one rivalry action.';
  end if;

  for v_entry in
    select item.value
    from jsonb_array_elements(v_raw) as item(value)
  loop
    if jsonb_typeof(v_entry) is distinct from 'object' then
      raise exception 'Every rivalry action must be an object.';
    end if;

    v_action_id := v_entry ->> 'id';

    if jsonb_typeof(v_entry -> 'id') is distinct from 'string'
       or coalesce(v_action_id, '') !~* (
         '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-'
         || '[0-9a-f]{4}-[0-9a-f]{12}$'
       ) then
      raise exception 'Every rivalry action requires a valid identifier.';
    end if;

    v_actions := v_actions || jsonb_build_array(
      v_entry || jsonb_build_object(
        'id',
        (v_action_id::uuid)::text
      )
    );
  end loop;

  if jsonb_array_length(v_actions) > 1
     and exists (
       select 1
       from jsonb_array_elements(v_actions) as item(value)
       where item.value ->> 'action' = 'none'
     ) then
    raise exception
      'No rivalry change cannot be combined with other rivalry actions.';
  end if;

  return v_actions;
end;
$function$


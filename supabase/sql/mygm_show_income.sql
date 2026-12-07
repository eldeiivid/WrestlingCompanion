-- Show income accounting, payload version 3.
-- Run in Supabase SQL Editor BEFORE deploying the matching frontend.
-- Preserves signatures, permissions, security attributes and all unrelated logic.
-- Versions 1/2 retain their original net/final-balance semantics.
-- No historical shows or movements are changed.
begin;

do $migration$
declare
  v_oid oid;
  v_source text;
  v_new text;
  v_definition text;
  v_start integer;
  v_end integer;
  v_name text;
  v_patched integer := 0;
  v_finance text := $finance$
  -- wc_show_income_v3: deduct the actual card once and record gross income.
  if v_settings.finances_enabled then
    select v_settings.initial_money::numeric + coalesce(sum(amount::numeric), 0)
    into v_current_balance from public.wc_money_movements where game_id = p_game_id;

    if p_results ->> 'version' = '3' then
      select coalesce(sum(cost::numeric), 0) into v_card_cost
      from public.wc_segments where game_id = p_game_id and event_id = p_event_id;
      v_income := (p_results #>> '{show,moneyIncome}')::numeric;

      -- The validator already checked the amounts and stale balance, under
      -- the existing career/event/segment locks held by this function.
      -- Both entries retain the existing category so the Budget origin
      -- classifier recognizes them, with or without the resources migration.
      if v_card_cost > 0 then
        insert into public.wc_money_movements
          (id, game_id, tick, event_id, category, amount, description)
        values (pg_catalog.gen_random_uuid(), p_game_id, v_event.tick,
          p_event_id, 'show_settlement', (-v_card_cost)::bigint,
          'Show card cost deducted when the show was closed.');
      end if;
      if v_income > 0 then
        insert into public.wc_money_movements
          (id, game_id, tick, event_id, category, amount, description)
        values (pg_catalog.gen_random_uuid(), p_game_id, v_event.tick,
          p_event_id, 'show_settlement', v_income::bigint,
          'Show income before card costs, including reported promo income.');
      end if;
    else
      -- Legacy payloads already report their final/net balance.
      v_final_balance := (p_results #>> '{show,finalMoney}')::numeric;
      v_difference := v_final_balance - v_current_balance;
      if v_difference <> 0 then
        insert into public.wc_money_movements
          (id, game_id, tick, event_id, category, amount, description)
        values (pg_catalog.gen_random_uuid(), p_game_id, v_event.tick,
          p_event_id, 'show_settlement', v_difference::bigint,
          'Adjustment to the final money balance reported after the show.');
      end if;
    end if;
  end if;

$finance$;
  v_validation text := $validation$
    -- wc_show_income_v3: gross income and optimistic balance verification.
    if p_results ->> 'version' = '3' then
      if p_results -> 'show' ? 'moneyChange' then
        raise exception 'Version 3 uses Show income, not net money change.';
      end if;
      if jsonb_typeof(p_results #> '{show,moneyIncome}') is distinct from 'string'
        or coalesce(p_results #>> '{show,moneyIncome}', '') !~ '^(0|[1-9][0-9]*)$'
        or length(p_results #>> '{show,moneyIncome}') > 19 then
        raise exception 'Enter a nonnegative whole-number Show income.';
      end if;
      if jsonb_typeof(p_results #> '{show,expectedMoney}') is distinct from 'string'
        or coalesce(p_results #>> '{show,expectedMoney}', '') !~ '^(0|[1-9][0-9]*)$'
        or length(p_results #>> '{show,expectedMoney}') > 19 then
        raise exception 'The opening budget snapshot is invalid. Reload booking.';
      end if;
      if jsonb_typeof(p_results #> '{show,expectedCardCost}') is distinct from 'string'
        or coalesce(p_results #>> '{show,expectedCardCost}', '') !~ '^(0|[1-9][0-9]*)$'
        or length(p_results #>> '{show,expectedCardCost}') > 19 then
        raise exception 'The card cost snapshot is invalid. Reload booking.';
      end if;
      v_income := (p_results #>> '{show,moneyIncome}')::numeric;
      if v_income > 9223372036854775807::numeric
        or v_total_cost < 0 or v_total_cost > 9223372036854775807::numeric then
        raise exception 'The Show income or card cost is outside the supported range.';
      end if;
      if (p_results #>> '{show,expectedMoney}')::numeric <> v_current_balance then
        raise exception 'The budget changed while results were open. Reload booking before closing the show.';
      end if;
      if (p_results #>> '{show,expectedCardCost}')::numeric <> v_total_cost then
        raise exception 'The card cost changed while results were open. Reload booking before closing the show.';
      end if;
      if v_final_balance <> v_current_balance - v_total_cost + v_income then
        raise exception 'The final budget must equal the opening budget minus card cost plus Show income.';
      end if;
    end if;

$validation$;
begin
  foreach v_name in array array['wc_mygm_result_feud_actions', 'wc_validate_mygm_show_results', 'wc_close_mygm_show'] loop
    v_oid := pg_catalog.to_regprocedure('public.' || v_name ||
      case when v_name = 'wc_mygm_result_feud_actions' then '(jsonb,uuid)' else '(uuid,uuid,jsonb)' end);
    if v_oid is null then raise exception 'Required function % is missing.', v_name; end if;
    select prosrc into v_source from pg_catalog.pg_proc where oid = v_oid;
    if strpos(v_source, 'wc_show_income_v3') > 0 then
      v_patched := v_patched + 1;
      continue;
    end if;
    v_new := replace(v_source, E'\r\n', E'\n');

    if v_name = 'wc_mygm_result_feud_actions' then
      if strpos(v_new, 'if v_version is distinct from ''2'' then') = 0 then
        raise exception 'Unexpected rivalry action parser definition. Review it before applying this migration.';
      end if;
      v_new := replace(v_new, 'if v_version is distinct from ''2'' then',
        E'-- wc_show_income_v3: versions 2 and 3 share rivalry action arrays.\n  if v_version is null or v_version not in (''2'', ''3'') then');
    elsif v_name = 'wc_validate_mygm_show_results' then
      if strpos(v_new, 'not in (''1'', ''2'')') = 0
        or strpos(v_new, 'v_total_cost > v_current_balance') = 0 then
        raise exception 'Unexpected validator definition. Review it before applying this migration.';
      end if;
      v_new := replace(v_new, 'not in (''1'', ''2'')', 'not in (''1'', ''2'', ''3'')');
      -- Insert at the unique money settlement check, before the fans section.
      v_start := strpos(v_new, '    v_difference := v_final_balance - v_current_balance;');
      if v_start = 0 then raise exception 'Money validation anchor is missing.'; end if;
      v_new := overlay(v_new placing v_validation from v_start for 0);
      v_new := replace(v_new, '  v_current_balance numeric;', E'  v_income numeric;\n  v_current_balance numeric;');
    else
      v_start := strpos(v_new, '  -- Settle directly to the final balance reported by the user.');
      v_end := strpos(v_new, '  if v_settings.fans_enabled then');
      if v_start = 0 or v_end <= v_start
        or strpos(v_new, 'v_event.results_payload = p_results') = 0
        or strpos(v_new, 'wc_validate_mygm_show_results') = 0 then
        raise exception 'Unexpected close definition. Review it before applying this migration.';
      end if;
      v_new := substring(v_new from 1 for v_start - 1) || v_finance || substring(v_new from v_end);
      v_new := replace(v_new, '  v_current_balance numeric;', E'  v_card_cost numeric;\n  v_income numeric;\n  v_current_balance numeric;');
    end if;

    if v_name <> 'wc_mygm_result_feud_actions' and strpos(v_new, E'  v_income numeric;\n') = 0 then
      raise exception 'Financial variable declaration anchor is missing in %.', v_name;
    end if;
    -- Preserve the real installed function's attributes instead of guessing
    -- SECURITY, volatility, configuration or grants from a pasted body.
    v_definition := pg_catalog.pg_get_functiondef(v_oid);
    v_definition := replace(v_definition, v_source, v_new);
    execute v_definition;
  end loop;
  raise notice 'Show income version 3 installed (% functions already patched).', v_patched;
end;
$migration$;

notify pgrst, 'reload schema';
commit;

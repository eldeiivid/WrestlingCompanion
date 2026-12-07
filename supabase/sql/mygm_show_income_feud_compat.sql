-- Follow-up for projects that already applied the original show-income SQL.
-- Versions 2 and 3 use the same rivalry action array format.
-- Preserves the real function definition and all its existing validations.
begin;
do $migration$
declare
  v_oid oid := pg_catalog.to_regprocedure('public.wc_mygm_result_feud_actions(jsonb,uuid)');
  v_source text;
  v_new text;
begin
  if v_oid is null then raise exception 'The rivalry action parser is missing.'; end if;
  select prosrc into v_source from pg_catalog.pg_proc where oid = v_oid;
  if strpos(v_source, 'wc_show_income_v3') > 0 then
    raise notice 'The rivalry action parser already supports version 3.';
    return;
  end if;
  if strpos(v_source, 'if v_version is distinct from ''2'' then') = 0 then
    raise exception 'Unexpected rivalry action parser definition. Review it before applying this migration.';
  end if;
  v_new := replace(v_source, 'if v_version is distinct from ''2'' then',
    E'-- wc_show_income_v3: versions 2 and 3 share rivalry action arrays.\n  if v_version is null or v_version not in (''2'', ''3'') then');
  execute replace(pg_catalog.pg_get_functiondef(v_oid), v_source, v_new);
end;
$migration$;
notify pgrst, 'reload schema';
commit;

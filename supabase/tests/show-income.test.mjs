// Local PostgreSQL only; exercises the supplied close/validator bodies and
// the real resources movement triggers and the real rivalry action parser.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import net from 'node:net';
import pg from './runtime/node_modules/pg/lib/index.js';
import { initdb, pg_ctl } from './runtime/node_modules/@embedded-postgres/windows-x64/dist/index.js';

const root = new URL('./', import.meta.url);
const dataDir = fileURLToPath(new URL(`pgdata/${randomUUID()}/`, root));
const owner = '20000000-0000-0000-0000-000000000001';
const execFile = (file, args) => new Promise((resolve, reject) => {
  const child = spawn(file, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  child.stdout.on('data', value => output += value);
  child.stderr.on('data', value => output += value);
  child.on('error', reject);
  child.on('exit', code => code === 0 ? resolve(output) : reject(new Error(output)));
});
const listener = net.createServer();
await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
const port = listener.address().port;
await new Promise(resolve => listener.close(resolve));
await mkdir(dataDir, { recursive: true });
await execFile(initdb, ['-D', dataDir, '-U', 'postgres', '-A', 'trust', '--locale=C', '--encoding=UTF8']);
await execFile(pg_ctl, ['-D', dataDir, '-l', `${dataDir}/server.log`, '-o', `-h 127.0.0.1 -p ${port}`, '-w', 'start']);
const client = new pg.Client({ host: '127.0.0.1', port, user: 'postgres', database: 'postgres' });
await client.connect();
let passed = 0;
async function check(name, callback) {
  await client.query('begin');
  try { await callback(); passed++; console.log(`PASS ${name}`); }
  finally { await client.query('rollback'); }
}
async function seed(budget = '150000', cost = '81250', finances = true) {
  const game = randomUUID(), event = randomUUID(), brand = randomUUID();
  const segments = [randomUUID(), randomUUID()];
  await client.query(`insert into public.wc_games(id,owner_id,name,mode,current_tick) values($1,$2,'Show income test','mygm',3)`, [game, owner]);
  await client.query(`insert into public.wc_mygm_settings(game_id,finances_enabled,fans_enabled,initial_money,initial_fans) values($1,$2,true,$3,100)`, [game, finances, budget]);
  await client.query(`insert into public.wc_events(id,game_id,name,tick,status,brand_id) values($1,$2,'Week 3',3,'confirmed',$3)`, [event, game, brand]);
  for (const [index, segment] of segments.entries()) {
    await client.query(`insert into public.wc_segments(id,game_id,event_id,kind,position,cost) values($1,$2,$3,'match',$4,$5)`, [segment, game, event, index + 1, index === 0 ? cost : '0']);
    await client.query(`insert into public.wc_matches(segment_id,game_id) values($1,$2)`, [segment, game]);
    for (const side of [1, 2]) {
      const wrestler = randomUUID();
      await client.query(`insert into public.wc_game_wrestlers(id,game_id) values($1,$2)`, [wrestler, game]);
      await client.query(`insert into public.wc_roster_memberships(id,game_id,wrestler_id,brand_id,joined_tick) values($1,$2,$3,$4,1)`, [randomUUID(), game, wrestler, brand]);
      await client.query(`insert into public.wc_match_participants(game_id,segment_id,wrestler_id,side) values($1,$2,$3,$4)`, [game, segment, wrestler, side]);
    }
  }
  await client.query('set local role authenticated');
  await client.query("select set_config('request.jwt.claim.sub',$1,true)", [owner]);
  const payload = { version: 3, eventId: event, matches: Object.fromEntries(segments.map(id => [id, { winningSide: 1, ratingStars: 4 }])), promos: {},
    feuds: Object.fromEntries(segments.map(id => [id, [{ id: randomUUID(), action: 'none' }]])),
    show: { moneyIncome: '50000', expectedMoney: budget, expectedCardCost: cost, finalMoney: (BigInt(budget) - BigInt(cost) + 50000n).toString(), fansChange: '5', finalFans: '105' } };
  return { game, event, segments, payload };
}
const close = fixture => client.query('select public.wc_close_mygm_show($1,$2,$3)', [fixture.game, fixture.event, fixture.payload]);
const balance = async fixture => (await client.query(`select (s.initial_money::numeric + coalesce(sum(m.amount),0))::text as total
  from public.wc_mygm_settings s left join public.wc_money_movements m on m.game_id=s.game_id where s.game_id=$1 group by s.initial_money`, [fixture.game])).rows[0].total;

try {
  await client.query(await readFile(new URL('fixture_resources.sql', root), 'utf8'));
  await client.query(`
    alter table public.wc_events add column brand_id uuid, add column rating numeric, add column completed_at timestamptz;
    alter table public.wc_roster_memberships add column wrestler_id uuid, add column brand_id uuid, add column joined_tick integer, add column left_tick integer, add column contract_end_tick integer;
    create table public.wc_segments(id uuid primary key,game_id uuid,event_id uuid,kind text,position integer,cost bigint,rating numeric,feud_id uuid);
    create table public.wc_matches(segment_id uuid,game_id uuid,outcome text);
    create table public.wc_match_participants(game_id uuid,segment_id uuid,wrestler_id uuid,side smallint,result text);
    create table public.wc_promos(segment_id uuid,game_id uuid,promo_type_id text,rating_id text,reported_money_change bigint,reported_fan_change bigint);
    create table public.wc_promo_participants(game_id uuid,segment_id uuid,wrestler_id uuid,role text);
    create table public.wc_segment_interferences(game_id uuid,segment_id uuid,wrestler_id uuid,target_wrestler_id uuid);
    create table public.wc_game_wrestlers(id uuid,game_id uuid,role text,primary_class text,secondary_class text,in_ring_skill integer);
    create table public.wc_match_titles(game_id uuid,segment_id uuid,title_id uuid,is_defense boolean);
    create table public.wc_game_titles(id uuid,game_id uuid,brand_id uuid,is_active boolean,category text,division text,gender text);
    create table public.wc_title_reigns(id uuid,game_id uuid,title_id uuid,won_tick integer,lost_tick integer,won_segment_id uuid,lost_segment_id uuid);
    create table public.wc_reign_holders(game_id uuid,reign_id uuid,wrestler_id uuid);
    create table public.wc_title_defenses(game_id uuid,reign_id uuid,segment_id uuid);
    create table public.wc_feuds(id uuid,game_id uuid,kind text,level smallint,status text,started_tick integer,ended_tick integer,winning_side smallint);
    create table public.wc_feud_members(game_id uuid,feud_id uuid,wrestler_id uuid,side smallint);
    create table public.wc_feud_log(id uuid,game_id uuid,feud_id uuid,tick integer,segment_id uuid,kind text,new_level smallint,notes text);
    create table public.wc_match_ratings(stars numeric);
    insert into public.wc_match_ratings values(4);
    grant select,insert,update,delete on all tables in schema public to authenticated;
  `);
  await client.query(await readFile(new URL('fixtures/show_income_legacy.sql', root), 'utf8'));
  await client.query(await readFile(new URL('../sql/mygm_resources.sql', root), 'utf8'));
  const followup = await readFile(new URL('../sql/mygm_show_income_feud_compat.sql', root), 'utf8');
  await client.query('begin');
  const parserArgs = [{ version: 3, feuds: { '00000000-0000-0000-0000-000000000001': [{ id: randomUUID(), action: 'none' }] } }, '00000000-0000-0000-0000-000000000001'];
  await client.query('savepoint legacy_parser');
  await assert.rejects(client.query('select public.wc_mygm_result_feud_actions($1,$2)', parserArgs), /version is unsupported/);
  await client.query('rollback to savepoint legacy_parser');
  await client.query('rollback');
  await client.query(followup);
  assert.equal((await client.query('select public.wc_mygm_result_feud_actions($1,$2) as actions', parserArgs)).rows[0].actions[0].action, 'none');
  await client.query(followup); // A repeated follow-up is harmless.
  // Restore the supplied parser so the complete migration must patch it too.
  await client.query(await readFile(new URL('fixtures/show_income_legacy.sql', root), 'utf8'));
  const migration = await readFile(new URL('../sql/mygm_show_income.sql', root), 'utf8');
  await client.query(migration);
  await client.query(migration); // Reapplying preserves the patched definitions.

  await check('real rivalry parser supports version 1, 2 and 3 and retains validation', async () => {
    const segment = randomUUID();
    for (const version of [1, 2, 3]) {
      const action = { id: randomUUID(), action: 'none' };
      const payload = { version, feuds: { [segment]: version === 1 ? action : [action] } };
      const result = await client.query('select public.wc_mygm_result_feud_actions($1,$2) as actions', [payload, segment]);
      assert.equal(result.rows[0].actions[0].action, 'none');
    }
    for (const [payload, pattern] of [
      [{ version: 3, feuds: { [segment]: [] } }, /Choose no rivalry change/],
      [{ version: 3, feuds: { [segment]: [{ id: 'bad', action: 'none' }] } }, /valid identifier/],
      [{ version: 4, feuds: {} }, /version is unsupported/],
    ]) {
      await client.query('savepoint parser_error');
      await assert.rejects(client.query('select public.wc_mygm_result_feud_actions($1,$2)', [payload, segment]), pattern);
      await client.query('rollback to savepoint parser_error');
    }
  });

  await check('150000 - 81250 + 50000 = 118750, with separate costs and income', async () => {
    const fixture = await seed(); await close(fixture);
    assert.equal(await balance(fixture), '118750');
    const movements = (await client.query('select amount::text,origin from public.wc_money_movements where event_id=$1 order by amount', [fixture.event])).rows;
    assert.deepEqual(movements, [{ amount: '-81250', origin: 'show_settlement' }, { amount: '50000', origin: 'show_settlement' }]);
    const overview = (await client.query("select public.wc_get_mygm_resource_overview($1,'money') as data", [fixture.game])).rows[0].data;
    assert.equal(overview.current_total, '118750');
    assert.equal(overview.weeks[2].decreases, '81250');
    assert.equal(overview.weeks[2].increases, '50000');
    assert.equal((await client.query('select current_tick from public.wc_games where id=$1', [fixture.game])).rows[0].current_tick, 4);
  });
  await check('retry records costs and income once and advances one week', async () => {
    const fixture = await seed(); await close(fixture); await close(fixture);
    assert.equal(await balance(fixture), '118750');
    assert.equal((await client.query('select count(*)::integer as n from public.wc_money_movements where event_id=$1', [fixture.event])).rows[0].n, 2);
    assert.equal((await client.query('select count(*)::integer as n from public.wc_fan_movements where event_id=$1', [fixture.event])).rows[0].n, 1);
    assert.equal((await client.query('select current_tick from public.wc_games where id=$1', [fixture.game])).rows[0].current_tick, 4);
  });
  await check('zero income still charges the card', async () => {
    const fixture = await seed(); fixture.payload.show.moneyIncome = '0'; fixture.payload.show.finalMoney = '68750';
    await close(fixture); assert.equal(await balance(fixture), '68750');
  });
  await check('equal costs and income have zero net but retain both movements', async () => {
    const fixture = await seed(); fixture.payload.show.moneyIncome = '81250'; fixture.payload.show.finalMoney = '150000';
    await close(fixture); assert.equal(await balance(fixture), '150000');
  });
  await check('zero cost/income creates no zero-valued money entries', async () => {
    const fixture = await seed('150000', '0'); fixture.payload.show.moneyIncome = '0'; fixture.payload.show.finalMoney = '150000';
    await close(fixture); assert.equal(await balance(fixture), '150000');
  });
  for (const [name, mutate, pattern] of [
    ['wrong final budget', p => p.show.finalMoney = '200000', /final budget must equal/],
    ['stale budget', p => p.show.expectedMoney = '149999', /budget changed/],
    ['stale card cost', p => p.show.expectedCardCost = '80000', /card cost changed/],
    ['negative income', p => p.show.moneyIncome = '-1', /Show income/],
    ['missing income', p => delete p.show.moneyIncome, /Show income/],
    ['mixed net/gross fields', p => p.show.moneyChange = '50000', /Version 3 uses/],
    ['bigint overflow', p => p.show.moneyIncome = '9223372036854775808', /outside the supported range/],
  ]) await check(`rejects ${name} without applying any results`, async () => {
    const fixture = await seed(); mutate(fixture.payload);
    await client.query('savepoint invalid'); await assert.rejects(close(fixture), pattern); await client.query('rollback to savepoint invalid');
    assert.equal(await balance(fixture), '150000');
    assert.equal((await client.query('select status from public.wc_events where id=$1', [fixture.event])).rows[0].status, 'confirmed');
  });
  await check('card must be affordable before receiving show income', async () => {
    const fixture = await seed('50000');
    await assert.rejects(close(fixture), /show cost exceeds/);
  });
  await check('legacy version 2 keeps its original final-balance semantics', async () => {
    const fixture = await seed(); fixture.payload.version = 2;
    fixture.payload.show = { moneyChange: '50000', finalMoney: '200000', fansChange: '5', finalFans: '105' };
    await close(fixture); assert.equal(await balance(fixture), '200000');
  });
  await check('finances disabled produces no money movements; fans continue normally', async () => {
    const fixture = await seed('0', '0', false);
    fixture.payload.show = { moneyIncome: '', expectedMoney: '', expectedCardCost: '', finalMoney: '', fansChange: '5', finalFans: '105' };
    await close(fixture); assert.equal(await balance(fixture), '0');
  });
  console.log(`Verified ${passed} local PostgreSQL integration groups. No live Supabase database was modified.`);
} finally {
  await client.end();
  await execFile(pg_ctl, ['-D', dataDir, '-w', '-m', 'fast', 'stop']);
}

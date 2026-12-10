// Local PostgreSQL only; exercises supabase/sql/mygm_record_book_show_main_event.sql
// against a minimal reconstruction of the tables it reads. No live Supabase database is touched.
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
const stranger = '20000000-0000-0000-0000-000000000002';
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
const as = user => client.query("select set_config('request.jwt.claim.sub',$1,true)", [user]);
const records = async (game, record, page = 1, size = 10) =>
  (await client.query('select public.wc_get_mygm_rating_records($1,$2,$3,$4) as r', [game, record, page, size])).rows[0].r;

// One career; shows are [{ tick, rating, segments: [{ kind, position, rating, outcome, sides: [[name, result]...] }] }]
async function seed(shows) {
  const game = randomUUID();
  await client.query(`insert into public.wc_games(id,owner_id,mode,current_tick) values($1,$2,'mygm',9)`, [game, owner]);
  const ids = [];
  for (const show of shows) {
    const event = randomUUID();
    ids.push(event);
    await client.query(`insert into public.wc_events(id,game_id,name,kind,tick,status,rating) values($1,$2,$3,'weekly',$4,'completed',$5)`,
      [event, game, `Week ${show.tick}`, show.tick, show.rating]);
    for (const segment of show.segments ?? []) {
      const id = randomUUID();
      segment.id = id;
      await client.query(`insert into public.wc_segments(id,game_id,event_id,kind,position,rating) values($1,$2,$3,$4,$5,$6)`,
        [id, game, event, segment.kind, segment.position, segment.rating ?? null]);
      if (segment.kind !== 'match') continue;
      await client.query(`insert into public.wc_matches(segment_id,game_id,outcome,format_id) values($1,$2,$3,'1v1')`,
        [id, game, segment.outcome ?? 'decisive']);
      for (const [index, side] of (segment.sides ?? []).entries()) {
        for (const [name, result] of side) {
          const wrestler = randomUUID();
          await client.query(`insert into public.wc_game_wrestlers(id,game_id,name,image_url) values($1,$2,$3,$4)`,
            [wrestler, game, name, `https://img.test/${name}.webp`]);
          await client.query(`insert into public.wc_match_participants(game_id,segment_id,wrestler_id,side,result) values($1,$2,$3,$4,$5)`,
            [game, id, wrestler, index + 1, result]);
        }
      }
    }
  }
  await client.query('set local role authenticated');
  await as(owner);
  return { game, ids };
}

try {
  await client.query(`
    create role authenticated nologin;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid;
    $$;
    grant usage on schema auth,public to authenticated;
    create table public.wc_games(id uuid primary key,owner_id uuid not null,mode text not null,current_tick integer not null);
    create table public.wc_events(id uuid primary key,game_id uuid not null,name text not null,kind text not null,
      tick integer not null,status text not null,rating numeric(3,2));
    create table public.wc_segments(id uuid primary key,game_id uuid not null,event_id uuid not null,
      position smallint not null,kind text not null,rating numeric(2,1));
    create table public.wc_match_formats(id text primary key,name text not null);
    create table public.wc_stipulations(id text primary key,name text not null);
    create table public.wc_matches(segment_id uuid primary key,game_id uuid not null,outcome text,format_id text not null,stipulation_id text);
    create table public.wc_game_wrestlers(id uuid primary key,game_id uuid not null,name text not null,image_url text);
    create table public.wc_match_participants(game_id uuid not null,segment_id uuid not null,wrestler_id uuid not null,
      side smallint not null,result text);
    insert into public.wc_match_formats values ('1v1','1 vs 1');
    grant select on all tables in schema public to authenticated;
  `);
  await client.query(await readFile(new URL('../sql/mygm_record_book_show_main_event.sql', root), 'utf8'));
  await client.query('grant execute on function public.wc_get_mygm_rating_records(uuid,text,integer,integer) to authenticated');

  await check('best shows carry their main event: the match with the highest position, promos after it do not count', async () => {
    const shows = [
      { tick: 1, rating: 3.5, segments: [
        { kind: 'match', position: 1, sides: [[['Opener A', 'winner']], [['Opener B', 'loser']]] },
        { kind: 'match', position: 2, sides: [[['Aj Styles', 'winner']], [['Aleister Black', 'loser']]] },
        { kind: 'promo', position: 3 },
      ] },
      { tick: 2, rating: 4, segments: [
        { kind: 'match', position: 1, outcome: 'draw', sides: [[['Kairi Sane', 'draw'], ['Chelsea Green', 'draw']], [['Iyo Sky', 'draw'], ['Flammer', 'draw']]] },
      ] },
    ];
    const { game, ids } = await seed(shows);
    const result = await records(game, 'best_shows');
    assert.deepEqual(result.items.map(i => [i.event.id, i.rank, Number(i.record_value)]), [[ids[1], 1, 4], [ids[0], 2, 3.5]]);
    const [best, second] = result.items;
    assert.equal(best.main_event.outcome, 'draw');
    assert.deepEqual(best.main_event.participants.map(p => `${p.side}:${p.name}`),
      ['1:Chelsea Green', '1:Kairi Sane', '2:Flammer', '2:Iyo Sky']);
    assert.equal(second.main_event.segment_id, shows[0].segments[1].id);
    assert.deepEqual(second.main_event.participants.map(p => [p.name, p.side, p.result, p.image_url]), [
      ['Aj Styles', 1, 'winner', 'https://img.test/Aj Styles.webp'],
      ['Aleister Black', 2, 'loser', 'https://img.test/Aleister Black.webp'],
    ]);
    assert.equal(best.match, null);
  });

  await check('a show without matches has a null main event', async () => {
    const { game } = await seed([{ tick: 1, rating: 2.5, segments: [{ kind: 'promo', position: 1 }] }]);
    const [item] = (await records(game, 'best_shows')).items;
    assert.equal(item.main_event, null);
  });

  await check('best matches keep their match block and get a null main event', async () => {
    const shows = [{ tick: 3, rating: 3, segments: [
      { kind: 'match', position: 1, rating: 4.5, sides: [[['Bayley', 'loser']], [['Alexa Bliss', 'winner']]] },
    ] }];
    const { game } = await seed(shows);
    const [item] = (await records(game, 'best_matches')).items;
    assert.equal(item.main_event, null);
    assert.equal(item.kind, 'match');
    assert.equal(item.match.segment_id, shows[0].segments[0].id);
    assert.equal(item.match.format_name, '1 vs 1');
    assert.deepEqual(item.match.participants.map(p => p.name), ['Bayley', 'Alexa Bliss']);
    assert.deepEqual(Object.keys(item).sort(), ['event', 'id', 'kind', 'main_event', 'match', 'rank', 'record_value']);
  });

  await check('pagination and ties are unchanged', async () => {
    const { game, ids } = await seed([1, 2, 3].map(tick => ({ tick, rating: tick === 3 ? 4 : 3, segments: [] })));
    const first = await records(game, 'best_shows', 1, 2);
    assert.equal(first.total_count, 3);
    assert.equal(first.total_pages, 2);
    assert.equal(first.current_tick, 9);
    assert.deepEqual(first.items.map(i => [i.event.id, i.rank]), [[ids[2], 1], [ids[0], 2]]);
    const last = await records(game, 'best_shows', 9, 2);
    assert.equal(last.page, 2);
    assert.deepEqual(last.items.map(i => [i.event.id, i.rank]), [[ids[1], 2]]);
  });

  await check('another account cannot read the career', async () => {
    const { game } = await seed([{ tick: 1, rating: 3 }]);
    await as(stranger);
    await assert.rejects(records(game, 'best_shows'), /Career could not be found/);
  });

  console.log(`Verified ${passed} local PostgreSQL groups for the record book show main event. No live Supabase database was modified.`);
} finally {
  await client.end();
  await execFile(pg_ctl, ['-D', dataDir, '-w', '-m', 'fast', 'stop']);
}

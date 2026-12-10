// Local PostgreSQL only; exercises supabase/sql/mygm_show_history_main_event.sql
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
const history = async (game, page = 1, size = 10) =>
  (await client.query('select public.wc_get_mygm_show_history($1,$2,$3) as r', [game, page, size])).rows[0].r;

// One career; shows are [{ tick, status, segments: [{ kind, position, outcome, sides: [[name, result]...] }] }]
async function seed(shows) {
  const game = randomUUID();
  await client.query(`insert into public.wc_games(id,owner_id,mode) values($1,$2,'mygm')`, [game, owner]);
  const ids = [];
  for (const show of shows) {
    const event = randomUUID();
    ids.push(event);
    await client.query(`insert into public.wc_events(id,game_id,name,kind,tick,status,rating) values($1,$2,$3,$4,$5,$6,3.5)`,
      [event, game, `Week ${show.tick}`, show.kind ?? 'weekly', show.tick, show.status ?? 'completed']);
    for (const segment of show.segments ?? []) {
      const id = randomUUID();
      segment.id = id;
      await client.query(`insert into public.wc_segments(id,game_id,event_id,kind,position) values($1,$2,$3,$4,$5)`,
        [id, game, event, segment.kind, segment.position]);
      if (segment.kind !== 'match') continue;
      await client.query(`insert into public.wc_matches(segment_id,game_id,outcome) values($1,$2,$3)`, [id, game, segment.outcome ?? 'decisive']);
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
    create table public.wc_games(id uuid primary key,owner_id uuid not null,mode text not null);
    create table public.wc_events(id uuid primary key,game_id uuid not null,name text not null,kind text not null,
      tick integer not null,status text not null,rating numeric(3,2),completed_at timestamptz);
    create table public.wc_segments(id uuid primary key,game_id uuid not null,event_id uuid not null,
      position smallint not null,kind text not null);
    create table public.wc_matches(segment_id uuid primary key,game_id uuid not null,outcome text);
    create table public.wc_game_wrestlers(id uuid primary key,game_id uuid not null,name text not null,image_url text);
    create table public.wc_match_participants(game_id uuid not null,segment_id uuid not null,wrestler_id uuid not null,
      side smallint not null,result text);
    grant select on all tables in schema public to authenticated;
  `);
  await client.query(await readFile(new URL('../sql/mygm_show_history_main_event.sql', root), 'utf8'));
  await client.query('grant execute on function public.wc_get_mygm_show_history(uuid,integer,integer) to authenticated');

  await check('main event is the match with the highest position, promos after it do not count', async () => {
    const shows = [{ tick: 4, segments: [
      { kind: 'match', position: 1, sides: [[['Opener A', 'winner']], [['Opener B', 'loser']]] },
      { kind: 'match', position: 3, sides: [[['Bayley', 'loser']], [['Alexa Bliss', 'winner']]] },
      { kind: 'promo', position: 4 },
    ] }];
    const { game } = await seed(shows);
    const [show] = (await history(game)).shows;
    assert.equal(show.match_count, 2);
    assert.equal(show.promo_count, 1);
    assert.equal(show.show_type, 'go_home');
    assert.equal(show.main_event.segment_id, shows[0].segments[1].id);
    assert.equal(show.main_event.outcome, 'decisive');
    assert.deepEqual(show.main_event.participants.map(p => [p.name, p.side, p.result, p.image_url]), [
      ['Bayley', 1, 'loser', 'https://img.test/Bayley.webp'],
      ['Alexa Bliss', 2, 'winner', 'https://img.test/Alexa Bliss.webp'],
    ]);
  });

  await check('tag team main event keeps both members per side, ordered by side and name', async () => {
    const { game } = await seed([{ tick: 5, kind: 'ple', segments: [
      { kind: 'match', position: 1, outcome: 'draw', sides: [[['Kairi Sane', 'draw'], ['Chelsea Green', 'draw']], [['Iyo Sky', 'draw'], ['Flammer', 'draw']]] },
    ] }]);
    const [show] = (await history(game)).shows;
    assert.equal(show.show_type, 'ple');
    assert.equal(show.main_event.outcome, 'draw');
    assert.deepEqual(show.main_event.participants.map(p => `${p.side}:${p.name}`),
      ['1:Chelsea Green', '1:Kairi Sane', '2:Flammer', '2:Iyo Sky']);
  });

  await check('a show without matches has a null main event', async () => {
    const { game } = await seed([{ tick: 1, segments: [{ kind: 'promo', position: 1 }] }]);
    const [show] = (await history(game)).shows;
    assert.equal(show.main_event, null);
    assert.equal(show.match_count, 0);
  });

  await check('pagination, order and completed-only filter are unchanged', async () => {
    const { game, ids } = await seed([1, 2, 3].map(tick => ({ tick, segments: [] })).concat([{ tick: 4, status: 'confirmed' }]));
    const first = await history(game, 1, 2);
    assert.equal(first.total_count, 3);
    assert.equal(first.total_pages, 2);
    assert.deepEqual(first.shows.map(s => s.id), [ids[2], ids[1]]);
    const last = await history(game, 9, 2);
    assert.equal(last.page, 2);
    assert.deepEqual(last.shows.map(s => s.id), [ids[0]]);
    assert.deepEqual(Object.keys(last.shows[0]).sort(), ['completed_at', 'id', 'kind', 'main_event', 'match_count', 'name',
      'promo_count', 'rating', 'season', 'show_type', 'tick', 'week']);
  });

  await check('another account cannot read the career', async () => {
    const { game } = await seed([{ tick: 1 }]);
    await as(stranger);
    await assert.rejects(history(game), /Career could not be found/);
  });

  console.log(`Verified ${passed} local PostgreSQL groups for the show history main event. No live Supabase database was modified.`);
} finally {
  await client.end();
  await execFile(pg_ctl, ['-D', dataDir, '-w', '-m', 'fast', 'stop']);
}

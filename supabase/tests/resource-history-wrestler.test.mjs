// Local PostgreSQL only; exercises supabase/sql/mygm_resource_history_wrestler.sql on top of the
// resources fixture and mygm_resources.sql. No live Supabase database is touched.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import net from 'node:net';
import pg from './runtime/node_modules/pg/lib/index.js';
import { initdb, pg_ctl } from './runtime/node_modules/@embedded-postgres/windows-x64/dist/index.js';

const root = new URL('./', import.meta.url);
const game = '10000000-0000-0000-0000-000000000001';
const otherGame = '10000000-0000-0000-0000-000000000002';
const owner = '20000000-0000-0000-0000-000000000001';
const otherOwner = '20000000-0000-0000-0000-000000000002';
const membership = '30000000-0000-0000-0000-000000000001';
const noPhoto = '30000000-0000-0000-0000-000000000002';
const wrestler = '50000000-0000-0000-0000-000000000001';
const wrestlerNoPhoto = '50000000-0000-0000-0000-000000000002';
const signature = 'public.wc_get_mygm_resource_history(uuid,text,integer,integer,integer,integer)';
const dataDir = fileURLToPath(new URL(`pgdata/${randomUUID()}/`, root));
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
async function check(name, callback) { await callback(); passed++; console.log(`PASS ${name}`); }
async function as(who, callback) {
  await client.query('begin');
  try {
    await client.query('set local role authenticated');
    await client.query("select set_config('request.jwt.claim.sub',$1,true)", [who]);
    return await callback();
  } finally { await client.query('rollback'); }
}
const history = (resource = 'money', id = game, page = 1, size = 25) =>
  client.query(`select ${signature.replace(/\(.*/, '')}($1,$2,$3,$4,null,null) as r`, [id, resource, page, size]).then(r => r.rows[0].r);
const withoutWrestler = movements => movements.map(({ wrestler: _ignored, ...rest }) => rest);

try {
  await client.query(await readFile(new URL('fixture_resources.sql', root), 'utf8'));
  await client.query(await readFile(new URL('../sql/mygm_resources.sql', root), 'utf8'));
  // The resources fixture has no wrestlers: add the columns this extension reads
  await client.query(`
    create table public.wc_game_wrestlers(
      id uuid primary key, game_id uuid not null references public.wc_games on delete cascade,
      name text not null, slug text not null, image_url text, unique(game_id,id));
    alter table public.wc_game_wrestlers enable row level security;
    create policy owner on public.wc_game_wrestlers to authenticated
      using (exists(select 1 from public.wc_games g where g.id=game_id and g.owner_id=auth.uid()));
    grant select on public.wc_game_wrestlers to authenticated;
    alter table public.wc_roster_memberships add column wrestler_id uuid;
    insert into public.wc_game_wrestlers(id,game_id,name,slug,image_url) values
      ('${wrestler}','${game}','Brock Lesnar','brock-lesnar','https://img.test/brock_lesnar.webp'),
      ('${wrestlerNoPhoto}','${game}','Alba Fyre','alba-fyre',null);
    update public.wc_roster_memberships set wrestler_id='${wrestler}' where id='${membership}';
    insert into public.wc_roster_memberships(id,game_id,wrestler_id) values ('${noPhoto}','${game}','${wrestlerNoPhoto}');
  `);
  // The movement guard only accepts inserts from the career owner
  await client.query('begin');
  await client.query("select set_config('request.jwt.claim.sub',$1,true)", [owner]);
  await client.query(`insert into public.wc_money_movements(game_id,tick,category,amount,description,roster_membership_id)
    values ($1,49,'signing',-30,'Signed Alba Fyre',$2)`, [game, noPhoto]);
  await client.query('commit');

  const before = await as(owner, () => history());
  const fansBefore = await as(owner, () => history('fans'));
  await client.query(await readFile(new URL('../sql/mygm_resource_history_wrestler.sql', root), 'utf8'));

  await check('contract movements carry their wrestler; every other movement gets null', async () => {
    const after = await as(owner, () => history());
    const contracts = after.movements.filter(m => m.roster_membership_id);
    assert.equal(contracts.length, 3);
    for (const movement of contracts) {
      const expected = movement.roster_membership_id === membership
        ? { id: wrestler, name: 'Brock Lesnar', slug: 'brock-lesnar', image_url: 'https://img.test/brock_lesnar.webp' }
        : { id: wrestlerNoPhoto, name: 'Alba Fyre', slug: 'alba-fyre', image_url: null };
      assert.deepEqual(movement.wrestler, expected);
    }
    assert.ok(after.movements.filter(m => !m.roster_membership_id).every(m => m.wrestler === null));
  });

  await check('every existing field, the order and the paging stay the same', async () => {
    const after = await as(owner, () => history());
    assert.deepEqual(withoutWrestler(after.movements), before.movements);
    const { movements: _a, ...restAfter } = after;
    const { movements: _b, ...restBefore } = before;
    assert.deepEqual(restAfter, restBefore);
    const pageTwo = await as(owner, () => history('money', game, 2, 2));
    assert.deepEqual(withoutWrestler(pageTwo.movements), before.movements.slice(2, 4));
  });

  await check('fan movements have no contracts: wrestler is always null', async () => {
    const after = await as(owner, () => history('fans'));
    assert.deepEqual(withoutWrestler(after.movements), fansBefore.movements);
    assert.ok(after.movements.length > 0 && after.movements.every(m => m.wrestler === null));
  });

  await check('another account still cannot read the career', async () => {
    await assert.rejects(as(otherOwner, () => history('money', game)), /Career could not be found/);
    const own = await as(otherOwner, () => history('money', otherGame));
    assert.deepEqual(own.movements, []);
  });

  console.log(`${passed} checks passed`);
} finally {
  await client.end();
  await execFile(pg_ctl, ['-D', dataDir, '-m', 'fast', '-w', 'stop']);
}

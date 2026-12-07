// Backend-only integration tests on an isolated native PostgreSQL instance.
// Install runtime packages as documented in ../sql/MYGM_RESOURCES.md.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import net from 'node:net';
import pg from './runtime/node_modules/pg/lib/index.js';
import { initdb,pg_ctl } from './runtime/node_modules/@embedded-postgres/windows-x64/dist/index.js';

const root = new URL('./',import.meta.url);
const game='10000000-0000-0000-0000-000000000001';
const otherGame='10000000-0000-0000-0000-000000000002';
const fresh='10000000-0000-0000-0000-000000000003';
const owner='20000000-0000-0000-0000-000000000001';
const otherOwner='20000000-0000-0000-0000-000000000002';
const dataDir=fileURLToPath(new URL(`pgdata/${randomUUID()}/`,root));
const execFile = (file,args) => new Promise((resolve,reject)=>{
  const child=spawn(file,args,{windowsHide:true,stdio:['ignore','pipe','pipe']});
  let output=''; child.stdout.on('data',x=>output+=x); child.stderr.on('data',x=>output+=x);
  child.on('error',reject); child.on('exit',code=>code===0?resolve(output):reject(new Error(output)));
});
const server=net.createServer();
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
const port=server.address().port;
await new Promise(resolve=>server.close(resolve));
await mkdir(dataDir,{recursive:true});
await execFile(initdb,['-D',dataDir,'-U','postgres','-A','trust','--locale=C','--encoding=UTF8']);
await execFile(pg_ctl,['-D',dataDir,'-l',`${dataDir}/server.log`,'-o',`-h 127.0.0.1 -p ${port}`,'-w','start']);
const config={host:'127.0.0.1',port,user:'postgres',database:'postgres'};
const admin=new pg.Client(config); await admin.connect();
const client=new pg.Client(config); await client.connect();
let passed=0;
const examples={};
async function check(name,fn){await fn();passed++;console.log(`PASS ${name}`);}
async function asOwner(fn,who=owner){
  await client.query('begin');
  try {
    await client.query('set local role authenticated');
    await client.query("select set_config('request.jwt.claim.sub',$1,true)",[who]);
    return await fn(client);
  } finally {await client.query('rollback');}
}
async function rpc(c,name,args){
  const params=args.map((_,i)=>`$${i+1}`).join(',');
  return (await c.query(`select public.${name}(${params}) as data`,args)).rows[0].data;
}
const overview=(c,resource='money',from=null,to=null,id=game)=>rpc(c,'wc_get_mygm_resource_overview',[id,resource,from,to]);
const history=(c,resource='money',page=1,size=25,from=null,to=null,id=game)=>rpc(c,'wc_get_mygm_resource_history',[id,resource,page,size,from,to]);
const adjust=(c,resource='money',amount='10',reason='Manual correction',request=randomUUID(),id=game)=>
  rpc(c,'wc_adjust_mygm_resource',[id,resource,amount,reason,request]);
async function rejectsWithin(c,fn,pattern){
  await c.query('savepoint expected_error');
  try {await assert.rejects(fn,pattern);} finally {await c.query('rollback to savepoint expected_error');}
}
try {
  console.log((await admin.query('select version() as version')).rows[0].version);
  await admin.query(await readFile(new URL('fixture_resources.sql',root),'utf8'));
  await admin.query(await readFile(new URL('../sql/mygm_resources.sql',root),'utf8'));
  await check('inspection and rollback smoke SQL execute on the local fixture',async()=>{
    await admin.query(await readFile(new URL('../sql/inspect_mygm_resources.sql',root),'utf8'));
    await admin.query(await readFile(new URL('../sql/verify_mygm_resources.sql',root),'utf8'));
  });
  await check('totals, empty weeks, start tick, season boundary and completed comparison',()=>asOwner(async c=>{
    const r=await overview(c);
    assert.equal(r.initial_total,'1000');assert.equal(r.current_total,'1220');assert.equal(r.start_tick,48);
    assert.deepEqual(r.weeks.map(w=>w.closing_total),['1150','1150','1050','1450','1200','1220']);
    assert.equal(r.weeks[0].absolute_change,null);assert.equal(r.weeks[0].percentage_change,null);
    assert.equal(r.weeks[1].net_change,'0');assert.equal(r.weeks[1].opening_total,'1150');
    assert.deepEqual(r.weeks.slice(2,4).map(w=>[w.tick,w.season,w.week]),[[50,1,50],[51,2,1]]);
    assert.equal(r.completed_comparison.previous_tick,51);assert.equal(r.completed_comparison.current_tick,52);
    assert.equal(r.completed_comparison.absolute_change,'-250');
    assert.equal(r.completed_comparison.percentage_change,'-17.241379');
    assert.equal(r.current_week.provisional_absolute_change,'20');
    assert.equal(r.current_week.provisional_percentage_change,'1.666667');
    assert.equal(r.weeks.at(-1).status,'in_progress');assert.equal(r.weeks[4].status,'completed');
  }));
  await check('range opening includes all earlier movements; comparisons are range-independent',()=>asOwner(async c=>{
    const r=await overview(c,'money',51,52);assert.equal(r.weeks[0].opening_total,'1050');
    assert.equal(r.current_total,'1220');assert.equal(r.current_week.tick,53);
    assert.equal(r.completed_comparison.absolute_change,'-250');
    examples.overview=await overview(c,'money',52,53);
  }));
  await check('fans, zero denominators and missing comparable weeks',()=>asOwner(async c=>{
    const r=await overview(c,'fans');assert.equal(r.current_total,'5');
    assert.equal(r.current_week.provisional_percentage_change,null);assert.equal(r.weeks.at(-1).percentage_change,null);
    const n=await overview(c,'money',null,null,fresh);assert.equal(n.last_completed_week,null);
    assert.equal(n.completed_comparison,null);assert.equal(n.weeks.length,1);
    await c.query('update public.wc_games set current_tick=49 where id=$1',[fresh]);
    assert.equal((await overview(c,'money',null,null,fresh)).completed_comparison,null);
  }));
  await check('history preserves origins, signed strings and references; deterministic pages',()=>asOwner(async c=>{
    const full=await history(c);assert.equal(full.total_count,'6');
    assert.equal(full.movements.find(m=>m.tick===53).origin,'other');
    assert.equal(full.movements.find(m=>m.category==='signing').origin,'contract_signing');
    assert.equal(full.movements.find(m=>m.category==='contract_extension').roster_membership_id,'30000000-0000-0000-0000-000000000001');
    assert.equal(full.movements.find(m=>m.category==='season_opening').origin,'season_opening');
    const p1=await history(c,'money',1,3),p2=await history(c,'money',2,3);
    assert.equal(p1.has_next,true);assert.equal(p2.has_next,false);
    assert.deepEqual([...p1.movements,...p2.movements],full.movements);
    assert.equal((await history(c,'money',3,3)).movements.length,0);
    assert.equal((await history(c,'fans')).movements.find(m=>m.tick===51).origin,'season_opening');
    examples.history=await history(c,'fans',1,2);
  }));
  await check('positive and negative manual adjustments and compensating history',()=>asOwner(async c=>{
    const plus=await adjust(c,'money','80','  Prize correction  ');
    assert.equal(plus.current_total,'1300');assert.equal(plus.movement.description,'Prize correction');
    examples.adjustment=plus;
    assert.equal(plus.movement.tick,53);assert.equal(plus.movement.origin,'manual');
    assert.equal((await adjust(c,'money','-80')).current_total,'1220');
    assert.equal((await history(c)).total_count,'8');
    assert.equal((await adjust(c,'fans','-5')).current_total,'0');
    assert.equal((await adjust(c,'fans','20')).current_total,'20');
    await c.query('set constraints all immediate');
  }));
  await check('idempotent replay returns original response after subsequent changes',()=>asOwner(async c=>{
    const request=randomUUID();const first=await adjust(c,'money','80','Reason',request);
    await adjust(c,'money','25','Another request');
    assert.deepEqual(await adjust(c,'money','80',' Reason ',request),first);
    await rejectsWithin(c,()=>adjust(c,'money','81','Reason',request),/different payload/);
    await rejectsWithin(c,()=>adjust(c,'fans','80','Reason',request),/different payload/);
    await rejectsWithin(c,()=>adjust(c,'money','80','Different reason',request),/different payload/);
    assert.equal((await history(c)).total_count,'8');
  }));
  await check('invalid amount, reason, resource, request, pagination and ranges',()=>asOwner(async c=>{
    for(const amount of ['0','-0','1.2','1e3','NaN','Infinity','+1','01',' 1','9223372036854775808','-9223372036854775809',null])
      await rejectsWithin(c,()=>adjust(c,'money',amount),/Amount must/);
    for(const reason of ['', ' \n\t ', 'x'.repeat(501),null])
      await rejectsWithin(c,()=>adjust(c,'money','1',reason),/Enter a reason/);
    await rejectsWithin(c,()=>adjust(c,'invalid'),/Resource must/);
    await rejectsWithin(c,()=>adjust(c,'money','1','Reason',null),/request ID/);
    await rejectsWithin(c,()=>history(c,'money',0),/Page must/);
    await rejectsWithin(c,()=>history(c,'money',10001),/Page must/);
    await rejectsWithin(c,()=>history(c,'money',1,101),/Page must/);
    for(const range of [[47,53],[48,54],[53,48],[null,-2147483648]])
      await rejectsWithin(c,()=>overview(c,'money',...range),/Choose between/);
    await c.query('update public.wc_games set current_tick=1000 where id=$1',[fresh]);
    await rejectsWithin(c,()=>overview(c,'money',48,548,fresh),/Choose between/);
    assert.equal((await overview(c,'money',48,547,fresh)).weeks.length,500);
  }));
  await check('below zero and bigint overflow reject atomically',()=>asOwner(async c=>{
    await rejectsWithin(c,()=>adjust(c,'money','-1221'),/below zero/);
    await rejectsWithin(c,()=>adjust(c,'fans','-6'),/below zero/);
    await rejectsWithin(c,()=>adjust(c,'money','9223372036854775807'),/outside the supported/);
    await rejectsWithin(c,()=>adjust(c,'money','-9223372036854775808'),/below zero/);
    const max=await adjust(c,'money','9223372036854774587');assert.equal(max.current_total,'9223372036854775807');
    await rejectsWithin(c,()=>adjust(c,'money','1'),/outside the supported/);
    assert.equal((await adjust(c,'money','-9223372036854775807')).current_total,'0');
    assert.equal((await history(c)).total_count,'8');await c.query('set constraints all immediate');
  }));
  await check('disabled resources remain queryable and reject writes; retry survives disabling',()=>asOwner(async c=>{
    const request=randomUUID();const result=await adjust(c,'money','10','Reason',request);
    await c.query('update public.wc_mygm_settings set finances_enabled=false,fans_enabled=false where game_id=$1',[game]);
    assert.equal((await overview(c)).enabled,false);assert.equal((await history(c,'fans')).enabled,false);
    assert.equal((await overview(c)).manual_adjustment_available,false);
    await rejectsWithin(c,()=>adjust(c),/disabled/);await rejectsWithin(c,()=>adjust(c,'fans'),/disabled/);
    assert.deepEqual(await adjust(c,'money','10','Reason',request),result);
  }));
  await check('draft and confirmed booking block adjustments and cannot absorb them',()=>asOwner(async c=>{
    const id=randomUUID();await c.query("insert into public.wc_events(id,game_id,name,tick,status) values($1,$2,'Pending',53,'draft')",[id,game]);
    assert.equal((await overview(c)).manual_adjustment_blocked_reason,'pending_show');
    await rejectsWithin(c,()=>adjust(c),/Complete all pending shows/);
    await c.query("update public.wc_events set status='confirmed' where id=$1",[id]);
    await rejectsWithin(c,()=>adjust(c,'fans'),/Complete all pending shows/);
    assert.equal((await overview(c)).current_total,'1220');
  }));
  await check('pending season transition rejects manual adjustments',()=>asOwner(async c=>{
    await c.query("insert into public.wc_mygm_season_transitions(game_id,status) values($1,'pending')",[game]);
    await rejectsWithin(c,()=>adjust(c),/season transition/);
    assert.equal((await overview(c)).manual_adjustment_blocked_reason,'season_transition');
  }));
  await check('new producer inserts are stamped without double-counting show effects',()=>asOwner(async c=>{
    await c.query(`insert into public.wc_money_movements(game_id,tick,event_id,category,amount,description)
      values($1,53,$2,'show_settlement',100,'Adjustment to the final money balance reported after the show.')`,[game,'40000000-0000-0000-0000-000000000001']);
    assert.equal((await overview(c)).current_total,'1320');
    assert.equal((await history(c)).movements.find(m=>m.amount==='100').origin,'show_settlement');
    await c.query(`insert into public.wc_fan_movements(game_id,tick,amount,description)
      values($1,53,10,'Starting fan adjustment for season 3.')`,[game]);
    assert.equal((await history(c,'fans')).movements.find(m=>m.amount==='10').origin,'season_opening');
  }));
  await check('history and request snapshots are immutable; forged manual rows fail',()=>asOwner(async c=>{
    const a=await adjust(c);
    await rejectsWithin(c,()=>c.query('update public.wc_money_movements set amount=1 where id=$1',[a.movement.id]),/immutable/);
    await rejectsWithin(c,()=>c.query('delete from public.wc_money_movements where id=$1',[a.movement.id]),/immutable/);
    await rejectsWithin(c,async()=>{
      await c.query(`insert into public.wc_money_movements(game_id,tick,category,amount,description,origin,request_id)
        values($1,53,'manual_adjustment',1,'Forged','manual',$2)`,[game,randomUUID()]);
      await c.query('set constraints all immediate');
    },/manual movement must match|foreign key/);
    assert.equal((await overview(c)).current_total,'1230');
  }));
  await check('owner isolation applies to RPCs, helpers, requests and underlying ledgers',()=>asOwner(async c=>{
    await rejectsWithin(c,()=>overview(c,'money',null,null,otherGame),/Career could not be found/);
    await rejectsWithin(c,()=>history(c,'fans',1,25,null,null,otherGame),/Career could not be found/);
    await rejectsWithin(c,()=>adjust(c,'money','1','Reason',randomUUID(),otherGame),/Career could not be found/);
    assert.equal((await c.query('select * from public.wc_mygm_resource_movements($1,$2)',[otherGame,'money'])).rowCount,0);
    assert.equal((await c.query('select * from public.wc_mygm_resource_weeks($1,$2,100,53,48,53)',[otherGame,'money'])).rowCount,0);
    assert.equal((await c.query('select * from public.wc_money_movements where game_id=$1',[otherGame])).rowCount,0);
    await rejectsWithin(c,()=>c.query(`insert into public.wc_mygm_resource_requests
      (game_id,request_id,resource,amount,reason,result) values($1,$2,'money',1,'Reason','{}')`,[otherGame,randomUUID()]),/Career could not be found|row-level security/);
  }));
  await check('unauthenticated calls and anonymous EXECUTE are rejected',async()=>{
    await asOwner(c=>rejectsWithin(c,()=>overview(c),/Authentication is required/),'');
    for(const signature of ['wc_get_mygm_resource_overview(uuid,text,integer,integer)',
      'wc_get_mygm_resource_history(uuid,text,integer,integer,integer,integer)','wc_adjust_mygm_resource(uuid,text,text,text,uuid)'])
      assert.equal((await admin.query('select has_function_privilege($1,$2,$3) as allowed',['anon',`public.${signature}`,'EXECUTE'])).rows[0].allowed,false);
  });
  await check('career deletion cascades requests and manual movements',()=>asOwner(async c=>{
    await adjust(c,'money','1','Reason',randomUUID(),fresh);
    await c.query('delete from public.wc_games where id=$1',[fresh]);
    await c.query('set constraints all immediate');
    assert.equal((await c.query('select * from public.wc_mygm_resource_requests where game_id=$1',[fresh])).rowCount,0);
  }));
  await check('manual requests work with immediate constraints; direct request results cannot be forged',()=>asOwner(async c=>{
    await c.query('set constraints all immediate');await adjust(c,'money','1');
    const request=randomUUID();
    const row=(await c.query(`insert into public.wc_mygm_resource_requests
      (game_id,request_id,resource,amount,reason,result) values($1,$2,'money',1,'Direct request','{"current_total":"999999"}') returning result`,[game,request])).rows[0].result;
    assert.equal(row.current_total,'1222');assert.equal(row.movement.origin,'manual');
    assert.equal((await overview(c)).current_total,'1222');
  }));
  await check('weekly sums above bigint and precise large integer JSON use numeric arithmetic',()=>asOwner(async c=>{
    await adjust(c,'money','9223372036854774587');
    await adjust(c,'money','-9223372036854775807');
    await adjust(c,'money','9223372036854775807');
    const r=await overview(c);assert.equal(r.current_total,'9223372036854775807');
    assert.equal(r.current_week.increases,'18446744073709550414');
    assert.equal(r.current_week.decreases,'9223372036854775807');
  }));

  // Independent sessions verify actual blocking and refreshed balances, not
  // Promise.all over one connection. All mutations roll back after the test.
  const a=new pg.Client(config), b=new pg.Client(config);await a.connect();await b.connect();
  async function begin(c){await c.query('begin');await c.query('set local role authenticated');
    await c.query("select set_config('request.jwt.claim.sub',$1,true)",[owner]);}
  async function waitForLock(c){
    const pid=(await c.query('select pg_backend_pid() as pid')).rows[0].pid;return pid;
  }
  async function assertWaiting(pid){
    for(let i=0;i<80;i++){
      const r=await admin.query("select wait_event_type from pg_stat_activity where pid=$1",[pid]);
      if(r.rows[0]?.wait_event_type==='Lock')return;
      await new Promise(resolve=>setTimeout(resolve,25));
    }throw new Error('Expected a second database session to wait for the career lock.');
  }
  try {
    await check('concurrent negative adjustments serialize and cannot overdraw',async()=>{
      await begin(a);await begin(b);const pid=await waitForLock(b);
      const first=await adjust(a,'money','-1000');assert.equal(first.current_total,'220');
      const second=adjust(b,'money','-500');const settled=second.then(x=>({x}),error=>({error}));
      await assertWaiting(pid);await a.query('commit');
      const r=await settled;assert.match(r.error?.message??'',/below zero/);await b.query('rollback');
      // Restore the committed test debit with a compensating adjustment.
      await begin(a);await adjust(a,'money','1000');await a.query('commit');
    });
    await check('concurrent same-request retry returns one original result',async()=>{
      await begin(a);await begin(b);const pid=await waitForLock(b),request=randomUUID();
      const first=await adjust(a,'fans','1','Concurrent retry',request);
      const second=adjust(b,'fans','1','Concurrent retry',request);await assertWaiting(pid);
      await a.query('commit');assert.deepEqual(await second,first);await b.query('commit');
      assert.equal((await admin.query('select count(*)::text as n from public.wc_mygm_resource_requests where request_id=$1',[request])).rows[0].n,'1');
    });
    await check('a concurrent conflicting request payload fails after the original commits',async()=>{
      await begin(a);await begin(b);const pid=await waitForLock(b),request=randomUUID();
      await adjust(a,'money','1','Concurrent conflict',request);
      const pending=adjust(b,'fans','1','Concurrent conflict',request).then(x=>({x}),error=>({error}));
      await assertWaiting(pid);await a.query('commit');
      assert.match((await pending).error?.message??'',/different payload/);await b.query('rollback');
    });
    await check('booking lock acquired first makes the adjustment reject a newly confirmed show',async()=>{
      await begin(a);await begin(b);const pid=await waitForLock(b);
      await a.query('select id from public.wc_games where id=$1 for update',[game]);
      const event=randomUUID();await a.query("insert into public.wc_events(id,game_id,name,tick,status) values($1,$2,'Concurrent booking',53,'confirmed')",[event,game]);
      const pending=adjust(b).then(x=>({x}),error=>({error}));await assertWaiting(pid);await a.query('commit');
      assert.match((await pending).error?.message??'',/Complete all pending shows/);await b.query('rollback');
      await admin.query('delete from public.wc_events where id=$1',[event]);
    });
    await check('adjustment acquired first makes subsequent booking see the updated total',async()=>{
      await begin(a);await begin(b);const pid=await waitForLock(b);
      const adjustment=await adjust(a,'money','1');
      const pending=b.query('select id from public.wc_games where id=$1 for update',[game]);
      await assertWaiting(pid);await a.query('commit');await pending;
      assert.equal((await overview(b)).current_total,adjustment.current_total);
      await b.query('rollback');
    });
    await check('a legacy contract-shaped insert takes the same lock and refreshes the running balance',async()=>{
      await begin(a);await begin(b);const pid=await waitForLock(b);
      const adjustment=await adjust(a,'money','10');
      const pending=b.query(`insert into public.wc_money_movements(game_id,tick,roster_membership_id,category,amount,description)
        values($1,53,$2,'contract_extension',-1,'Extended contract for verification')`,[game,'30000000-0000-0000-0000-000000000001']);
      await assertWaiting(pid);await a.query('commit');await pending;
      assert.equal((await overview(b)).current_total,(BigInt(adjustment.current_total)-1n).toString());
      await b.query('rollback');
    });
  } finally {await a.query('rollback');await b.query('rollback');await a.end();await b.end();}
  console.log(`Verified ${passed} backend integration groups on local PostgreSQL; no live Supabase database was modified.`);
  if(process.argv.includes('--write-examples'))
    await writeFile(new URL('../contracts/mygm-resources.examples.json',root),JSON.stringify(examples,null,2)+'\n');
} finally {
  await client.end();await admin.end();await execFile(pg_ctl,['-D',dataDir,'-w','-m','fast','stop']);
}

import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as rules from '../src/features/mygm/rules/booking/showResultsRules.ts';
const require = createRequire(import.meta.url);
// Transpiles a source file and, recursively, the relative modules it imports.
function load(file, overrides = {}) {
  const url = new URL(file, import.meta.url);
  const source = fs.readFileSync(url, 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } }).outputText;
  const resolve = name => {
    if (name in overrides) return overrides[name];
    if (name.endsWith('.scss')) return {};
    if (name.includes('showResultsRules')) return rules;
    if (!name.startsWith('.')) return require(name);
    const path = ['.ts', '.tsx'].map(extension => new URL(name + extension, url)).find(candidate => fs.existsSync(candidate));
    if (!path) throw new Error(`Cannot find module '${name}' imported from ${file}`);
    return load(path.href);
  };
  const exports = {};
  new Function('require', 'exports', js)(resolve, exports);
  return exports;
}
const input = () => ({ careerId: 'career', eventId: 'event', currentMoney: '150000', cardCost: '81250', currentFans: '2000', financesEnabled: true, fansEnabled: true,
  draft: { eventId: 'event', matches: { m: { winningSide: 1, ratingStars: 4 } }, promos: { p: { ratingId: 'good', effects: { moneyChange: '7000', fansChange: '200' } } }, feuds: { m: [{ id: 'action', action: 'none' }] }, show: { moneyIncome: '50000', fansChange: '-500' } } });

test('required accounting, zero income, break even and free cards', () => {
  assert.deepEqual(rules.getShowFinances('150000', '81250', '50000'), { openingBudget: '150000', cardCost: '81250', moneyIncome: '50000', netChange: '-31250', finalMoney: '118750' });
  assert.equal(rules.getShowFinances('150000', '81250', '0').finalMoney, '68750');
  assert.equal(rules.getShowFinances('150000', '81250', '81250').finalMoney, '150000');
  assert.equal(rules.getShowFinances('0', '0', '0').finalMoney, '0');
  assert.equal(rules.getShowFinances('0', '0', '50').finalMoney, '50');
});
test('income cannot fund unaffordable cards; all money inputs and final budget fit bigint', () => {
  assert.equal(rules.getShowFinances('10', '11', '1000'), null);
  const max = '9223372036854775807';
  assert.equal(rules.getShowFinances(max, max, max).finalMoney, max);
  assert.equal(rules.getShowFinances(max, '0', '1'), null);
  for (const bad of ['-1', '1.5', '', '+1', '1e3', '9223372036854775808']) {
    for (let index = 0; index < 3; index++) {
      const args = ['100', '0', '0']; args[index] = bad;
      assert.equal(rules.getShowFinances(...args), null, `${index}: ${bad}`);
    }
  }
  assert.equal(rules.getShowFinances('9007199254740993', '1', '2').finalMoney, '9007199254740994');
});
test('version 3 sends exact snapshots and never adds promo effects again', () => {
  const original = input(); const payload = rules.buildShowResultsPayload(original);
  assert.equal(payload.version, 3);
  assert.deepEqual(payload.show, { moneyIncome: '50000', expectedMoney: '150000', expectedCardCost: '81250', finalMoney: '118750', fansChange: '-500', finalFans: '1500' });
  for (const field of ['matches', 'promos', 'feuds']) assert.deepEqual(payload[field], original.draft[field]);
  assert.equal('moneyChange' in payload.show, false);
  assert.equal(payload.promos.p.effects.moneyChange, '7000');
  assert.doesNotThrow(() => JSON.stringify(payload));
});
test('service builder rejects invalid enabled values and migrated income', () => {
  for (const change of [{ cardCost: '150001' }, { currentMoney: '-1' }]) assert.throws(() => rules.buildShowResultsPayload({ ...input(), ...change }));
  const value = input(); value.draft.show.moneyIncome = '-1'; assert.throws(() => rules.buildShowResultsPayload(value));
  value.draft.show.moneyIncome = '0'; value.draft.show.incomeNeedsReentry = true; assert.throws(() => rules.buildShowResultsPayload(value));
  value.eventId = 'other'; assert.throws(() => rules.buildShowResultsPayload(value));
});
test('disabled features emit empty strings without validating ignored amounts', () => {
  const value = input(); value.financesEnabled = false; value.currentMoney = 'invalid'; value.cardCost = '-5'; value.draft.show = { moneyIncome: '-9', incomeNeedsReentry: true, fansChange: '0' };
  assert.deepEqual(rules.buildShowResultsPayload(value).show, { moneyIncome: '', expectedMoney: '', expectedCardCost: '', finalMoney: '', fansChange: '0', finalFans: '2000' });
  value.fansEnabled = false; value.draft.show.fansChange = 'invalid';
  assert.equal(rules.buildShowResultsPayload(value).show.finalFans, '');
});
test('fans keeps signed-change semantics and existing range checks', () => {
  assert.equal(rules.getShowFinalBalance('1000','-500'), '500');
  assert.equal(rules.getShowFinalBalance('1000','0'), '1000');
  assert.equal(rules.getShowFinalBalance('0','-1'), null);
  assert.equal(rules.getShowFinalBalance('9223372036854775807','1'), null);
});
const { restoreDraft } = load('../src/features/mygm/hooks/booking/useBookingResultsDraft.ts');
test('legacy v1/v2 drafts preserve segments, rivalries, promo moneyChange and fans; require income re-entry', () => {
  const configurations = [{ id:'m', kind:'match', signature:'same', sides:[1,2] }, { id:'p', kind:'promo', signature:'promo', sides:[] }];
  const action = { id:'11111111-1111-4111-8111-111111111111', action:'increase', feudId:'feud' };
  for (const version of [1,2,3]) {
    const stored = { version, eventId:'event', matches:{ m:{signature:'same',result:{winningSide:1,ratingStars:4}} }, promos:{ p:{signature:'promo',result:input().draft.promos.p} }, feuds:{ m:{signature:'same',result:version===1?{action:'increase',feudId:'feud'}:[action]} }, show:version===3?{moneyIncome:'50000',fansChange:'-500'}:{moneyChange:'50000',fansChange:'-500'} };
    globalThis.localStorage = { getItem: () => JSON.stringify(stored) };
    const restored = restoreDraft('key','event',configurations);
    assert.equal(restored.storageError,'');
    assert.deepEqual(restored.draft.matches.m,stored.matches.m.result);
    assert.deepEqual(restored.draft.promos.p,stored.promos.p.result);
    assert.equal(restored.draft.feuds.m[0].feudId,'feud');
    assert.equal(restored.draft.show.fansChange,'-500');
    assert.equal(restored.draft.show.moneyIncome,version===3?'50000':'');
    if(version<3) assert.equal(restored.draft.show.incomeNeedsReentry,true);
  }
  delete globalThis.localStorage;
});
test('migrated flag survives v3 persistence and income is never inferred', () => {
  assert.deepEqual(rules.restoreShowIncome(3,{moneyIncome:'',fansChange:'0',incomeNeedsReentry:true}),{moneyIncome:'',fansChange:'0',incomeNeedsReentry:true});
  assert.equal(rules.restoreShowIncome(2,{moneyChange:'-500',fansChange:'0'}).moneyIncome,'');
});
test('editor displays the breakdown and hides financial fields when disabled', () => {
  const Editor = load('../src/features/mygm/components/booking/ShowResultsEditor.tsx').default;
  const props = { showRating:4, ratedMatches:[], result:input().draft.show, currentMoney:'150000', cardCost:'81250', currentFans:'2000', financesEnabled:true, fansEnabled:true, promoMoney:7000n, onResultChange:()=>{} };
  const html = renderToStaticMarkup(React.createElement(Editor,props));
  for(const label of ['Opening budget','Card cost','Show income','Of which, Ad Break · already in the income','$7,000','Final budget','No income this week','$118,750']) assert.ok(html.includes(label),label);
  const disabled = renderToStaticMarkup(React.createElement(Editor,{...props,financesEnabled:false}));
  for(const label of ['Opening budget','Card cost','Show income','Final budget','No income this week']) assert.ok(!disabled.includes(label),label);
  assert.ok(disabled.includes('Fan change'));
});
test('RPC propagates stale snapshots, retains draft and only sends once per explicit call', async () => {
  let calls=0; let sent;
  const service=load('../src/features/mygm/services/booking/bookingResultsService.ts', { '../../../../lib/supabase':{supabase:{rpc:async(name,args)=>{calls++; assert.equal(name,'wc_close_mygm_show');sent=args.p_results;return {data:null,error:{message:'Opening budget or card cost has changed. Reload booking.'}};}}} });
  const value=input();const before=structuredClone(value);
  await assert.rejects(service.closeShow(value),/Reload booking/);
  assert.equal(calls,1);assert.deepEqual(value,before);assert.equal(sent.show.finalMoney,'118750');
  await assert.rejects(service.closeShow(value),/Reload booking/);assert.equal(calls,2);assert.deepEqual(value,before);
});

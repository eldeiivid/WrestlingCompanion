import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { formatResource, formatResourcePercentage, formatResourceWeek, resourceChartRatio, getResourceAdjustment } from '../src/features/mygm/rules/resources/resourceRules.ts';
import { isResourceOverview, isResourceHistory, isResourceAdjustment } from '../src/features/mygm/services/resources/resourceValidation.ts';

const examples = JSON.parse(await readFile(new URL('../supabase/contracts/mygm-resources.examples.json', import.meta.url), 'utf8'));

test('accepts the backend overview/history/adjustment examples', () => {
  assert.equal(isResourceOverview(examples.overview), true);
  assert.equal(isResourceHistory(examples.history), true);
  assert.equal(isResourceAdjustment(examples.adjustment), true);
});
test('preserves bigint precision in labels and adjustment math', () => {
  assert.equal(formatResource('9223372036854775807', 'fans'), '9,223,372,036,854,775,807');
  assert.equal(formatResource('-81250', 'money', true), '-$81,250');
  assert.deepEqual(getResourceAdjustment('1', 'subtract', '9223372036854775807'), { amount: '-1', total: '9223372036854775806' });
});
test('rounds percentage strings to at most two decimals without losing precision', () => {
  assert.equal(formatResourcePercentage('1.428571'), '1.43');
  assert.equal(formatResourcePercentage('0.909091'), '0.91');
  assert.equal(formatResourcePercentage('-12.345'), '-12.35');
  assert.equal(formatResourcePercentage('1.995'), '2');
  assert.equal(formatResourcePercentage('50.10'), '50.1');
  assert.equal(formatResourcePercentage('100'), '100');
  assert.equal(formatResourcePercentage('-0.004'), '0');
  assert.equal(formatResourcePercentage('92233720368547758.07'), '92,233,720,368,547,758.07');
  assert.equal(formatResourcePercentage('not-a-number'), 'not-a-number');
});
test('normalizes UI leading zeros and supports both adjustment signs', () => {
  assert.deepEqual(getResourceAdjustment('0005', 'add', '10'), { amount: '5', total: '15' });
  assert.deepEqual(getResourceAdjustment('10', 'subtract', '10'), { amount: '-10', total: '0' });
});
test('rejects zero, fractions, signed amounts, insufficient totals and overflow', () => {
  for (const amount of ['0', '-1', '+1', '1.5', '1e3', '', ' 1', '99999999999999999999']) assert.equal(getResourceAdjustment(amount, 'add', '10'), null);
  assert.equal(getResourceAdjustment('11', 'subtract', '10'), null);
  assert.equal(getResourceAdjustment('1', 'add', '9223372036854775807'), null);
});
test('charts ratios keep small changes above Number.MAX_SAFE_INTEGER visible', () => {
  assert.equal(resourceChartRatio('9223372036854775806', '9223372036854775805', '9223372036854775807'), 0.5);
  assert.equal(resourceChartRatio('9223372036854775807', '9223372036854775805', '9223372036854775807'), 1);
  assert.equal(resourceChartRatio('0', '0', '0'), 0.5);
});
test('formats the 50-week calendar across seasons', () => {
  assert.equal(formatResourceWeek(50), 'Season 1 · Week 50');
  assert.equal(formatResourceWeek(51), 'Season 2 · Week 1');
});
test('rejects broken totals and collapsed weekly ranges', () => {
  const total = structuredClone(examples.overview); total.current_week.closing_total = '999';
  assert.equal(isResourceOverview(total), false);
  const arithmetic = structuredClone(examples.overview); arithmetic.weeks[0].net_change = '0';
  assert.equal(isResourceOverview(arithmetic), false);
  const range = structuredClone(examples.overview); range.weeks.pop();
  assert.equal(isResourceOverview(range), false);
});
test('allows zero percentage denominators and no completed comparison', () => {
  const overview = structuredClone(examples.overview);
  overview.completed_comparison.percentage_change = null;
  assert.equal(isResourceOverview(overview), true);
  overview.completed_comparison = null; overview.last_completed_week = null;
  assert.equal(isResourceOverview(overview), true);
});
test('validates blocked adjustments and disabled resources', () => {
  const overview = structuredClone(examples.overview);
  overview.manual_adjustment_available = false; overview.manual_adjustment_blocked_reason = 'pending_show';
  assert.equal(isResourceOverview(overview), true);
  overview.enabled = false; overview.manual_adjustment_blocked_reason = 'resource_disabled';
  assert.equal(isResourceOverview(overview), true);
  overview.manual_adjustment_available = true;
  assert.equal(isResourceOverview(overview), false);
});
test('rejects duplicated and out-of-range history entries or broken pagination', () => {
  const duplicate = structuredClone(examples.history); duplicate.movements[1] = duplicate.movements[0];
  assert.equal(isResourceHistory(duplicate), false);
  const outside = structuredClone(examples.history); outside.movements[0].tick = 54;
  assert.equal(isResourceHistory(outside), false);
  const pages = structuredClone(examples.history); pages.has_next = false;
  assert.equal(isResourceHistory(pages), false);
});
test('adjustment responses must retain the matching manual request identity', () => {
  const response = structuredClone(examples.adjustment); response.movement.request_id = 'another-request';
  assert.equal(isResourceAdjustment(response), false);
  response.movement.request_id = response.request_id; response.movement.origin = 'show_settlement';
  assert.equal(isResourceAdjustment(response), false);
});

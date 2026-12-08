import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { review } from '../queue.mjs';

const asOf = '2026-12-08T08:00:00Z';
const make = (id, createdAt = '2026-12-07T08:00:00Z', status = 'open') => ({ id, status, createdAt });
const cwd = fileURLToPath(new URL('../', import.meta.url));

test('includes exactly 24h, not one second below', () => {
  const r = review([make('A'), make('B','2026-12-07T08:00:01Z')], asOf, 24);
  assert.deepEqual(r.needsReview.map(x => x.id), ['A']);
  assert.equal(r.needsReview[0].ageMinutes, 1440);
  assert.equal(r.openWithinTarget, 1);
});

test('excludes closed and customer-wait tickets from open queue', () => {
  const r = review([make('A', undefined, 'waiting-customer'), make('B', undefined, 'closed')], asOf, 24);
  assert.equal(r.waitingCustomer, 1);
  assert.equal(r.closed, 1);
  assert.deepEqual(r.needsReview, []);
});

test('orders by time then ID, including seconds hidden by display rounding', () => {
  const r = review([make('C'), make('B','2026-12-07T07:59:01Z'), make('A','2026-12-07T07:59:30Z'), make('D','2026-12-07T07:59:01Z')], asOf, 24);
  assert.deepEqual(r.needsReview.map(t => t.id), ['B','D','A','C']);
});
test('rejects duplicate IDs across statuses', () => assert.throws(() => review([make('A'), make('A', undefined, 'closed')], asOf, 24), /row 2: duplicate/));
test('rejects invalid calendar dates, 24:00 and ambiguous offsetless strings', () => {
  for (const date of ['2026-02-29T08:00:00Z','2026-12-07T24:00:00Z','2026-12-07T08:00:00']) {
    assert.throws(() => review([make('A',date)], asOf, 24), /row 1/);
  }
});
test('rejects future records rather than silently clamping ages', () => assert.throws(() => review([make('A','2026-12-08T08:00:01Z')], asOf, 24), /after as-of/));
test('rejects malformed rows, states, inputs and targets', () => {
  for (const input of [{},[null],[make('bad id')],[make('A',undefined,'paused')]]) assert.throws(() => review(input,asOf,24));
  for (const hours of [0,1.5,169,NaN]) assert.throws(() => review([],asOf,hours), /target/);
});
test('output accounts for every row, including empty input', () => {
  for (const tickets of [[],[make('A'), make('B',undefined,'closed')]]) {
    const r = review(tickets,asOf,24);
    assert.equal(r.total,r.waitingCustomer + r.closed + r.openWithinTarget + r.needsReview.length);
  }
});
test('CLI demo prints measured output and signals review', () => {
  const proc = spawnSync(process.execPath,['queue.mjs','tickets.json',asOf,'24'],{cwd,encoding:'utf8'});
  assert.equal(proc.status,1);
  const r = JSON.parse(proc.stdout);
  assert.deepEqual(r.needsReview.map(t => [t.id,t.ageMinutes]), [['T-104',1650],['T-108',1440]]);
  assert.equal(r.openWithinTarget,1);
});
test('CLI returns 0 for no review and 2 for invalid usage', () => {
  const output = execFileSync(process.execPath,['queue.mjs','tickets.json',asOf,'48'],{cwd,encoding:'utf8'});
  assert.equal(JSON.parse(output).needsReview.length,0);
  assert.equal(spawnSync(process.execPath,['queue.mjs'],{cwd}).status,2);
});

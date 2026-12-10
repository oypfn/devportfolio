import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cursorPage, offsetPage, replay } from '../pagination.mjs';

const rows = [{id:2, created:10}, {id:3, created:11}, {id:1, created:10}];
const ids = result => result.map(row => row.id);
test('sorts descending by creation time then ID, without mutating input', () => {
  assert.deepEqual(ids(offsetPage(rows, 3)), [3,2,1]);
  assert.deepEqual(ids(rows), [2,3,1]);
});
test('insert above the boundary repeats a row and delays one to offset page 3', () => {
  const r = replay('insert');
  assert.deepEqual(r.first, [106,105,104]);
  assert.deepEqual(r.offset, [104,103,102]);
  assert.deepEqual(r.repeated, [104]);
  assert.deepEqual(r.missingFromPage, [101]);
  assert.deepEqual(r.offsetNext, [101]);
  assert.deepEqual(r.cursor, [103,102,101]);
});
test('delete above the boundary causes offset to skip an existing unseen row', () => {
  const r = replay('delete');
  assert.deepEqual(r.offset, [102,101]);
  assert.deepEqual(r.offsetNext, []);
  assert.deepEqual(r.missingFromPage, [103]);
  assert.deepEqual(r.cursor, [103,102,101]);
});
test('unchanged control produces identical pages', () => {
  const r = replay('steady');
  assert.deepEqual(r.offset, r.cursor);
  assert.deepEqual(r.missingFromPage, []);
  assert.deepEqual(r.repeated, []);
});
test('a timestamp tie traverses using the lower ID rather than skipping it', () => {
  assert.deepEqual(ids(cursorPage(rows, 3, {id:2, created:10})), [1]);
});
test('a cursor remains meaningful if its anchor row was deleted', () => {
  assert.deepEqual(ids(cursorPage(rows.filter(row => row.id !== 2), 3, {id:2, created:10})), [1]);
});
test('new rows before cursor are excluded; new rows behind it remain visible', () => {
  const mutated = [...rows, {id:4, created:12}, {id:5, created:9}];
  assert.deepEqual(ids(cursorPage(mutated, 3, {id:2, created:10})), [1,5]);
});
test('deletion below the cursor demonstrates that a live traversal is not a snapshot', () => {
  assert.deepEqual(cursorPage(rows.filter(row => row.id !== 1), 3, {id:2, created:10}), []);
});
test('rejects invalid limits, offset, composite cursor, and duplicate IDs', () => {
  for (const limit of [0, 101, 2.5, '3']) assert.throws(() => cursorPage(rows, limit), RangeError);
  assert.throws(() => offsetPage(rows, 3, -1), RangeError);
  assert.throws(() => cursorPage(rows, 3, {id:2}), TypeError);
  assert.throws(() => offsetPage([rows[0], rows[0]], 3), TypeError);
  assert.throws(() => replay('toString'), RangeError);
});
test('the CLI emits the verified result and fails unknown modes', () => {
  const call = args => spawnSync(process.execPath, ['demo.mjs', ...args], {
    cwd:new URL('../', import.meta.url), encoding:'utf-8'
  });
  const result = call(['--json','delete']);
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), [replay('delete')]);
  const invalid = call(['invalid']);
  assert.equal(invalid.status, 2);
  assert.match(invalid.stderr, /Usage:/);
});

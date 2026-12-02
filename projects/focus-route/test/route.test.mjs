import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { compareRoute, createReport, EXPECTED, routeNames, stepIndex } from '../route.mjs';
const before = ['contact', 'review', 'shipping', 'confirm'];
const after = ['contact', 'shipping', 'review', 'confirm'];

test('the intended order follows the visible checkout sequence', () => {
  assert.deepEqual(EXPECTED, after);
});
test('reports the two swapped controls with one-based indexes', () => {
  assert.deepEqual(compareRoute(before), [{id:'review', actual:2, expected:3}, {id:'shipping', actual:3, expected:2}]);
});
test('does not report changes for a repaired order', () => {
  assert.deepEqual(compareRoute(after), []);
});
test('clamps both bounds of the traversal and handles a missing route', () => {
  assert.equal(stepIndex(-1, 1, 4), 0);
  assert.equal(stepIndex(3, 1, 4), 3);
  assert.equal(stepIndex(0, -1, 4), 0);
  assert.equal(stepIndex(0, 1, 0), -1);
});
test('report captures both orders and does not claim a site audit', () => {
  const report = createReport(before, after);
  assert.ok(report.includes(routeNames(before)));
  assert.ok(report.includes(routeNames(after)));
  assert.match(report, /Envío: Tab 3; posición visual 2/);
  assert.match(report, /No es una auditoría de accesibilidad/);
});
test('the actual fixture element source order matches the documented cases', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const [name, expected] of [['before', before], ['after', after]]) {
    const markup = html.split('data-fixture="' + name + '"')[1].split('</div>')[0];
    assert.deepEqual([...markup.matchAll(/data-item="(\w+)"/g)].map(m => m[1]), expected);
    assert.doesNotMatch(markup, /tabindex/);
  }
});

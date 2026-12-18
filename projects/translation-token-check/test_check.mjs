import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('./check.mjs', import.meta.url));
const fixture = file => fileURLToPath(new URL(`./fixtures/${file}.json`, import.meta.url));
const invoke = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
function catalogs(t, source, target, raw = false) {
  const d = mkdtempSync(join(tmpdir(), 'locale-test-'));
  t.after(() => rmSync(d, { recursive: true, force: true }));
  const files = ['source', 'target'].map(name => join(d, name + '.json'));
  [source, target].forEach((value, i) => writeFileSync(files[i], raw ? value : JSON.stringify(value)));
  return files;
}
function result(t, source, target) {
  const run = invoke(...catalogs(t, source, target), '--json');
  assert.equal(run.stderr, '');
  return { code: run.status, ...JSON.parse(run.stdout) };
}

test('reordering and spacing preserve interpolation', t => {
  const r = result(t, { x: '{{count}} for {{name}}' }, { x: 'Para {{ name }}: {{ count }}' });
  assert.equal(r.code, 0); assert.equal(r.matching, 1); assert.deepEqual(r.issues, []);
});
test('repeated tokens are counted, not deduplicated', t => {
  const r = result(t, { x: '{{n}} x {{n}}' }, { x: '{{n}}' });
  assert.equal(r.code, 1);
  assert.deepEqual(r.issues, [{ key: 'x', kind: 'tokens', missing: [{ name: 'n', count: 1 }], extra: [] }]);
});
test('a renamed or case-changed variable is missing and unexpected', t => {
  const r = result(t, { x: '{{price}} {{Name}}' }, { x: '{{price}} {{name}}' });
  assert.deepEqual(r.issues, [{ key: 'x', kind: 'tokens', missing: [{ name: 'Name', count: 1 }], extra: [{ name: 'name', count: 1 }] }]);
});
test('missing and extra keys are sorted; a dot is literal', t => {
  const r = result(t, { z: '', 'a.b': 'hola' }, { 'a.b': '', b: '' });
  assert.equal(r.matching, 1);
  assert.deepEqual(r.issues, [{ key: 'b', kind: 'extra_key' }, { key: 'z', kind: 'missing_key' }]);
});
test('JSON keys named __proto__ are ordinary catalog entries', t => {
  const s = invoke(...catalogs(t, '{"__proto__":"{{a}}"}', '{"__proto__":"{{a}}"}', true), '--json');
  assert.equal(s.status, 0); assert.equal(JSON.parse(s.stdout).matching, 1);
});
test('unexpected tokens report counts even for empty source text', t => {
  const r = result(t, { x: '' }, { x: '{{a}}{{a}}' });
  assert.deepEqual(r.issues[0].extra, [{ name: 'a', count: 2 }]);
});
test('malformed token returns an input error, not a mismatch record', t => {
  const r = invoke(...catalogs(t, { x: '{{bad-name}}' }, { x: '' }), '--json');
  assert.equal(r.status, 2); assert.equal(r.stdout, ''); assert.match(r.stderr, /Malformed placeholder/);
});
test('malformed JSON diagnostics do not echo catalog text', t => {
  const r = invoke(...catalogs(t, '{"x": BREAK_SECRET}', '{}', true), '--json');
  assert.equal(r.status, 2); assert.equal(r.stdout, ''); assert.equal(r.stderr.trim(), 'Input error: invalid JSON');
});
test('a nested value is rejected rather than silently skipped', t => {
  const r = invoke(...catalogs(t, { x: { y: 'hello' } }, {}), '--json');
  assert.equal(r.status, 2); assert.match(r.stderr, /expected a string/);
});
test('an invalid command gives a usage error', () => {
  const r = invoke(fixture('en'), fixture('es'), '--bad');
  assert.equal(r.status, 2); assert.match(r.stderr, /^Usage:/);
});
test('the published fixture returns the four expected issues through the CLI', () => {
  const r = invoke(fixture('en'), fixture('es'), '--json');
  assert.equal(r.status, 1);
  const x = JSON.parse(r.stdout);
  assert.equal(x.matching, 2);
  assert.deepEqual(x.issues.map(i => [i.key, i.kind]), [['account.greeting', 'missing_key'], ['files.selected', 'tokens'], ['receipt.total', 'tokens'], ['settings.legacy', 'extra_key']]);
  assert.match(invoke(fixture('en'), fixture('es')).stdout, /\{\{currency\}\} × 1; extra \{\{moneda\}\} × 1/);
});
test('triple braces are outside the simple token grammar', t => {
  const r = invoke(...catalogs(t, { x: '{{{name}}}' }, { x: '{{name}}' }));
  assert.equal(r.status, 2); assert.match(r.stderr, /Malformed placeholder/);
});

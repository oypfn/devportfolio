import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compare, parseManifest } from './manifest-drift.mts';

const header = 'path\tsha256\n';
const digest = 'a'.repeat(64);
const row = (path: string, sha = digest) => `${path}\t${sha}\n`;
const read = (rows = '') => parseManifest(header + rows, 'fixture');
const cli = (...args: string[]) => spawnSync(process.execPath, ['manifest-drift.mts', ...args], { encoding: 'utf8' });

test('demo matches the complete terminal output', () => {
  const r = cli('demo/before.tsv','demo/after.tsv');
  assert.equal(r.status, 0);
  assert.equal(r.stderr, '');
  assert.equal(r.stdout, readFileSync('demo/expected.txt','utf8'));
});
test('check mode returns 1 for drift and preserves the report', () => {
  const r = cli('--check','demo/before.tsv','demo/after.tsv');
  assert.equal(r.status, 1);
  assert.equal(r.stdout, readFileSync('demo/expected.txt','utf8'));
});
test('check mode returns 0 for an unchanged pair', () => {
  const r = cli('--check','demo/before.tsv','demo/before.tsv');
  assert.equal(r.status, 0);
  assert.equal(r.stdout, 'Summary: 0 added, 0 removed, 0 changed, 3 unchanged\n');
});
test('rejects duplicate paths with a source-line reference, even if the digest matches', () => {
  assert.throws(() => read(row('bundle.js')+row('bundle.js')), /fixture: line 3: duplicate path/);
});
test('rejects short digests, non-hex digests and surplus columns', () => {
  for (const text of [row('bundle.js','a'.repeat(63)), row('bundle.js','z'.repeat(64)), row('bundle.js') .trimEnd()+'\textra\n']) {
    assert.throws(() => read(text), /line 2: expected exactly two fields/);
  }
});
test('rejects ambiguous paths', () => {
  for (const path of ['/hello','./app.js','assets/../app.js','assets//app.js','assets/','C:/app','bad path.css']) {
    assert.throws(() => read(row(path)), /relative slash-separated artifact path/);
  }
});
test('upper and lower hex, CRLF and absent final newline can agree', () => {
  const a = read(row('app.js'));
  const b = parseManifest((header+row('app.js',digest.toUpperCase())).trimEnd().replaceAll('\n','\r\n'), 'fixture');
  assert.deepEqual(compare(a,b), { changes: [], unchanged: 1 });
});
test('header-only manifest is valid; output is path-sorted regardless of input order', () => {
  assert.deepEqual(compare(read(),read(row('b')+row('A'))), {
    changes: [{status:'ADDED',path:'A'},{status:'ADDED',path:'b'}], unchanged:0
  });
});
test('missing file and bad arguments give status 2 and no normal report', () => {
  for (const r of [cli('demo/no-file.tsv','demo/after.tsv'),cli('demo/after.tsv')]) {
    assert.equal(r.status, 2);
    assert.equal(r.stdout, '');
    assert.notEqual(r.stderr, '');
  }
});
test('malformed second manifest cannot produce a partial report', () => {
  const dir = mkdtempSync(join(tmpdir(),'manifest-drift-test-'));
  try {
    const bad = join(dir,'bad.tsv');
    writeFileSync(bad,header+row('same')+row('same'));
    const r = cli('demo/before.tsv',bad);
    assert.equal(r.status,2);
    assert.equal(r.stdout,'');
    assert.match(r.stderr,/line 3: duplicate path/);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});

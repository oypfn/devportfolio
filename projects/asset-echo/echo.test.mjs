import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { scan } from './echo.mjs';

async function temp(t) {
  const root = await mkdtemp(join(tmpdir(),'asset-echo-'));
  t.after(() => rm(root,{force:true,recursive:true}));
  return root;
}

test('demo groups exact matches, not same-length files', async () => {
  const { scanned, repeatedBytes, copies } = await scan('demo');
  assert.equal(scanned,4);
  assert.deepEqual(copies,[{bytesEach:32,paths:['base.js','checkout.js','receipt.js']}]);
  assert.equal(repeatedBytes,64);
});
test('empty root reports zero', async t => {
  assert.deepEqual(await scan(await temp(t)),{scanned:0,repeatedBytes:0,copies:[]});
});
test('nested names are relative and sorted', async t => {
  const root = await temp(t);
  await mkdir(join(root,'sub'));
  await writeFile(join(root,'sub','file 2'),'hi');
  await writeFile(join(root,'file 1'),'hi');
  assert.deepEqual((await scan(root)).copies[0].paths,['file 1','sub/file 2']);
});
test('empty copies have zero bytes', async t => {
  const root = await temp(t);
  await writeFile(join(root,'x'),''); await writeFile(join(root,'y'),'');
  assert.equal((await scan(root)).copies.length,1);
  assert.equal((await scan(root)).repeatedBytes,0);
});
test('symbolic link returns no partial CLI report', async t => {
  if (process.platform === 'win32') return t.skip('requires symlink permission');
  const root = await temp(t); await writeFile(join(root,'file'),'abc');
  await symlink('file',join(root,'link'));
  const r = spawnSync(process.execPath,['echo.mjs',root],{encoding:'utf8'});
  assert.equal(r.status,1);
  assert.equal(r.stdout,'');
  assert.match(r.stderr,/Not a regular file/);
});
test('invalid path and arity give distinct exit codes', async t => {
  const root = await temp(t);
  assert.equal(spawnSync(process.execPath,['echo.mjs',join(root,'missing')]).status,1);
  assert.equal(spawnSync(process.execPath,['echo.mjs']).status,2);
});

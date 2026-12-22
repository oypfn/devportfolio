import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { analyze, print } from './window.mjs';

const load = name => JSON.parse(readFileSync(new URL('./demo/' + name + '.json', import.meta.url), 'utf8'));
const model = (samples, threshold = 2, minutes = 6) => ({
  threshold, minutes,
  streams: { demo: samples.map(([minute,result]) => ({minute,result})) }
});
const single = (...args) => analyze(model(...args))[0];

test('gap splits offline fixture', () => {
  const r = analyze(load('checks'));
  assert.deepEqual(r[0], {name:'billing',longest:2,noData:[2],thresholdAt:[],
    timeline:['fail','fail','missing','fail','fail','pass']});
});
test('second stream crosses threshold independently', () => {
  const r = analyze(load('checks'))[1];
  assert.equal(r.name,'sync');
  assert.equal(r.longest,3);
  assert.deepEqual(r.thresholdAt,[3]);
});
test('what-if failed sample replaces gap but adds no duplicate trigger', () => {
  const r = analyze(load('what-if'))[0];
  assert.deepEqual([r.longest,r.noData,r.thresholdAt],[5,[],[2]]);
});
test('success splits two streaks', () =>
  assert.deepEqual(single([[0,'fail'],[1,'fail'],[2,'pass'],[3,'fail'],[4,'fail']],2).thresholdAt,[1,4]));
test('threshold one works at both window edges', () =>
  assert.deepEqual(single([[0,'fail'],[5,'fail']],1).thresholdAt,[0,5]));
test('no observations is not healthy or failed', () => {
  const r = single([]);
  assert.deepEqual([r.longest,r.noData,r.thresholdAt],[0,[0,1,2,3,4,5],[]]);
});
test('samples can be unordered', () =>
  assert.deepEqual(single([[1,'fail'],[0,'fail']]).thresholdAt,[1]));
test('rejects repeated minute even with same result', () =>
  assert.throws(() => single([[0,'fail'],[0,'fail']]), /Duplicate minute/));
test('rejects out-of-window minute and unrecognized result', () => {
  assert.throws(() => single([[6,'pass']]), /Invalid sample/);
  assert.throws(() => single([[0,'unknown']]), /Invalid sample/);
});
test('rejects invalid window and threshold', () => {
  assert.throws(() => single([],1,1441), /minutes must/);
  assert.throws(() => single([],7), /threshold must/);
});
test('rejects malformed or empty named streams', () => {
  assert.throws(() => analyze({minutes:6,threshold:3,streams:[]}), /named streams/);
  assert.throws(() => analyze({minutes:6,threshold:3,streams:{}}), /named streams/);
});
test('text distinguishes missing checks and no threshold crossing', () =>
  assert.match(print(load('checks')), /Longest: 2   Missing: 02   Threshold at: none/));
test('CLI reports named data in JSON', () => {
  const file = path => fileURLToPath(new URL(path,import.meta.url));
  const result = spawnSync(process.execPath,[file('./window.mjs'),file('./demo/checks.json'),'--json'],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  assert.equal(JSON.parse(result.stdout)[1].name,'sync');
});
test('CLI exits 2 and does not print a misleading empty report when arguments are missing', () => {
  const result = spawnSync(process.execPath,[fileURLToPath(new URL('./window.mjs',import.meta.url))],{encoding:'utf8'});
  assert.equal(result.status,2);
  assert.equal(result.stdout,'');
  assert.match(result.stderr,/Usage:/);
});

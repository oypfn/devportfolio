import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { excess, escapingCandidates, classify, WIDTHS, MODES } from '../measure.mjs';

const a = {name:'toolbar',left:12,right:572,local:false};
const b = {name:'table',left:12,right:650,local:true};
const sample = {width:390,viewport:390,documentWidth:572,tableWidth:640,tableViewport:364,probes:[a,b]};
test('three requested viewport sizes, two variants', () => {
  assert.deepEqual(WIDTHS,[320,390,768]);
  assert.deepEqual(MODES,['before','after']);
});
test('positive, fractional, and negative difference', () => {
  assert.equal(excess(572,390),182);
  assert.equal(excess(390.3,390),1);
  assert.equal(excess(313,320),0);
});
test('invalid inputs do not become false passes', () => assert.throws(() => excess(NaN,0)));
test('reports right and left outliers', () => {
  assert.deepEqual(escapingCandidates([a,{name:'left',left:-5,right:12}],390),[
    {name:'toolbar',left:0,right:182},{name:'left',left:5,right:0}
  ]);
});
test('the nested scroller is not treated as a page culprit', () => {
  assert.deepEqual(classify(sample).candidates,[{name:'toolbar',left:0,right:182}]);
});
test('page can pass while the nested table still scrolls', () => {
  const result = classify({...sample,documentWidth:390,probes:[]});
  assert.equal(result.pageOverflow,0);
  assert.equal(result.table.localOverflow,276);
});
test('refuses a mismatch between requested and actual test viewport', () => {
  assert.throws(() => classify({...sample,viewport:388}), /ancho esperado/);
});
test('demo fixture contains a marked filter bar and a separate local scroller', async () => {
  const markup = await readFile(new URL('../fixture.html',import.meta.url),'utf8');
  const css = await readFile(new URL('../fixture.css',import.meta.url),'utf8');
  assert.match(markup,/data-probe="toolbar"/);
  assert.match(markup,/data-local-scroll/);
  assert.match(css,/\.table-scroll\{[^}]*overflow-x:auto/);
  assert.match(css,/\[data-mode=after\] \.toolbar\{min-width:0;flex-wrap:wrap/);
});
test('a scrollbar can shrink the visible client area without changing the frame width', () => {
  const result = classify({...sample, frameWidth:390, viewport:375, documentWidth:375, tableViewport:350});
  assert.equal(result.frameWidth,390);
  assert.equal(result.viewport,375);
  assert.equal(result.pageOverflow,0);
});

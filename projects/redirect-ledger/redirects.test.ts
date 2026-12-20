import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { inspect, parsePlan } from './redirects.ts';

const row = (from: string, to: string) => ({ from, to });
const plan = (finalRoutes: string[], ...redirects: ReturnType<typeof row>[]) =>
  parsePlan({ finalRoutes, redirects });
const run = (...args: string[]) => spawnSync(process.execPath, ['redirects.ts', ...args], { encoding: 'utf8' });

test('direct redirects include one hop and permit root as a final path', () => {
  assert.deepEqual(inspect(plan(['/'], row('/home', '/'))), [
    { start: '/home', outcome: 'DIRECT', path: ['/home', '/'] },
  ]);
});
test('chain lists intermediate routes in order', () => {
  const match = inspect(plan(['/c'], row('/c1', '/b'), row('/b', '/c'))).at(-1);
  assert.deepEqual(match, { start: '/c1', outcome: 'CHAIN', path: ['/c1', '/b', '/c'] });
});
test('loop closes on the repeated route even when entered from outside', () => {
  const results = inspect(plan([], row('/c', '/a'), row('/a', '/b'), row('/b', '/a')));
  assert.deepEqual(results.at(-1), { start: '/c', outcome: 'LOOP', path: ['/c', '/a', '/b', '/a'] });
});
test('self-redirect is a loop', () => {
  assert.deepEqual(inspect(plan([], row('/a', '/a')))[0].path, ['/a','/a']);
  assert.equal(inspect(plan([], row('/a', '/a')))[0].outcome, 'LOOP');
});
test('unknown terminal is MISSING rather than a chain when multiple hops occurred', () => {
  assert.deepEqual(inspect(plan([], row('/a','/b'), row('/b','/c')))[0], {
    start: '/a', outcome: 'MISSING', path: ['/a','/b','/c'],
  });
});
test('case and trailing slash are not normalized', () => {
  assert.equal(inspect(plan(['/Guides/'], row('/g','/guides/')))[0].outcome, 'MISSING');
  assert.equal(inspect(plan(['/Guides/'], row('/g','/Guides')))[0].outcome, 'MISSING');
});
test('duplicate redirects, final routes and overlapping roles are rejected', () => {
  assert.throws(() => plan([], row('/a','/b'), row('/a','/c')), /Duplicate redirect source/);
  assert.throws(() => plan(['/a','/a']), /Duplicate final route/);
  assert.throws(() => plan(['/a'], row('/a','/b')), /also a final route/);
});
test('paths must stay within the narrow root-relative grammar', () => {
  for (const bad of ['https://example.test/a','//a','/a?q=1','/a#x','/a/../b','/a%20b','/a\n','/a\u2028','/x<y>']) {
    assert.throws(() => plan([bad]), /Invalid final path/);
    assert.throws(() => plan([], row('/a',bad)), /Invalid redirect/);
  }
  assert.throws(() => parsePlan({finalRoutes: [], redirects:[null]}), /Invalid redirect/);
});
test('an empty plan has no findings', () => assert.deepEqual(inspect(plan([])), []));
test('CLI demo returns 1 and outputs the exact JSON counts and loop', () => {
  const process = run('demo/migration.json','--json');
  assert.equal(process.stderr, '');
  assert.equal(process.status, 1);
  const output = JSON.parse(process.stdout);
  assert.deepEqual(output.counts, {DIRECT:2,CHAIN:1,LOOP:2,MISSING:1});
  assert.deepEqual(output.results.find((x: {start:string}) => x.start === '/catalog').path, ['/catalog','/shop','/catalog']);
});
test('CLI passing demo exits 0 and checks every redirected source', () => {
  const process = run('demo/repaired.json');
  assert.equal(process.status, 0);
  assert.match(process.stdout, /DIRECT 6 \| CHAIN 0 \| LOOP 0 \| MISSING 0/);
});
test('CLI HTML uses the exact report counts and path', () => {
  const process = run('demo/migration.json','--html');
  assert.equal(process.status, 1);
  assert.match(process.stdout, /<span>2<\/span>LOOP/);
  assert.match(process.stdout, /\/start → \/help → \/guides/);
  assert.match(process.stdout, /lang="en"/);
});
test('CLI invalid format or file reports exit 2 without a verdict', () => {
  for (const args of [['demo/migration.json','--anything'],['demo/absent.json'],[]]) {
    const process = run(...args);
    assert.equal(process.status,2);
    assert.equal(process.stdout,'');
    assert.notEqual(process.stderr,'');
  }
});

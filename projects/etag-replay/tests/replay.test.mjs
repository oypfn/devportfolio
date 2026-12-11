import assert from 'node:assert/strict';
import { once } from 'node:events';
import { execFile } from 'node:child_process';
import { request } from 'node:http';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { test } from 'node:test';
import { createCatalog, matchesIfNoneMatch } from '../replay.mjs';

test('weak and strong tags match by exact opaque value', () => {
  assert.equal(matchesIfNoneMatch(' W/"cat" ', '"cat"'), true);
  assert.equal(matchesIfNoneMatch('"Cat"', '"cat"'), false);
});

test('a comma inside an opaque tag does not split the value', () => {
  assert.equal(matchesIfNoneMatch('"unrelated", W/"a,b"', '"a,b"'), true);
  assert.equal(matchesIfNoneMatch('"a", "b"', '"a,b"'), false);
});

test('OWS and empty list elements are tolerated', () => {
  assert.equal(matchesIfNoneMatch(',\t  , "cat" ,\t', '"cat"'), true);
  assert.equal(matchesIfNoneMatch(' , , ', '"cat"'), false);
});

test('wildcard is a standalone alternative', () => {
  assert.equal(matchesIfNoneMatch('\t* ', '"cat"'), true);
  assert.equal(matchesIfNoneMatch('*, "cat"', '"cat"'), false);
});

test('invalid, missing and truncated fields cannot produce a match', () => {
  for (const field of [undefined, '', 'cat', 'w/"cat"', '"cat" "other"', '"cat", "open', '"cat", *']) {
    assert.equal(matchesIfNoneMatch(field, '"cat"'), false, String(field));
  }
});

async function setup(t) {
  const { server, replace } = createCatalog({ revision: 1, name: 'Café' });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => server.close(e => e ? reject(e) : resolve())));
  function hit(method = 'GET', path = '/catalog', condition) {
    return new Promise((resolve, reject) => {
      const req = request({
        host: '127.0.0.1', port: server.address().port, method, path, agent: false,
        headers: condition === undefined ? {} : { 'If-None-Match': condition },
      }, res => {
        const chunks = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('error', reject);
        res.on('end', () => resolve({
          status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks),
        }));
      });
      req.on('error', reject);
      req.setTimeout(2500, () => req.destroy(new Error('Timed out')));
      req.end();
    });
  }
  return { hit, replace };
}

test('initial GET returns the UTF-8 byte count and exact representation', async t => {
  const { hit } = await setup(t);
  const result = await hit();
  assert.equal(result.status, 200);
  assert.equal(result.headers['content-length'], String(result.body.length));
  assert.deepEqual(JSON.parse(result.body.toString()), { revision: 1, name: 'Café' });
  assert.match(result.headers.etag, /^"[a-f0-9]{64}"$/);
});

test('weak revalidation returns 304, validators and no payload', async t => {
  const { hit } = await setup(t);
  const first = await hit();
  const retry = await hit('GET', '/catalog', `W/${first.headers.etag}`);
  assert.equal(retry.status, 304);
  assert.equal(retry.headers.etag, first.headers.etag);
  assert.equal(retry.headers['cache-control'], first.headers['cache-control']);
  assert.equal(retry.headers['content-length'], undefined);
  assert.equal(retry.body.length, 0);
});

test('same bytes retain the tag; a changed representation is delivered', async t => {
  const { hit, replace } = await setup(t);
  const first = await hit();
  replace({ revision: 1, name: 'Café' });
  assert.equal((await hit()).headers.etag, first.headers.etag);
  replace({ revision: 2, name: 'Café' });
  const after = await hit('GET', '/catalog', first.headers.etag);
  assert.equal(after.status, 200);
  assert.notEqual(after.headers.etag, first.headers.etag);
  assert.equal(JSON.parse(after.body.toString()).revision, 2);
});

test('HEAD preserves GET metadata without a body and can revalidate', async t => {
  const { hit } = await setup(t);
  const first = await hit();
  const head = await hit('HEAD');
  assert.equal(head.status, 200);
  assert.equal(head.body.length, 0);
  assert.equal(head.headers['content-length'], first.headers['content-length']);
  assert.equal((await hit('HEAD', '/catalog', head.headers.etag)).status, 304);
});

test('wildcard validates only an existing resource and supported method', async t => {
  const { hit } = await setup(t);
  assert.equal((await hit('GET', '/catalog', '*')).status, 304);
  assert.equal((await hit('GET', '/missing', '*')).status, 404);
  const post = await hit('POST', '/catalog', '*');
  assert.equal(post.status, 405);
  assert.equal(post.headers.allow, 'GET, HEAD');
});

test('actual demo subprocess emits measured unchanged and changed responses', async () => {
  const entry = fileURLToPath(new URL('../demo.mjs', import.meta.url));
  const { stdout, stderr } = await promisify(execFile)(process.execPath, [entry, '--json']);
  assert.equal(stderr, '');
  const [a, b, c] = JSON.parse(stdout);
  assert.deepEqual([a.status, b.status, c.status], [200, 304, 200]);
  assert.ok(a.bodyBytes > 0);
  assert.equal(b.bodyBytes, 0);
  assert.ok(c.bodyBytes > 0);
  assert.equal(b.sentTag, a.returnedTag);
  assert.equal(b.returnedTag, a.returnedTag);
  assert.equal(c.sentTag, a.returnedTag);
  assert.notEqual(c.returnedTag, a.returnedTag);
});

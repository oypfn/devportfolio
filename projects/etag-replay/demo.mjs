import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { request } from 'node:http';
import { createCatalog } from './replay.mjs';

function observe(port, label, validator) {
  return new Promise((resolve, reject) => {
    const req = request({
      host: '127.0.0.1', port, path: '/catalog', method: 'GET', agent: false,
      headers: validator === undefined ? {} : { 'If-None-Match': validator },
    }, res => {
      let bodyBytes = 0;
      res.on('data', chunk => { bodyBytes += chunk.length; });
      res.on('error', reject);
      res.on('end', () => resolve({
        label, status: res.statusCode, bodyBytes,
        sentTag: validator ?? null, returnedTag: res.headers.etag,
      }));
    });
    req.on('error', reject);
    req.setTimeout(2500, () => req.destroy(new Error('Local request timed out')));
    req.end();
  });
}

async function run() {
  const fixture = new URL('./catalogs.json', import.meta.url);
  const { initial, updated } = JSON.parse(await readFile(fixture, 'utf8'));
  const { server, replace } = createCatalog(initial);
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const { port } = server.address();
    const first = await observe(port, 'First download');
    const same = await observe(port, 'Unchanged catalog', first.returnedTag);
    replace(updated);
    const next = await observe(port, 'Catalog changed', first.returnedTag);
    const rows = [first, same, next];
    if (process.argv[2] === '--json') console.log(JSON.stringify(rows, null, 2));
    else {
      for (const row of rows) {
        console.log(`${row.label.padEnd(19)}  ${row.status}  ${row.bodyBytes} body bytes`);
      }
      console.log('Body bytes measured from real local HTTP responses; headers excluded.');
    }
  } finally {
    if (server.listening) await new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
    });
  }
}

run().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});

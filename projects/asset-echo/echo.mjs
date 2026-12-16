import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function scan(root) {
  const groups = new Map();
  let scanned = 0;
  if (!(await lstat(root)).isDirectory()) throw Error('Expected a directory');
  async function visit(dir, prefix = '') {
    for (const entry of await readdir(dir, {withFileTypes: true})) {
      const file = join(dir, entry.name);
      const label = prefix + entry.name;
      if (entry.isDirectory()) { await visit(file, label + '/'); continue; }
      if (!entry.isFile()) throw Error('Not a regular file: ' + label);
      const hash = createHash('sha256');
      let length = 0;
      for await (const chunk of createReadStream(file)) {
        hash.update(chunk);
        length += chunk.length;
      }
      const key = length + ':' + hash.digest('hex');
      if (!groups.has(key)) groups.set(key, {bytesEach: length, paths: []});
      groups.get(key).paths.push(label);
      scanned++;
    }
  }
  await visit(root);
  const copies = [...groups.values()].filter(g => g.paths.length > 1);
  for (const group of copies) group.paths.sort();
  copies.sort((a,b) => a.paths[0] < b.paths[0] ? -1 : a.paths[0] > b.paths[0] ? 1 : 0);
  return {scanned, repeatedBytes: copies.reduce((n,g) => n + (g.paths.length-1)*g.bytesEach, 0), copies};
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.length !== 3) {
    console.error('Usage: node echo.mjs DIRECTORY');
    process.exitCode = 2;
  } else {
    try { console.log(JSON.stringify(await scan(process.argv[2]), null, 2)); }
    catch (error) { console.error(error.message); process.exitCode = 1; }
  }
}

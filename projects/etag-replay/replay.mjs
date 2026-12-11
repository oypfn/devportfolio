import { createHash } from 'node:crypto';
import { createServer } from 'node:http';

// RFC 9110 §§ 5.6.1 and 8.8.3. A comma inside an opaque tag is data.
export function matchesIfNoneMatch(field, currentTag) {
  if (typeof field !== 'string') return false;
  if (/^[ \t]*\*[ \t]*$/.test(field)) return true;
  const token = /(?:W\/)?"[\x21\x23-\x7E\x80-\xFF]*"/y;
  let i = 0;
  let matched = false;
  const skipOWS = () => { while (field[i] === ' ' || field[i] === '\t') i++; };
  while (i < field.length) {
    skipOWS();
    if (i === field.length) break;
    if (field[i] === ',') {
      i++;
      continue;
    }
    token.lastIndex = i;
    const entity = token.exec(field)?.[0];
    if (entity === undefined) return false;
    if (entity.replace(/^W\//, '') === currentTag.replace(/^W\//, '')) matched = true;
    i = token.lastIndex;
    skipOWS();
    if (i < field.length && field[i++] !== ',') return false;
  }
  return matched;
}

function representation(catalog) {
  const body = Buffer.from(JSON.stringify(catalog, null, 2) + '\n', 'utf8');
  const etag = '"' + createHash('sha256').update(body).digest('hex') + '"';
  return { body, etag };
}

export function createCatalog(initial) {
  let current = representation(initial);
  const server = createServer((req, res) => {
    if (req.url?.split('?')[0] !== '/catalog') {
      res.writeHead(404).end();
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const { body, etag } = current;
    const validators = { ETag: etag, 'Cache-Control': 'no-cache' };
    if (matchesIfNoneMatch(req.headers['if-none-match'], etag)) {
      res.writeHead(304, validators).end();
      return;
    }
    res.writeHead(200, {
      ...validators,
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': body.length,
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  });
  return { server, replace: catalog => { current = representation(catalog); } };
}

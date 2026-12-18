import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const token = /(?<!\{)\{\{[ \t]*([A-Za-z_][A-Za-z0-9_]*)[ \t]*\}\}(?!\})/g;
const sort = a => [...a].sort();

function counts(text, location) {
  const result = new Map();
  const rest = text.replace(token, (_, name) => {
    result.set(name, (result.get(name) || 0) + 1);
    return '';
  });
  if (rest.includes('{{') || rest.includes('}}')) {
    throw new TypeError(`Malformed placeholder: ${location}`);
  }
  return result;
}

function readCatalog(path) {
  const data = JSON.parse(readFileSync(path, 'utf8'));
  if (!data || Array.isArray(data) || typeof data !== 'object') {
    throw new TypeError(`${path}: expected a flat object of strings`);
  }
  const catalog = new Map();
  for (const [key, value] of Object.entries(data)) {
    if (typeof value !== 'string') throw new TypeError(`${path}: ${key}: expected a string`);
    catalog.set(key, counts(value, `${path}: ${key}`));
  }
  return catalog;
}

function deficit(from, to) {
  return sort(from.keys()).flatMap(name => {
    const n = from.get(name) - (to.get(name) || 0);
    return n > 0 ? [{ name, count: n }] : [];
  });
}

function compare(source, target) {
  const issues = [];
  let matching = 0;
  for (const key of sort(new Set([...source.keys(), ...target.keys()]))) {
    if (!target.has(key)) issues.push({ key, kind: 'missing_key' });
    else if (!source.has(key)) issues.push({ key, kind: 'extra_key' });
    else {
      const missing = deficit(source.get(key), target.get(key));
      const extra = deficit(target.get(key), source.get(key));
      if (missing.length || extra.length) issues.push({ key, kind: 'tokens', missing, extra });
      else matching++;
    }
  }
  return { sourceKeys: source.size, targetKeys: target.size, matching, issues };
}

function printList(items) {
  return items.map(({ name, count }) => `{{${name}}} × ${count}`).join(', ') || 'none';
}
function render(result) {
  return [
    `Source: ${result.sourceKeys} · Target: ${result.targetKeys} · Matching: ${result.matching} · Issues: ${result.issues.length}`,
    ...result.issues.map(x => {
      if (x.kind === 'tokens') return `${JSON.stringify(x.key)}: missing ${printList(x.missing)}; extra ${printList(x.extra)}`;
      return `${JSON.stringify(x.key)}: ${x.kind === 'missing_key' ? 'missing target key' : 'extra target key'}`;
    }),
  ].join('\n');
}

function main(argv) {
  const [source, target, flag] = argv;
  if (!source || !target || argv.length > 3 || (flag && flag !== '--json')) {
    console.error('Usage: node check.mjs SOURCE.json TARGET.json [--json]');
    return 2;
  }
  try {
    const result = compare(readCatalog(source), readCatalog(target));
    console.log(flag === '--json' ? JSON.stringify(result, null, 2) : render(result));
    return Number(result.issues.length > 0);
  } catch (error) {
    // JSON parser diagnostics may include catalog excerpts; keep them out of CI logs.
    console.error(error instanceof SyntaxError ? 'Input error: invalid JSON' : `Input error: ${error.message}`);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}

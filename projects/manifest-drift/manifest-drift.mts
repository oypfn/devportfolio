import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const HEADER = 'path\tsha256';
const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;
const SHA256 = /^[\da-f]{64}$/i;
type Change = { status: 'ADDED' | 'REMOVED' | 'CHANGED'; path: string };

export function parseManifest(input: string, label: string): Map<string, string> {
  const lines = input.split(/\r?\n/);
  if (lines.at(-1) === '') lines.pop();
  if (lines[0] !== HEADER) throw new Error(`${label}: line 1: expected path<TAB>sha256`);
  const result = new Map<string, string>();
  for (let i = 1; i < lines.length; i++) {
    const [path, digest, ...rest] = lines[i].split('\t');
    const where = `${label}: line ${i + 1}`;
    if (!path || path.split('/').some(s => !SAFE_SEGMENT.test(s) || s === '.' || s === '..')) {
      throw new Error(`${where}: expected a relative slash-separated artifact path`);
    }
    if (rest.length || !digest || !SHA256.test(digest)) {
      throw new Error(`${where}: expected exactly two fields and 64 hex digits for SHA-256`);
    }
    if (result.has(path)) throw new Error(`${where}: duplicate path: ${path}`);
    result.set(path, digest.toLowerCase());
  }
  return result;
}

export function compare(before: Map<string, string>, after: Map<string, string>) {
  const changes: Change[] = [];
  let unchanged = 0;
  for (const path of [...new Set([...before.keys(), ...after.keys()])].sort()) {
    if (!before.has(path)) changes.push({ status: 'ADDED', path });
    else if (!after.has(path)) changes.push({ status: 'REMOVED', path });
    else if (before.get(path) !== after.get(path)) changes.push({ status: 'CHANGED', path });
    else unchanged++;
  }
  return { changes, unchanged };
}

export function render({ changes, unchanged }: ReturnType<typeof compare>): string {
  const counts = { ADDED: 0, REMOVED: 0, CHANGED: 0 };
  const lines = changes.map(({ status, path }) => {
    counts[status]++;
    return `${status}\t${path}`;
  });
  return [...lines,`Summary: ${counts.ADDED} added, ${counts.REMOVED} removed, ${counts.CHANGED} changed, ${unchanged} unchanged`].join('\n');
}

function main(args: string[]): number {
  const check = args[0] === '--check';
  const files = check ? args.slice(1) : args;
  if (files.length !== 2 || files.some(x => x.startsWith('--'))) {
    console.error('Usage: node manifest-drift.mts [--check] BEFORE.tsv AFTER.tsv');
    return 2;
  }
  try {
    const [before, after] = files.map(file => parseManifest(readFileSync(file, 'utf8'), file));
    const result = compare(before, after);
    console.log(render(result));
    return check && result.changes.length ? 1 : 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}

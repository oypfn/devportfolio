import { readFileSync } from 'node:fs';

type Rule = { from: string; to: string };
type Plan = { finalRoutes: string[]; redirects: Rule[] };
type Outcome = 'DIRECT' | 'CHAIN' | 'LOOP' | 'MISSING';
type Result = { start: string; outcome: Outcome; path: string[] };

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const validPath = (value: unknown): value is string =>
  typeof value === 'string' && /^\/(?:[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\/?)?$/.test(value) &&
    !value.endsWith('\n') && !value.endsWith('\r');

export function parsePlan(value: unknown): Plan {
  if (!object(value) || !Array.isArray(value.finalRoutes) || !Array.isArray(value.redirects)) {
    throw new Error('Expected finalRoutes and redirects arrays');
  }
  const finals = new Set<string>();
  for (const [i, route] of value.finalRoutes.entries()) {
    if (!validPath(route)) throw new Error(`Invalid final path at index ${i}`);
    if (finals.has(route)) throw new Error(`Duplicate final route: ${route}`);
    finals.add(route);
  }
  const froms = new Set<string>();
  const rules: Rule[] = [];
  for (const [i, rule] of value.redirects.entries()) {
    if (!object(rule) || !validPath(rule.from) || !validPath(rule.to)) {
      throw new Error(`Invalid redirect at index ${i}`);
    }
    if (froms.has(rule.from)) throw new Error(`Duplicate redirect source: ${rule.from}`);
    if (finals.has(rule.from)) throw new Error(`Source is also a final route: ${rule.from}`);
    froms.add(rule.from);
    rules.push({ from: rule.from, to: rule.to });
  }
  return { finalRoutes: [...finals], redirects: rules };
}

export function inspect(plan: Plan): Result[] {
  const finals = new Set(plan.finalRoutes);
  const links = new Map(plan.redirects.map(rule => [rule.from, rule.to]));
  return [...links.keys()].sort().map(start => {
    const seen = new Set([start]);
    const path = [start];
    let cursor = start;
    for (;;) {
      const next = links.get(cursor);
      if (next === undefined) {
        const outcome = finals.has(cursor) ? (path.length === 2 ? 'DIRECT' : 'CHAIN') : 'MISSING';
        return { start, outcome, path };
      }
      path.push(next);
      if (seen.has(next)) return { start, outcome: 'LOOP', path };
      seen.add(next);
      cursor = next;
    }
  });
}

function summarize(results: Result[]): Record<Outcome, number> {
  const counts = { DIRECT: 0, CHAIN: 0, LOOP: 0, MISSING: 0 };
  for (const result of results) counts[result.outcome]++;
  return counts;
}

function report(results: Result[], counts: Record<Outcome, number>): string {
  const items = results.map(row =>
    '<li><strong class="' + row.outcome.toLowerCase() + '">' + row.outcome + '</strong> <code>' +
    row.path.join(' → ') + '</code></li>').join('');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Redirect Ledger | report</title><style>
* { box-sizing:border-box } body { margin:0; color:#e4edf1; background:#0b1520; font:16px system-ui,sans-serif }
main { width:min(92vw,680px); margin:28px auto; border-top:3px solid #65dfc2; padding-top:16px }
.overline { color:#80e7d0; font-size:12px; font-weight:750; letter-spacing:.14em }
h1 { margin:6px 0; font-size:clamp(31px,7vw,53px); letter-spacing:-.05em; line-height:1 }
p { color:#aebdc8; margin:9px 0 15px; line-height:1.35 }
.summary { display:grid; grid-template-columns:repeat(4,1fr); gap:5px; background:#152637; border-radius:12px; padding:9px 6px; margin-bottom:13px }
.metric { text-align:center; font-size:11px; font-weight:750; letter-spacing:.06em }
.metric span { display:block; font-size:24px; letter-spacing:0 }
ul { padding:0; margin:0; list-style:none }
li { display:flex; align-items:baseline; gap:9px; border-bottom:1px solid #243b4c; padding:7px 0 }
li strong { flex:0 0 65px; font-size:11px; letter-spacing:.07em }
code { min-width:0; overflow-wrap:anywhere; color:#ecf4f8; font:13px ui-monospace,monospace }
.direct { color:#82e6c6 }.chain { color:#ffd178 }.loop,.missing { color:#ffb1ab }
footer { margin-top:12px; color:#aebdc8; font-size:11px; line-height:1.4 }
</style><main><div class="overline">LOCAL ROUTE AUDIT</div><h1>Redirect Ledger</h1>
<p>${results.length} redirect sources checked against declared final routes.</p><div class="summary">${Object.entries(counts).map(([name,value]) => '<div class="metric '+name.toLowerCase()+'"><span>'+value+'</span>'+name+'</div>').join('')}</div>
<ul aria-label="Redirect paths">${items}</ul><footer>Static plan only. No HTTP requests were made.</footer></main></html>\n`;
}

export function cli(args: string[]): number {
  try {
    const [file, format, ...rest] = args;
    if (!file || rest.length || (format !== undefined && !['--json','--html'].includes(format))) {
      throw new Error('Usage: node redirects.ts plan.json [--json|--html]');
    }
    const results = inspect(parsePlan(JSON.parse(readFileSync(file, 'utf8'))));
    const counts = summarize(results);
    if (format === '--html') process.stdout.write(report(results, counts));
    else if (format === '--json') process.stdout.write(JSON.stringify({ counts, results }, null, 2) + '\n');
    else {
      console.log(`REDIRECT LEDGER | ${results.length} redirect sources`);
      for (const result of results) console.log(`${result.outcome.padEnd(7)} ${result.path.join(' -> ')}`);
      console.log(Object.entries(counts).map(([key,value]) => `${key} ${value}`).join(' | '));
    }
    return results.some(row => row.outcome !== 'DIRECT') ? 1 : 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

if (import.meta.main) process.exitCode = cli(process.argv.slice(2));

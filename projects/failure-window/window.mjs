import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const whole = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const plain = x => x !== null && typeof x === 'object' && !Array.isArray(x);

export function analyze(input) {
  if (!plain(input)) throw new Error('Expected an object.');
  const { minutes, threshold, streams } = input;
  if (!whole(minutes, 1, 1440)) throw new Error('minutes must be 1–1440.');
  if (!whole(threshold, 1, minutes)) throw new Error('threshold must be 1–minutes.');
  if (!plain(streams) || !whole(Object.keys(streams).length, 1, 100)) {
    throw new Error('Expected 1–100 named streams.');
  }
  return Object.entries(streams).sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([name, checks]) => {
      if (!/^[a-z][a-z0-9-]{0,31}$/.test(name)) throw new Error('Invalid stream name: ' + name);
      if (!Array.isArray(checks) || checks.length > minutes) throw new Error('Invalid checks for ' + name);
      const samples = new Map();
      for (const check of checks) {
        if (!plain(check) || !whole(check.minute, 0, minutes - 1) || !['pass','fail'].includes(check.result)) {
          throw new Error('Invalid sample in ' + name);
        }
        if (samples.has(check.minute)) throw new Error('Duplicate minute in ' + name + ': ' + check.minute);
        samples.set(check.minute, check.result);
      }
      let run = 0, longest = 0;
      const noData = [], thresholdAt = [], timeline = [];
      for (let minute = 0; minute < minutes; minute++) {
        const sample = samples.get(minute) ?? 'missing';
        timeline.push(sample);
        if (sample === 'fail') {
          run++;
          longest = Math.max(longest, run);
          if (run === threshold) thresholdAt.push(minute);
        } else {
          if (sample === 'missing') noData.push(minute);
          run = 0;
        }
      }
      return { name, longest, noData, thresholdAt, timeline };
    });
}

export function print(input) {
  const format = xs => xs.length ? xs.map(x => String(x).padStart(2,'0')).join(', ') : 'none';
  const lines = analyze(input).map(({name, longest, noData, thresholdAt, timeline}) =>
    name + '  ' + timeline.join(' | ') + '\n' +
    '  Longest: ' + longest + '   Missing: ' + format(noData) + '   Threshold at: ' + format(thresholdAt));
  return 'FAILURE WINDOW · ' + input.threshold + ' consecutive failed samples\n' + lines.join('\n') + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    let [path, mode] = process.argv.slice(2);
    if (!path || process.argv.length > 4 || mode && mode !== '--json') {
      throw new Error('Usage: node window.mjs INPUT.json [--json]');
    }
    const input = JSON.parse(readFileSync(path, 'utf8'));
    process.stdout.write(mode ? JSON.stringify(analyze(input), null, 2) + '\n' : print(input));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}

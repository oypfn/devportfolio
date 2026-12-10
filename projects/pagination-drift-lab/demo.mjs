import { replay, scenarios } from './pagination.mjs';

const args = process.argv.slice(2);
const json = args[0] === '--json';
if (json) args.shift();
if (args.length > 1 || (args[0] && !Object.hasOwn(scenarios, args[0]))) {
  process.stderr.write('Usage: node demo.mjs [--json] [insert|delete|steady]\n');
  process.exitCode = 2;
} else {
  const runs = (args.length ? args : Object.keys(scenarios)).map(replay);
  if (json) process.stdout.write(JSON.stringify(runs, null, 2) + '\n');
  else {
    const list = rows => rows.length ? rows.map(id => '#' + id).join('  ') : '(none)';
    for (const run of runs) {
      console.log(run.event);
      console.log('  Page 1         ' + list(run.first));
      console.log('  Offset page 2  ' + list(run.offset));
      console.log('  Cursor page 2  ' + list(run.cursor));
      console.log('  Repeated       ' + list(run.repeated));
      console.log('  Not on page 2  ' + list(run.missingFromPage));
      console.log('  Offset page 3  ' + list(run.offsetNext));
      console.log('');
    }
  }
}

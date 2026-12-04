import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO, PolicyError, evaluate, formatDate } from '../dispatch.mjs';

const check = (args, field, reason) => assert.throws(
  () => evaluate({...DEMO, ...args}),
  error => error instanceof PolicyError && error.field === field && reason.test(error.message)
);

test('a minute before the cutoff ships on the same business day', () => {
  const {result} = evaluate({...DEMO, time:'15:59'});
  assert.deepEqual(result, {
    orderTime:'15:59', dispatch:'2026-04-10', elapsed:0, reason:'before',
    path:[{date:'2026-04-10', state:'dispatch'}]
  });
});

test('the exact cutoff skips two weekend days and the configured closure', () => {
  const {result, before, boundary} = evaluate(DEMO);
  assert.deepEqual(result, boundary);
  assert.equal(before.orderTime, '15:59');
  assert.equal(before.dispatch, '2026-04-10');
  assert.equal(result.dispatch, '2026-04-14');
  assert.equal(result.elapsed, 4);
  assert.deepEqual(result.path.map(day => day.state), ['cutoff','weekend','weekend','closure','dispatch']);
});

test('a later time follows the same work calendar, without closures going to Monday', () => {
  const output = evaluate({...DEMO, time:'23:59', closures:''}).result;
  assert.equal(output.dispatch, '2026-04-13');
  assert.equal(output.elapsed, 3);
});

test('before-cutoff orders start on the next open day if placed on a closed day', () => {
  assert.equal(evaluate({...DEMO, date:'2026-04-13', time:'09:45'}).result.reason, 'closure');
  const weekend = evaluate({...DEMO, date:'2026-04-11', time:'09:45'}).result;
  assert.equal(weekend.dispatch, '2026-04-14');
  assert.equal(weekend.reason, 'weekend');
  assert.equal(weekend.elapsed, 3);
});

test('a weekend mentioned as a closure is not counted twice', () => {
  const weekend = evaluate({...DEMO, closures:'2026-04-11\n2026-04-13'}).result;
  assert.equal(weekend.elapsed, 4);
  assert.equal(weekend.path.filter(day => day.state === 'closure').length, 1);
});

test('custom cutoff is configurable to the minute, with proper hour rollover', () => {
  const current = evaluate({...DEMO, cutoff:'14:00', time:'13:59'});
  assert.equal(current.cutoff, '14:00');
  assert.equal(current.result.dispatch, '2026-04-10');
  assert.equal(current.before.orderTime, '13:59');
  assert.equal(current.boundary.dispatch, '2026-04-14');
});

test('midnight is a valid cutoff but has no earlier minute in the same day', () => {
  const current = evaluate({...DEMO, cutoff:'00:00', time:'00:00'});
  assert.equal(current.before, null);
  assert.equal(current.result.dispatch, '2026-04-14');
});

test('holiday textarea permits trailing whitespace, blank rows and CRLF', () => {
  const current = evaluate({...DEMO, closures:'\r\n 2026-04-13 \r\n\r\n2026-04-14\r\n'});
  assert.equal(current.result.dispatch, '2026-04-15');
});

test('month boundary, leap day and year boundary keep the civil date valid', () => {
  assert.equal(evaluate({...DEMO, date:'2028-02-28', closures:''}).result.dispatch, '2028-02-29');
  assert.equal(evaluate({...DEMO, date:'2028-12-29', closures:''}).result.dispatch, '2029-01-01');
  assert.equal(evaluate({...DEMO, date:'2099-12-31', closures:''}).result.dispatch, '2100-01-01');
  assert.match(formatDate('2100-01-01'), /enero/);
});

test('spring clock-change weekend advances by civil dates, not elapsed clock hours', () => {
  const current = evaluate({...DEMO,date:'2026-03-27',closures:''}).result;
  assert.equal(current.dispatch, '2026-03-30');
  assert.equal(current.elapsed,3);
  assert.equal(current.path.length,4);
});

test('invalid date, nonexistent day and out-of-scope years are rejected', () => {
  check({date:''}, 'date', /AAAA-MM-DD/);
  check({date:'2026-02-29'}, 'date', /no existe/);
  check({date:'2026-04-31'}, 'date', /no existe/);
  check({date:'1999-12-31'}, 'date', /2000 y 2099/);
  check({date:'2026-4-10'}, 'date', /AAAA-MM-DD/);
});

test('invalid 24-hour time or cutoff fails before a result is produced', () => {
  check({time:'24:00'}, 'time', /hora válida/);
  check({time:'3:00'}, 'time', /hora válida/);
  check({time:'08:60'}, 'time', /hora válida/);
  check({time:'08:30:01'}, 'time', /hora válida/);
  check({cutoff:''}, 'cutoff', /hora válida/);
});

test('invalid and duplicate closures identify the affected input and line', () => {
  check({closures:'2026-04-13\n\n2026-04-31'}, 'closures', /línea 3 no existe/);
  check({closures:'2026-04-13\r\n2026-04-13'}, 'closures', /línea 2 repite/);
  check({closures:'04/13/2026'}, 'closures', /línea 1/);
});

test('closure limits make search bounded', () => {
  const full = Array.from({length:31}, (_,i) => '2026-01-' + String(i+1).padStart(2,'0'));
  assert.equal(evaluate({...DEMO, closures:full.slice(0,30).join('\n')}).result.dispatch, '2026-04-13');
  check({closures:full.join('\n')}, 'closures', /hasta 30/);
  check({closures:' '.repeat(2001)}, 'closures', /demasiado larga/);
});

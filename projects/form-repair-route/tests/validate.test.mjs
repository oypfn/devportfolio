import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate } from '../validate.mjs';

const valid = { email: 'orders@example.com', reference: 'ORD-0043', reason: 'size' };
test('accepts complete valid input', () => assert.deepEqual(validate(valid), []));
test('handles surrounding spaces', () => assert.deepEqual(validate({
  email: ' orders@example.com ', reference: ' ORD-0043  ', reason: ' size ',
}), []));
test('reports all three errors in field order', () => assert.deepEqual(
  validate({ email: 'orders.example.com', reference: '43', reason: '' }).map(e => e.id),
  ['email', 'reference', 'reason'],
));
test('reports missing values separately from malformed values', () => {
  assert.equal(validate({ ...valid, email: '' })[0].message, 'Enter a contact email.');
  assert.equal(validate({ ...valid, reference: '' })[0].message, 'Enter the order reference.');
});
test('rejects whitespace, missing domain suffix and duplicate dots', () => {
  for (const email of ['a b@x.com', 'a@x', 'a@x..com', 'a@@x.com']) {
    assert.equal(validate({ ...valid, email })[0].id, 'email');
  }
});
test('rejects extra digits, missing prefix and lowercase reference', () => {
  for (const reference of ['ORD-12345', '1234', 'ord-1234', 'ORD-１２３４']) {
    assert.equal(validate({ ...valid, reference })[0].id, 'reference');
  }
});
test('rejects a reason that is not in the demo select', () =>
  assert.equal(validate({ ...valid, reason: 'anything' })[0].message, 'Choose one of the listed reasons.'));
test('does not coerce nonstrings into valid inputs', () =>
  assert.deepEqual(validate({ email: null, reference: 43, reason: ['size'] }).map(e => e.id),
    ['email', 'reference', 'reason']));
test('can leave only the original unfixed error', () =>
  assert.deepEqual(validate({ ...valid, reason: '' }).map(e => e.id), ['reason']));

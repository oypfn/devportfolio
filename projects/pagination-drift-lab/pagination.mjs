const fixture = [
  [106, 42], [105, 41], [104, 40], [103, 40], [102, 39], [101, 38]
].map(([id, created]) => Object.freeze({ id, created }));
Object.freeze(fixture);

export const scenarios = Object.freeze({
  insert: 'New ticket #107 is inserted above page 1',
  delete: 'Already-seen ticket #105 is deleted',
  steady: 'Nothing changes between requests'
});
const compare = (a, b) => b.created - a.created || b.id - a.id;
const valid = row => row && Number.isSafeInteger(row.created) &&
  Number.isSafeInteger(row.id) && row.id > 0;
const sort = rows => {
  if (!Array.isArray(rows) || !rows.every(valid) ||
      new Set(rows.map(row => row.id)).size !== rows.length) {
    throw new TypeError('Rows must have unique positive IDs and integer creation keys.');
  }
  return [...rows].sort(compare);
};
const pageSize = limit => {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new RangeError('Page size must be an integer from 1 to 100.');
  }
};
export function offsetPage(rows, limit, offset = 0) {
  pageSize(limit);
  if (!Number.isSafeInteger(offset) || offset < 0) throw new RangeError('Invalid offset.');
  return sort(rows).slice(offset, offset + limit);
}
export function cursorPage(rows, limit, after = null) {
  pageSize(limit);
  if (after !== null && !valid(after)) throw new TypeError('Invalid composite cursor.');
  return sort(rows).filter(row => after === null || compare(row, after) > 0).slice(0, limit);
}
const ids = rows => rows.map(row => row.id);

export function replay(scenario) {
  if (!Object.hasOwn(scenarios, scenario)) throw new RangeError('Unknown scenario.');
  const limit = 3;
  const first = offsetPage(fixture, limit);
  const marker = first.at(-1);
  const after = scenario === 'insert' ? [{ id: 107, created: 43 }, ...fixture] :
    scenario === 'delete' ? fixture.filter(row => row.id !== 105) : fixture;
  const offset = offsetPage(after, limit, limit);
  const cursor = cursorPage(after, limit, marker);
  return {
    scenario, event: scenarios[scenario], first: ids(first), marker,
    offset: ids(offset), cursor: ids(cursor),
    repeated: ids(offset.filter(row => first.some(old => old.id === row.id))),
    missingFromPage: ids(cursor.filter(row => !offset.some(old => old.id === row.id))),
    offsetNext: ids(offsetPage(after, limit, limit * 2))
  };
}

import { replay } from './pagination.mjs';
const get = id => document.getElementById(id);
const buttons = [...document.querySelectorAll('[data-mode]')];
const ref = id => '#' + id;
function tokens(id, rows, repeats = []) {
  get(id).replaceChildren(...rows.map(n => {
    const node = document.createElement('span');
    const repeat = repeats.includes(n);
    node.textContent = ref(n);
    if (repeat) node.className = 'repeat';
    return node;
  }));
}
function show(mode) {
  const r = replay(mode);
  for (const btn of buttons) btn.setAttribute('aria-pressed', btn.dataset.mode === mode);
  get('event').textContent = r.event + '.';
  get('marker').textContent = 'Continue below (‘created’ = ' + r.marker.created + ', ‘id’ = ' + r.marker.id + ').';
  tokens('first', r.first);
  tokens('offset', r.offset, r.repeated);
  tokens('cursor', r.cursor);
  const issue = r.repeated.length ? ref(r.repeated[0]) + ' repeats; ' + ref(r.missingFromPage[0]) + ' is pushed to page 3.' :
    r.missingFromPage.length ? ref(r.missingFromPage[0]) + ' is skipped.' : 'No drift in this run.';
  get('issue').textContent = issue;
  get('benefit').textContent = 'Continues at #103, including the tie on creation time.';
  get('announce').textContent = r.event + '. Offset: ' + issue + ' Cursor: ' + r.cursor.map(ref).join(', ') + '.';
}
for (const btn of buttons) btn.addEventListener('click', () => show(btn.dataset.mode));
show('insert');

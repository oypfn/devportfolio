import { auditImage, cases } from './audit.mjs';

const $ = id => document.getElementById(id);
const state = cases.map(entry => ({ ...entry }));
const icons = {
  calendar: '<rect x="4" y="6" width="24" height="22" rx="3"/><path d="M4 13h24M11 3v6m10-6v6M10 19h2m4 0h2m4 0h2M10 24h2m4 0h2"/>',
  map: '<path d="M16 28s9-7.5 9-16a9 9 0 1 0-18 0c0 8.5 9 16 9 16z"/><circle cx="16" cy="12" r="3"/>',
  ticket: '<path d="M5 8h22v5a3 3 0 0 0 0 6v5H5v-5a3 3 0 0 0 0-6V8Zm14 0v3m0 4v2m0 4v3"/>',
  wave: '<path d="M3 19c4.5-9 8.5-9 13 0s8.5 9 13 0"/>',
  file: '<path d="M8 3h10l7 7v19H8Zm10 0v7h7M12 16h9m-9 5h9"/>',
};
const status = { error: 'Error', aviso: 'Aviso', bien: 'Sin hallazgos' };
const rank = { error: 2, aviso: 1, bien: 0 };
let selected = 2;

function severity(findings) {
  return findings.reduce((max, { severity: current }) => rank[current] > rank[max] ? current : max, 'bien');
}
const esc = str => str.replace(/[&"<>]/gu, c => ({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[c]));

function render(activeControls = true) {
  const results = state.map(auditImage);
  const levels = results.map(result => severity(result.findings));
  for (const [id, value] of [['bad','error'],['warn','aviso'],['ok','bien']]) {
    $(id).textContent = levels.filter(level => level === value).length;
  }
  if (!$('case-list').children.length) {
    for (const [i, entry] of state.entries()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'case';
      const index = document.createElement('span');
      index.className = 'case-index';
      index.textContent = String(i + 1).padStart(2, '0');
      index.setAttribute('aria-hidden', 'true');
      const words = document.createElement('span');
      const title = document.createElement('b');
      title.textContent = entry.title;
      const label = document.createElement('small');
      words.append(title, label);
      button.append(index, words);
      button.addEventListener('click', () => { selected = i; render(); });
      $('case-list').append(button);
    }
  }
  [...$('case-list').children].forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === selected));
    button.dataset.level = levels[i];
    button.querySelector('small').textContent = status[levels[i]];
  });

  const entry = state[selected], result = results[selected];
  $('active-title').textContent = entry.title;
  $('clue').textContent = entry.clue;
  $('finding').replaceChildren(...result.findings.map(item => {
    const row = document.createElement('li');
    row.className = item.severity;
    row.textContent = item.message;
    return row;
  }));
  $('name-preview').textContent = result.linkName === null ? '' :
    'Nombre estimado: ' + (result.linkName || 'ninguno');
  $('name-preview').hidden = result.linkName === null;
  $('link-row').hidden = $('label-row').hidden = !entry.link;

  if (activeControls) {
    $('intent').value = entry.intent;
    $('present').checked = entry.alt !== null;
    $('alt').value = entry.alt || '';
    $('alt').disabled = entry.alt === null;
    $('link-text').value = entry.text;
    $('aria-label').value = entry.label;
  }

  const img = document.createElement('img');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="#6747cf" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">'+icons[entry.art]+'</svg>';
  img.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
  img.width = img.height = 34;
  if (entry.alt !== null) img.alt = entry.alt;
  let markup = '<img src="icono.svg"' + (entry.alt === null ? '' : ' alt="' + esc(entry.alt) + '"') + '>';
  if (entry.link) {
    const a = document.createElement('a');
    a.href = '#active-title';
    if (entry.label.trim()) a.setAttribute('aria-label',entry.label);
    a.append(img);
    if (entry.text.trim()) a.append(' ' + entry.text);
    $('preview').replaceChildren(a);
    markup = '<a href="#ejemplo"' + (entry.label.trim() ? ' aria-label="' + esc(entry.label) + '"' : '') + '>\n  ' + markup +
      (entry.text.trim() ? '\n  ' + esc(entry.text) : '') + '\n</a>';
  } else $('preview').replaceChildren(img);
  $('markup').textContent = markup;
}

$('present').addEventListener('change', () => {
  state[selected].alt = $('present').checked ? '' : null;
  render();
});
$('intent').addEventListener('change', () => { state[selected].intent = $('intent').value; render(false); });
for (const [id, key] of [['alt','alt'],['link-text','text'],['aria-label','label']]) {
  $(id).addEventListener('input', () => { state[selected][key] = $(id).value; render(false); });
}
$('reset').addEventListener('click', () => {
  state.splice(0, state.length, ...cases.map(entry => ({ ...entry })));
  render();
});
render();

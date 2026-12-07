import {measure} from './budget.mjs';
const $ = id => document.getElementById(id);
const source = $('source'), limit = $('limit'), normalize = $('nfc');
const prefix = $('prefix'), copy = $('copy'), status = $('status'), units = $('units');
const maxShown = 60;
function visible(g) {
  return ({' ':'␠','\t':'⇥','\n':'↵','\r\n':'↵','\r':'↵'})[g] ?? g;
}
function render() {
  $('copy-status').textContent = '';
  units.replaceChildren();
  $('omitted').hidden = true;
  try {
    if (!limit.validity.valid || limit.value === '') throw new RangeError('Introduce un límite entero de 0 a 100 000 bytes.');
    const m = measure(source.value, limit.valueAsNumber, normalize.checked);
    status.classList.toggle('error', m.excess > 0);
    status.textContent = m.excess ? `El original excede el límite por ${m.excess} B.` : 'El texto completo cabe en el límite.';
    for (const [id, value] of [['total',m.total],['used',m.used],['left',m.remaining]]) $(id).textContent = `${value} B`;
    prefix.value = m.prefix;
    copy.disabled = !m.prefix;
    for (const {segment,size,fits} of m.graphemes.slice(0,maxShown)) {
      const row = document.createElement('li'), cell = document.createElement('strong'), label = document.createElement('span');
      row.classList.toggle('excluded',!fits);
      cell.textContent = visible(segment);
      label.textContent = `${size} B`;
      row.setAttribute('aria-label',`${visible(segment)}: ${size} bytes, ${fits?'incluido':'fuera del prefijo'}`);
      row.append(cell,label); units.append(row);
    }
    if (m.graphemes.length > maxShown) {
      $('omitted').hidden = false;
      $('omitted').textContent = `Mostrando ${maxShown} de ${m.graphemes.length} grafemas. Los totales incluyen todos.`;
    }
  } catch (e) {
    status.classList.add('error');
    status.textContent = e.message;
    for (const id of ['total','used','left']) $(id).textContent = '–';
    prefix.value = ''; copy.disabled = true;
  }
}
function example(text, max) {
  source.value = text; limit.value = max; normalize.checked = false; render();
}
$('sample').addEventListener('click',()=>example('Pedido listo 👩🏽‍💻 café',24));
$('accent').addEventListener('click',()=>example('Cafe\u0301',5));
[source,limit,normalize].forEach(el=>el.addEventListener('input',render));
copy.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(prefix.value); $('copy-status').textContent='Copiado.'; }
  catch { prefix.focus(); prefix.select(); $('copy-status').textContent='Texto seleccionado; usa Ctrl+C o ⌘C.'; }
});
render();

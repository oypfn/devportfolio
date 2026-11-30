'use strict';
const {validate, demo} = globalThis.CSVPreflight;
const byId = id => document.getElementById(id);
let request = 0;
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function show(result) {
  byId('summary').textContent = result.issues.length ? 'Hay que revisar el archivo' : 'Archivo listo para importar';
  const labels = {',':'Coma',';':'Punto y coma','\t':'Tabulación'};
  byId('stats').replaceChildren(...[result.rows + ' filas', result.issues.length + ' incidencias', labels[result.delimiter]]
    .filter(x => x !== undefined).map(x => element('span', x)));
  const list = byId('issues'), max = 200;
  list.replaceChildren();
  for (const issue of result.issues.slice(0, max)) {
    const li = element('li', '');
    li.append(element('b', issue.line ? 'Línea ' + issue.line : 'Archivo'), document.createTextNode(issue.message));
    list.append(li);
  }
  if (result.issues.length > max) list.append(element('li', 'Se muestran las primeras ' + max + ' incidencias.'));
  if (!result.issues.length) list.append(element('li','No se han encontrado incidencias.'));
  byId('result').hidden = false;
}
function problem(message) { show({ rows: 0, issues: [{ message }] }); }
byId('demo').addEventListener('click', () => { request++; byId('file').value = ''; show(validate(demo)); });
byId('file').addEventListener('change', async event => {
  const token = ++request;
  const file = event.target.files[0];
  if (!file) { byId('result').hidden = true; return; }
  byId('result').hidden = true;
  if (file.size > 2_000_000) { problem('El archivo supera los 2 MB.'); return; }
  let source;
  try { source = new TextDecoder('utf-8', {fatal:true}).decode(await file.arrayBuffer()); }
  catch { if (token === request) problem('No se ha podido leer el archivo. Guárdalo como CSV UTF-8.'); return; }
  if (token === request) show(validate(source));
});

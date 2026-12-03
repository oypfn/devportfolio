import { WIDTHS, MODES, classify } from './measure.mjs';
const $ = selector => document.querySelector(selector);
const cards = $('#cards');
const bank = $('#probe-bank');
const preview = $('#preview');
const status = $('#probe-status');
const modeButtons = [...document.querySelectorAll('[data-mode]')];
const MOBILE_HEIGHT = 445;
const modeNames = { before: 'Antes', after: 'Corregido' };
const results = new Map();
const key = (width, mode) => width + ':' + mode;
let chosenWidth = 390;
let chosenMode = 'before';
let activePreview = null;

function makeFrame(width, mode) {
  const iframe = document.createElement('iframe');
  iframe.width = String(width);
  iframe.height = String(MOBILE_HEIGHT);
  iframe.src = './fixture.html?mode=' + mode;
  iframe.title = 'Inventario de muestra, ' + modeNames[mode] + ', ' + width + ' píxeles';
  return iframe;
}

function readFrame(iframe, width, mode) {
  const doc = iframe.contentDocument;
  const root = doc?.documentElement;
  const table = doc?.querySelector('[data-local-scroll]');
  if (!root || !table || root.dataset.mode !== mode) throw Error('No se pudo cargar el ejemplo.');
  return classify({
    width, frameWidth: iframe.contentWindow.innerWidth, viewport: root.clientWidth,
    documentWidth: Math.max(root.scrollWidth, doc.body.scrollWidth),
    tableWidth: table.scrollWidth, tableViewport: table.clientWidth,
    probes: Array.from(doc.querySelectorAll('[data-probe]'), element => {
      const bounds = element.getBoundingClientRect();
      return { name: element.dataset.probe, left: bounds.left, right: bounds.right, local: !!element.closest('[data-local-scroll]') };
    })
  });
}

function measure(width, mode) {
  return new Promise(resolve => {
    const iframe = makeFrame(width, mode);
    iframe.tabIndex = -1;
    let settled = false;
    const finish = result => {
      if (settled) return;
      settled = true;
      clearTimeout(expire);
      results.set(key(width, mode), result);
      iframe.remove();
      resolve();
    };
    const expire = setTimeout(() => finish({error: 'No se recibió la medición.'}), 5000);
    iframe.addEventListener('load', () => {
      try { finish(readFrame(iframe, width, mode)); }
      catch (error) { finish({error: error.message}); }
    }, {once:true});
    iframe.addEventListener('error', () => finish({error:'No se pudo abrir la vista.'}), {once:true});
    bank.append(iframe);
  });
}

function textElement(tag, cls, content) {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = content;
  return el;
}

function renderMatrix() {
  cards.replaceChildren();
  WIDTHS.forEach(width => {
    const button = textElement('button', 'card', '');
    button.type = 'button';
    button.dataset.width = String(width);
    const heading = textElement('span','card-width',String(width));
    heading.append(textElement('small','','px'));
    button.append(heading);
    MODES.forEach(mode => {
      const outcome = results.get(key(width, mode));
      const row = textElement('span','card-row',modeNames[mode]);
      const state = outcome?.error ? 'error' : outcome?.pageOverflow > 0 ? 'fail' : 'pass';
      const measure = outcome?.error ? 'Sin medida' : outcome.pageOverflow ? '+' + outcome.pageOverflow + ' px' : '0 px';
      row.append(textElement('span','result ' + state,measure));
      button.append(row);
    });
    button.addEventListener('click', () => { chosenWidth = width; renderInspector(); });
    cards.append(button);
  });
}

function positionFrame() {
  if (!activePreview) return;
  const { device, iframe, width } = activePreview;
  const scale = Math.min(1, Math.max(.1,(preview.clientWidth - 5) / width));
  const displayWidth = Math.floor(width * scale) + 5;
  device.style.width = displayWidth + 'px';
  device.style.height = (Math.floor(MOBILE_HEIGHT * scale) + 4) + 'px';
  iframe.style.transform = 'scale(' + scale + ')';
  $('#screen-scale').textContent = scale < 1 ? 'Vista al ' + Math.round(scale * 100) + ' %' : 'Vista al 100 %';
}

function renderInspector() {
  document.querySelectorAll('[data-width]').forEach(button => button.setAttribute('aria-pressed',String(Number(button.dataset.width) === chosenWidth)));
  modeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === chosenMode)));
  const result = results.get(key(chosenWidth, chosenMode));
  if (!result) return;

  $('#screen-label').textContent = chosenWidth + ' px · ' + modeNames[chosenMode];
  const evidence = $('#evidence-title');
  const detail = $('#evidence-detail');
  const list = $('#evidence-list');
  list.replaceChildren();
  if (result.error) {
    evidence.textContent = 'No se pudo medir esta vista';
    detail.textContent = result.error;
  } else {
    evidence.textContent = result.pageOverflow ? 'La página gana ' + result.pageOverflow + ' px de más' : 'La página no se desborda';
    detail.textContent = 'Documento: ' + result.documentWidth + ' px. Ancho visible: ' + result.viewport + ' px.';
    if (result.pageOverflow && result.candidates.length === 0)
      list.append(textElement('li','','No se identificó un candidato en los controles marcados.'));
    for (const candidate of result.candidates) {
      const label = candidate.name === 'toolbar' ? 'Barra de filtros' : candidate.name;
      list.append(textElement('li','',label + ': ' + (candidate.left ? candidate.left + ' px por la izquierda' : '') +
        (candidate.left && candidate.right ? ' y ' : '') + (candidate.right ? candidate.right + ' px por la derecha' : '') + '.'));
    }
    list.append(textElement('li','','Tabla: ' + result.table.localOverflow + ' px de scroll interno.'));
  }

  const iframe = makeFrame(chosenWidth, chosenMode);
  const device = textElement('div','device' + (result.pageOverflow ? ' boundary-alert' : ''),'');
  device.append(iframe);
  preview.replaceChildren(device);
  activePreview = { device, iframe, width: chosenWidth };
  positionFrame();
}

modeButtons.forEach(button => button.addEventListener('click', () => {
  chosenMode = button.dataset.mode;
  renderInspector();
}));

if (typeof ResizeObserver === 'function') new ResizeObserver(positionFrame).observe(preview);
else window.addEventListener('resize', positionFrame);

$('#export').addEventListener('click', () => {
  const snapshot = { tool:'Responsive Overflow QA', fixture:'Inventario de muestra', unit:'px CSS', results:{} };
  for (const [k,v] of results) snapshot.results[k] = v;
  const url = URL.createObjectURL(new Blob([JSON.stringify(snapshot, null, 2) + '\n'], {type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'responsive-overflow-qa.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

await Promise.all(WIDTHS.flatMap(width => MODES.map(mode => measure(width, mode))));
const measured = [...results.values()].filter(result => !result.error).length;
status.textContent = measured === 6 ? '6 de 6 vistas medidas' : measured + ' de 6 vistas medidas';
if (measured === 0) status.classList.add('failed-probe');
renderMatrix();
renderInspector();
$('#export').disabled = measured === 0;

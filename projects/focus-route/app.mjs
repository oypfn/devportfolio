import { compareRoute, createReport, itemName, routeNames, stepIndex } from './route.mjs';

const modes = ['before', 'after'];
const elements = Object.fromEntries(modes.map(mode => [
  mode, [...document.querySelectorAll('[data-fixture="' + mode + '"] [data-item]')]
]));
const sequences = Object.fromEntries(modes.map(mode => [mode, elements[mode].map(el => el.dataset.item)]));
const modeButtons = [...document.querySelectorAll('[data-mode]')];
const status = document.querySelector('#status');
const statusTitle = status.querySelector('strong');
const statusDetail = status.querySelector('span');
const prev = document.querySelector('#prev');
const next = document.querySelector('#next');
const play = document.querySelector('#play');
const enter = document.querySelector('#enter');
const copy = document.querySelector('#copy');
const copyStatus = document.querySelector('#copy-status');

let mode = 'before';
let step = -1;
let timer = null;

function draw(message) {
  modeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  for (const [key, list] of Object.entries(elements)) {
    list.forEach((element, index) => element.toggleAttribute('data-current', key === mode && index === step));
  }
  prev.disabled = step < 1;
  next.disabled = step >= elements[mode].length - 1;
  statusTitle.textContent = step < 0 ? 'Listo para empezar.' : 'Paso ' + (step + 1) + ' de ' + elements[mode].length + ' · ' + itemName(sequences[mode][step]) + '.';
  statusDetail.textContent = message ? ' ' + message :
    step < 0 ? ' Elige una ruta y recórrela.' : mode === 'before' ? ' Ruta antes del cambio.' : ' Ruta después del cambio.';
}

function stop() {
  clearTimeout(timer);
  timer = null;
  play.replaceChildren(document.createRange().createContextualFragment('<span aria-hidden="true">▷</span> Reproducir'));
}

function run() {
  if (timer !== null) {
    stop();
    draw('Reproducción pausada.');
    return;
  }
  step = 0;
  play.replaceChildren(document.createRange().createContextualFragment('<span aria-hidden="true">Ⅱ</span> Pausar'));
  draw('Reproducción de la ruta.');
  function tick() {
    if (step === elements[mode].length - 1) {
      stop();
      draw('Reproducción finalizada.');
      return;
    }
    step++;
    draw('Reproducción de la ruta.');
    timer = setTimeout(tick, 850);
  }
  timer = setTimeout(tick, 850);
}

for (const [key, list] of Object.entries(elements)) {
  const pane = document.querySelector('#panel-' + key);
  const count = compareRoute(sequences[key]).length;
  pane.querySelector('.badge').lastChild.textContent = ' ' + count + ' fuera de lugar';
  pane.querySelector('.pathline span').textContent = routeNames(sequences[key]);
  list.forEach((element, idx) => {
    element.addEventListener('focus', () => {
      stop();
      mode = key;
      step = idx;
      draw('Foco real del navegador.');
    });
    element.addEventListener('click', () => {
      stop();
      mode = key;
      step = idx;
      draw('Control de demostración. No realiza ningún trámite.');
    });
  });
}

for (const button of modeButtons) {
  button.addEventListener('click', () => {
    stop();
    mode = button.dataset.mode;
    step = -1;
    draw();
  });
}

function stepBy(delta, control) {
  stop();
  step = stepIndex(step, delta, elements[mode].length);
  // A disabled control cannot keep focus. Move it to the other step control
  // before disabling, so keyboard users stay in the transport.
  if (document.activeElement === control) {
    if (control === next && step === elements[mode].length - 1) prev.focus();
    if (control === prev && step === 0) next.focus();
  }
  draw('Recorrido manual.');
}
prev.addEventListener('click', () => stepBy(-1, prev));
next.addEventListener('click', () => stepBy(1, next));
play.addEventListener('click', run);
enter.addEventListener('click', () => { stop(); elements[mode][0]?.focus(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && timer !== null) {
    stop();
    draw('Reproducción detenida.');
  }
});

copy.addEventListener('click', async () => {
  const report = createReport(sequences.before, sequences.after);
  try {
    await navigator.clipboard.writeText(report);
    copyStatus.textContent = 'Informe copiado.';
  } catch {
    const fallback = document.querySelector('#fallback');
    fallback.hidden = false;
    fallback.open = true;
    const field = document.querySelector('#report');
    field.value = report;
    field.focus();
    field.select();
    copyStatus.textContent = 'Informe seleccionado para copiar.';
  }
});

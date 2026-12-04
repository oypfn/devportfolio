import { DEMO, PolicyError, evaluate, formatDate } from './dispatch.mjs';

const get = id => document.getElementById(id);
const form = get('policy');
const fields = Object.keys(DEMO);
const reasons = {
  before: 'Antes del corte, en día hábil.',
  cutoff: 'Hora de corte alcanzada.',
  weekend: 'Pedido en fin de semana.',
  closure: 'Pedido en un día de cierre.'
};
const states = {
  cutoff: 'Corte alcanzado', weekend: 'Fin de semana', closure: 'Cierre de empresa', dispatch: 'Expedición'
};
const el = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const upperFirst = value => value[0].toLocaleUpperCase('es-ES') + value.slice(1);

function card(label, item, kind) {
  const box = el('article', '', `card ${kind}`);
  box.append(el('h3', label, 'card-title'));
  if (!item) {
    box.append(el('p', 'El corte a las 00:00 no tiene un minuto anterior en la misma fecha.'));
    return box;
  }
  box.append(el('div', item.orderTime, 'sample-time'));
  box.append(el('div', item.elapsed === 0 ? 'SALE EL MISMO DÍA' : 'PASO A SIGUIENTE HÁBIL', 'state'));
  box.append(el('p', upperFirst(formatDate(item.dispatch)), 'ship-date'));
  return box;
}

function render(result) {
  get('cutoff-chip').textContent = `Corte ${result.cutoff}`;
  get('comparison').replaceChildren(
    card('UN MINUTO ANTES', result.before, 'prior'),
    card('EN EL CORTE', result.boundary, 'boundary')
  );
  const item = result.result;
  const waiting = `${item.elapsed} ${item.elapsed === 1 ? 'día natural' : 'días naturales'} de diferencia.`;
  get('decision').textContent = `Tu pedido (${item.orderTime}): sale el ${formatDate(item.dispatch)}. ${reasons[item.reason]} ${waiting}`;
  get('timeline').replaceChildren(...item.path.map(step => {
    const node = el('li', '', step.state === 'dispatch' ? 'final' : '');
    const time = el('time', upperFirst(formatDate(step.date)));
    time.dateTime = step.date;
    node.append(time, el('span', states[step.state]));
    return node;
  }));
  get('route').hidden = false;
}

function update(moveFocus = false) {
  for (const id of fields) get(id).removeAttribute('aria-invalid');
  get('error').hidden = true;
  try {
    render(evaluate(Object.fromEntries(fields.map(id => [id, get(id).value]))));
  } catch (problem) {
    if (!(problem instanceof PolicyError)) throw problem;
    get('comparison').replaceChildren();
    get('cutoff-chip').textContent = '';
    get('decision').textContent = '';
    get('route').hidden = true;
    const input = get(problem.field);
    input.setAttribute('aria-invalid', 'true');
    const error = get('error');
    error.hidden = false;
    error.textContent = problem.message;
    if (moveFocus) input.focus();
  }
}

function reset() {
  for (const [id, value] of Object.entries(DEMO)) get(id).value = value;
  update();
}
form.addEventListener('submit', event => { event.preventDefault(); update(true); });
get('reset').addEventListener('click', reset);
reset();

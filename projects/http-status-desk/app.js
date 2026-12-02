(function () {
  'use strict';
  const { DEMO, parse, summarize } = globalThis.StatusDesk;
  const get = id => document.getElementById(id);
  const number = new Intl.NumberFormat('es-ES');
  const percent = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1, style: 'percent' });
  const latency = n => n === null ? '—' : number.format(n) + ' ms';
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  let report;
  function renderRoutes() {
    const query = get('filter').value.trim().toLowerCase();
    const rows = report.routes.filter(route => route.key.toLowerCase().includes(query));
    const nodes = rows.map(r => {
      const row = el('tr'), th = el('th', r.key);
      th.scope = 'row';
      row.append(th, el('td', number.format(r.count)), el('td', number.format(r.failed), r.failed ? 'danger' : 'muted'), el('td', latency(r.p95)));
      return row;
    });
    if (!nodes.length) {
      const row = el('tr'), cell = el('td', 'No hay rutas que mostrar.', 'muted');
      cell.colSpan = 4;
      row.append(cell);
      nodes.push(row);
    }
    get('route-rows').replaceChildren(...nodes);
  }
  function analyze(example = false) {
    try {
      const { rows, rejected } = parse(get('raw').value);
      report = summarize(rows);
      get('source').textContent = example ? 'DATOS DE EJEMPLO' : 'REGISTRO PEGADO';
      get('total').textContent = number.format(report.count);
      get('errors').textContent = number.format(report.failures);
      get('rate').textContent = report.count ? percent.format(report.failures / report.count) + ' del total' : 'sin datos';
      get('latency').textContent = latency(report.p95);
      get('bar').replaceChildren(...report.families.map((count,i) => {
        const part = el('span', undefined, 'family-' + (i + 1));
        part.style.flexGrow = String(count);
        part.hidden = !count;
        return part;
      }));
      get('legend').replaceChildren(...report.families.map((count,i) => {
        const item = el('li');
        item.append(el('span', undefined, 'dot family-' + (i + 1)), el('span', (i + 1) + 'xx'), el('b', number.format(count)));
        return item;
      }));
      renderRoutes();
      const names = rejected.slice(0, 8).join(', ');
      get('message').textContent = rejected.length ? 'Filas omitidas: ' + rejected.length + ' (líneas ' + names + (rejected.length > 8 ? ', …' : '') + ').' : rows.length ? 'Registro analizado sin filas inválidas.' : 'Pega al menos una petición válida.';
    } catch (e) {
      get('message').textContent = 'No se pudo analizar: ' + e.message;
    }
  }
  function sample() {
    get('raw').value = DEMO;
    get('filter').value = '';
    analyze(true);
  }
  get('analyze').addEventListener('click', () => analyze());
  get('sample').addEventListener('click', sample);
  get('filter').addEventListener('input', renderRoutes);
  sample();
})();

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.StatusDesk = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const DEMO = [
    'GET /api/productos 200 88','GET /api/productos 200 96',
    'GET /api/productos 200 105','GET /api/productos 200 112',
    'GET /api/productos 200 115','GET /api/productos 200 120',
    'GET /api/pedidos 200 160','GET /api/pedidos 200 194',
    'GET /api/pedidos 500 781','GET /api/pedidos 502 836',
    'POST /api/login 401 103','POST /api/login 200 146',
    'POST /api/login 200 155','GET /api/salud 200 42',
    'GET /api/salud 200 44','GET /api/salud 200 48',
    'GET /api/salud 200 51','GET /api/salud 200 55',
    'GET /api/salud 200 63','GET /api/salud 200 71'
  ].join('\n');
  const LIMIT = 150_000;
  function parse(raw) {
    if (typeof raw !== 'string') throw new TypeError('Se esperaba texto.');
    if (raw.length > LIMIT) throw new RangeError('El registro supera los 150.000 caracteres permitidos.');
    const rows = [], rejected = [];
    raw.split(/\r?\n/).forEach((line, i) => {
      if (!line.trim() || line.trim().startsWith('#')) return;
      const m = /^(GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)\s+(\/[A-Za-z0-9._~%\/\-]{0,255})(?:\?\S*)?\s+([1-5]\d\d)\s+(\d{1,8})$/.exec(line.trim());
      if (!m) { rejected.push(i + 1); return; }
      rows.push({ method: m[1], route: m[2], status: Number(m[3]), ms: Number(m[4]) });
    });
    return { rows, rejected };
  }
  function p95(values) {
    if (!values.length) return null;
    const ordered = [...values].sort((a, b) => a - b);
    return ordered[Math.ceil(0.95 * ordered.length) - 1];
  }
  function summarize(rows) {
    const groups = new Map(), families = Array(5).fill(0);
    for (const row of rows) {
      families[Math.floor(row.status / 100) - 1]++;
      const key = row.method + ' ' + row.route;
      const item = groups.get(key) || { key, count: 0, failed: 0, samples: [] };
      item.count++;
      if (row.status >= 500) item.failed++;
      item.samples.push(row.ms);
      groups.set(key, item);
    }
    const routes = [...groups.values()].map(({key,count,failed,samples}) => ({key,count,failed,p95:p95(samples)})).sort((a,b) => b.failed-a.failed || b.p95-a.p95 || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    return { count: rows.length, failures: families[4], families, p95: p95(rows.map(x => x.ms)), routes };
  }
  return { DEMO, LIMIT, parse, p95, summarize };
});

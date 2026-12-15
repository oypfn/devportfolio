import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const campos = ['título', 'sala', 'hora'];
function registro(v) {
  return v && Object.getPrototypeOf(v) === Object.prototype
    && Object.keys(v).length === campos.length
    && campos.every(k => Object.hasOwn(v, k) && typeof v[k] === 'string'
      && !/[\x00-\x1f\x7f]/u.test(v[k]) && v[k].length <= 120);
}
export function fusionar(base, local, remoto) {
  if (![base, local, remoto].every(registro)) throw new TypeError('Se esperan tres fichas completas con título, sala y hora.');
  return campos.map(campo => {
    const b = base[campo], l = local[campo], r = remoto[campo];
    if (l === r) return { campo, valor: l, origen: l === b ? 'sin cambios' : 'mismo cambio' };
    if (l === b) return { campo, valor: r, origen: 'remoto' };
    if (r === b) return { campo, valor: l, origen: 'local' };
    return { campo, conflicto: true, base: b, local: l, remoto: r };
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 3) throw new Error('Uso: node fusion.mjs demo.json');
    const { base, local, remoto } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
    const filas = fusionar(base, local, remoto);
    const conflictos = filas.filter(f => f.conflicto).length;
    console.log(JSON.stringify({ fusionCompleta: conflictos === 0, conflictos, filas }, null, 2));
    process.exitCode = conflictos ? 1 : 0;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}

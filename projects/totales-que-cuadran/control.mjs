import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const objeto = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const noNegativo = x => Number.isSafeInteger(x) && x >= 0;
const nombreValido = x => typeof x === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(x);
function sumar(a, b) {
  const total = a + b;
  if (!Number.isSafeInteger(total)) throw new Error('Total fuera del rango entero seguro.');
  return total;
}

export function auditar(fuente) {
  if (!objeto(fuente) || !objeto(fuente.control) || !objeto(fuente.control.grupos) ||
      !Number.isInteger(fuente.paginasEsperadas) || fuente.paginasEsperadas < 1 ||
      fuente.paginasEsperadas > 10000 || !Array.isArray(fuente.paginas)) {
    throw new Error('Se requieren de 1 a 10.000 páginas esperadas, un control y una lista de páginas.');
  }
  const { control, paginasEsperadas, paginas } = fuente;
  const controles = Object.entries(control.grupos);
  if (!noNegativo(control.total) || controles.length === 0 ||
      controles.some(([grupo, valor]) => !nombreValido(grupo) || !noNegativo(valor)) ||
      controles.reduce((acc, [, valor]) => sumar(acc, valor), 0) !== control.total) {
    throw new Error('Los subtotales de control deben ser enteros no negativos y sumar el total declarado.');
  }
  const local = new Map(controles.map(([grupo]) => [grupo, { cantidad: 0, paginas: new Set() }]));
  const leidas = new Set();
  let total = 0;
  for (const pagina of paginas) {
    if (!objeto(pagina) || !Number.isInteger(pagina.numero) || pagina.numero < 1 ||
        pagina.numero > paginasEsperadas || leidas.has(pagina.numero) || !Array.isArray(pagina.filas)) {
      throw new Error('Hay una página repetida, fuera de rango o sin lista de filas.');
    }
    leidas.add(pagina.numero);
    for (const fila of pagina.filas) {
      if (!objeto(fila) || !nombreValido(fila.grupo) || !noNegativo(fila.cantidad)) {
        throw new Error('Fila inválida en la página ' + pagina.numero + '.');
      }
      const g = local.get(fila.grupo) ?? { cantidad: 0, paginas: new Set() };
      g.cantidad = sumar(g.cantidad, fila.cantidad);
      g.paginas.add(pagina.numero);
      local.set(fila.grupo, g);
      total = sumar(total, fila.cantidad);
    }
  }
  const faltan = Array.from({ length: paginasEsperadas }, (_, i) => i + 1).filter(n => !leidas.has(n));
  const completo = faltan.length === 0;
  const grupos = [...local].sort(([a], [b]) => a.localeCompare(b, 'es')).map(([grupo, datos]) => {
    const esperado = Object.hasOwn(control.grupos, grupo) ? control.grupos[grupo] : null;
    return {
      grupo, esperado, recibido: datos.cantidad,
      diferencia: completo && esperado !== null ? datos.cantidad - esperado : null,
      paginas: [...datos.paginas].sort((a, b) => a - b),
    };
  });
  const coincideTotal = completo ? total === control.total : null;
  const estado = !completo ? 'incompleto' :
    coincideTotal && grupos.every(g => g.diferencia === 0) ? 'correcto' : 'descuadre';
  return { estado, paginasEsperadas, paginasRecibidas: leidas.size, faltan,
    total: { esperado: control.total, recibido: total, coincide: coincideTotal }, grupos };
}
function texto(r) {
  const lineas = [
    'TOTALES QUE CUADRAN · ' + r.estado.toUpperCase(),
    'Páginas: ' + r.paginasRecibidas + '/' + r.paginasEsperadas +
      (r.faltan.length ? ' · faltan: ' + r.faltan.join(', ') : ''),
    (r.faltan.length ? 'Total parcial: ' : 'Total general: ') + r.total.recibido +
      ' · control ' + r.total.esperado + (r.total.coincide === true ? ' · coincide' : ''),
  ];
  if (r.faltan.length) lineas.push('Comparación aplazada: faltan páginas declaradas.');
  for (const g of r.grupos) {
    const estado = r.faltan.length ? 'parcial' : g.esperado === null ? 'grupo sin control' :
      g.diferencia === 0 ? 'coincide' : (g.diferencia > 0 ? '+' : '') + g.diferencia;
    lineas.push(g.grupo + ': ' + g.recibido + ' / ' + (g.esperado ?? 'sin control') +
      ' · ' + estado + ' · págs. ' + (g.paginas.join(', ') || '—'));
  }
  return lineas.join('\n');
}
function main(args) {
  const json = args[0] === '--json';
  const archivo = args[json ? 1 : 0];
  if (!archivo || args.length !== (json ? 2 : 1)) {
    console.error('Uso: node control.mjs [--json] archivo.json');
    return 2;
  }
  try {
    const resultado = auditar(JSON.parse(readFileSync(archivo, 'utf8')));
    console.log(json ? JSON.stringify(resultado, null, 2) : texto(resultado));
    return resultado.estado === 'correcto' ? 0 : 1;
  } catch (error) {
    console.error('No se pudo auditar: ' + error.message);
    return 2;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}

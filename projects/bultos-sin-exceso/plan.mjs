import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const MAX_UNIDADES = 3000;

function objeto(valor, claves, nombre) {
  if (
    !valor || typeof valor !== 'object' || Array.isArray(valor)
    || Object.keys(valor).length !== claves.length
    || claves.some((clave) => !Object.hasOwn(valor, clave))
  ) {
    throw new Error(nombre + ': se esperaban ' + claves.join(', ') + '.');
  }
}

function entero(valor, min, max, nombre) {
  if (!Number.isSafeInteger(valor) || valor < min || valor > max) {
    throw new Error(nombre + ': debe ser un entero entre ' + min + ' y ' + max + '.');
  }
  return valor;
}

function preparar(origen) {
  objeto(origen, ['limite_g', 'caja_g', 'articulos'], 'Entrada');
  const limite = entero(origen.limite_g, 1, 10000000, 'Límite');
  const caja = entero(origen.caja_g, 0, limite - 1, 'Caja vacía');
  const carga = limite - caja;
  if (!Array.isArray(origen.articulos) || origen.articulos.length === 0) {
    throw new Error('Introduce al menos un artículo.');
  }
  const unidades = [];
  const vistos = new Set();
  for (const [pos, item] of origen.articulos.entries()) {
    const nombre = 'Artículo ' + (pos + 1);
    objeto(item, ['codigo', 'unidades', 'peso_g'], nombre);
    if (typeof item.codigo !== 'string' || !/^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(item.codigo)) {
      throw new Error(nombre + ': código no válido (usa mayúsculas, cifras, guion o guion bajo).');
    }
    if (vistos.has(item.codigo)) throw new Error('Código repetido: ' + item.codigo + '.');
    vistos.add(item.codigo);
    const cantidad = entero(item.unidades, 1, MAX_UNIDADES, nombre + ' / unidades');
    const peso = entero(item.peso_g, 1, limite, nombre + ' / peso');
    if (peso > carga) {
      throw new Error(item.codigo + ': una sola unidad supera la carga útil de ' + carga + ' g.');
    }
    if (unidades.length + cantidad > MAX_UNIDADES) {
      throw new Error('El lote admite hasta ' + MAX_UNIDADES + ' unidades.');
    }
    for (let n = 0; n < cantidad; n++) {
      unidades.push({ codigo: item.codigo, peso_g: peso });
    }
  }
  return { limite, caja, carga, unidades };
}

function primeraCaja(unidades, caja, carga) {
  const bultos = [];
  for (const unidad of unidades) {
    let bulto = bultos.find((b) => b.libres_g >= unidad.peso_g);
    if (!bulto) {
      bulto = { bruto_g: caja, libres_g: carga, contenido: new Map() };
      bultos.push(bulto);
    }
    bulto.bruto_g += unidad.peso_g;
    bulto.libres_g -= unidad.peso_g;
    bulto.contenido.set(unidad.codigo, (bulto.contenido.get(unidad.codigo) ?? 0) + 1);
  }
  return bultos.map(({ contenido, ...resto }, i) => ({
    numero: i + 1, ...resto,
    contenido: Array.from(contenido, ([codigo, unidades]) => ({ codigo, unidades })),
  }));
}

export function comparar(origen) {
  const { limite, caja, carga, unidades } = preparar(origen);
  const recibido = primeraCaja(unidades, caja, carga);
  const porPeso = primeraCaja([...unidades].sort((a, b) => b.peso_g - a.peso_g), caja, carga);
  return {
    unidades: unidades.length,
    limite_g: limite, caja_g: caja, carga_util_g: carga,
    orden_original: recibido,
    peso_descendente: porPeso,
    propuesta: porPeso.length <= recibido.length ? 'peso_descendente' : 'orden_original',
  };
}

function main(args) {
  if (args.length === 1 && args[0] === '--help') {
    console.log('Uso: node plan.mjs <lote.json>\nCompara dos planes de bultos con pesos enteros en gramos.');
    return 0;
  }
  if (args.length !== 1) {
    console.error('Uso: node plan.mjs <lote.json>');
    return 2;
  }
  try {
    let datos;
    try {
      datos = JSON.parse(readFileSync(args[0], 'utf8').replace(/^\uFEFF/, ''));
    } catch (error) {
      if (error instanceof SyntaxError) throw new Error('El archivo no contiene un JSON válido.');
      throw new Error('No se pudo leer el archivo de entrada.');
    }
    console.log(JSON.stringify(comparar(datos), null, 2));
    return 0;
  } catch (error) {
    console.error('Error: ' + error.message);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const objeto = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const tiene = (x, k) => Object.hasOwn(x, k);
const puntero = (r, k) => r + '/' + String(k).replaceAll('~', '~0').replaceAll('/', '~1');
const tipos = {
  object: 'objeto', array: 'lista', string: 'texto', boolean: 'booleano',
  integer: 'entero seguro', number: 'número finito', null: 'null'
};
const coincide = (v, t) => {
  switch (t) {
    case 'object': return objeto(v);
    case 'array': return Array.isArray(v);
    case 'integer': return Number.isSafeInteger(v);
    case 'number': return typeof v === 'number' && Number.isFinite(v);
    case 'null': return v === null;
    default: return typeof v === t;
  }
};

function esquema(s, ruta = '#', profundidad = 0) {
  if (profundidad > 24) throw Error(`Esquema demasiado profundo en ${ruta}`);
  if (!objeto(s) || !['object','array','string','boolean','integer','number','null'].includes(s.type)) {
    throw Error(`Se requiere un tipo único admitido en ${ruta}`);
  }
  const permitidos = ['type', ...(s.type === 'object' ? ['properties','required','additionalProperties'] : s.type === 'array' ? ['items'] : [])];
  for (const k of Object.keys(s)) if (!permitidos.includes(k)) throw Error(`Palabra no admitida en ${puntero(ruta, k)}`);
  if (s.type === 'array') esquema(s.items, puntero(ruta, 'items'), profundidad + 1);
  if (s.type !== 'object') return;
  if (!objeto(s.properties)) throw Error(`Falta objeto properties en ${ruta}`);
  if (tiene(s, 'additionalProperties') && typeof s.additionalProperties !== 'boolean') throw Error(`additionalProperties debe ser booleano en ${ruta}`);
  if (tiene(s, 'required') && (
      !Array.isArray(s.required) || new Set(s.required).size !== s.required.length ||
      s.required.some(k => typeof k !== 'string' || !tiene(s.properties, k))
  )) throw Error(`required debe enumerar propiedades declaradas sin repetir en ${ruta}`);
  for (const [k, regla] of Object.entries(s.properties))
    esquema(regla, puntero(puntero(ruta, 'properties'), k), profundidad + 1);
}

function validar(v, s, ruta, errores) {
  if (!coincide(v, s.type)) {
    errores.push({ ruta, detalle: `se esperaba ${tipos[s.type]}` });
    return;
  }
  if (s.type === 'array') {
    v.forEach((elemento, i) => validar(elemento, s.items, puntero(ruta, i), errores));
  } else if (s.type === 'object') {
    for (const k of s.required ?? []) if (!tiene(v, k)) errores.push({ ruta: puntero(ruta, k), detalle: 'falta un campo obligatorio' });
    for (const [k, valor] of Object.entries(v)) {
      if (tiene(s.properties, k)) validar(valor, s.properties[k], puntero(ruta, k), errores);
      else if (s.additionalProperties === false) errores.push({ ruta: puntero(ruta, k), detalle: 'campo adicional no permitido' });
    }
  }
}

function inline(dato, nombre) {
  if (!objeto(dato) || tiene(dato, '$ref')) throw Error(`${nombre} no existe o no está definido en línea`);
  return dato;
}
function elegir(obj, clave) {
  return objeto(obj) && tiene(obj, clave) ? obj[clave] : undefined;
}

export function revisar(documento, metodo, ruta, estado) {
  if (!objeto(documento) || typeof documento.openapi !== 'string' || !/^3\.1\.\d+$/.test(documento.openapi))
    throw Error('Se requiere un documento JSON OpenAPI 3.1.x');
  if (typeof metodo !== 'string' || !['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS','TRACE'].includes(metodo.toUpperCase()))
    throw Error('Método no admitido');
  if (typeof ruta !== 'string' || !ruta.startsWith('/') || typeof estado !== 'string' || !/^[1-5]\d\d$/.test(estado))
    throw Error('Usa una ruta exacta y un estado HTTP concreto');
  const camino = inline(elegir(documento.paths, ruta), 'Ruta');
  const operacion = inline(elegir(camino, metodo.toLowerCase()), 'Operación');
  const respuesta = inline(elegir(operacion.responses, estado), 'Respuesta');
  const contenido = inline(elegir(respuesta.content, 'application/json'), 'Contenido application/json');
  if (tiene(contenido, 'example')) throw Error('Usa ejemplos con nombre en examples, no el campo example');
  esquema(contenido.schema);
  const ejemplos = contenido.examples;
  if (!objeto(ejemplos) || Object.keys(ejemplos).length === 0)
    throw Error('No hay ejemplos con nombre que revisar');
  const resultados = Object.keys(ejemplos).sort().map(nombre => {
    const ejemplo = inline(ejemplos[nombre], `Ejemplo ${nombre}`);
    if (tiene(ejemplo, 'externalValue') || !tiene(ejemplo, 'value')) throw Error(`El ejemplo ${nombre} requiere value en línea`);
    const errores = [];
    validar(ejemplo.value, contenido.schema, '', errores);
    return { nombre, errores };
  });
  const compatibles = resultados.filter(r => r.errores.length === 0).length;
  return { seleccion: `${metodo.toUpperCase()} ${ruta} · ${estado}`, compatibles, incompatibles: resultados.length - compatibles, resultados };
}

function ejecutar(args) {
  const json = args[0] === '--json';
  if (json) args = args.slice(1);
  if (args.length !== 4)
    throw Error('Uso: node revisar.mjs [--json] <archivo.json> <método> <ruta> <estado>');
  const [archivo, metodo, ruta, estado] = args;
  const r = revisar(JSON.parse(readFileSync(archivo, 'utf8')), metodo, ruta, estado);
  if (json) {
    console.log(JSON.stringify(r, null, 2));
  } else {
    console.log(r.seleccion);
    for (const { nombre, errores } of r.resultados) {
      console.log(`${errores.length ? 'ERROR' : 'OK'}  ${JSON.stringify(nombre)}`);
      for (const { ruta, detalle } of errores) console.log(`  ${JSON.stringify(ruta)}: ${detalle}`);
    }
    console.log(`${r.compatibles} compatibles · ${r.incompatibles} incompatibles`);
  }
  process.exitCode = r.incompatibles ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    ejecutar(process.argv.slice(2));
  } catch (error) {
    console.error(`No revisado: ${error.message}`);
    process.exitCode = 2;
  }
}

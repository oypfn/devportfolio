import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { revisar } from './revisar.mjs';

const demo = (archivo = 'con-error') => JSON.parse(readFileSync(new URL(`./demo/${archivo}.json`, import.meta.url), 'utf8'));
const media = d => d.paths['/lotes'].get.responses[200].content['application/json'];
const comprobar = d => revisar(d, 'get', '/lotes', '200');
const cli = (...args) => spawnSync(process.execPath, [fileURLToPath(new URL('./revisar.mjs', import.meta.url)), ...args], {
  cwd: new URL('.', import.meta.url),
  encoding:'utf8'
});
const seleccion = ['GET','/lotes','200'];
const ejemplo = d => media(d).examples['dos-articulos'].value;

test('el ejemplo incorrecto identifica el segundo elemento de la lista', () => {
  const r = comprobar(demo());
  assert.equal(r.compatibles, 2);
  assert.equal(r.incompatibles, 1);
  assert.deepEqual(r.resultados[0].errores, [{ ruta:'/lineas/1/cantidad', detalle:'se esperaba entero seguro' }]);
});
test('la corrección deja los tres ejemplos compatibles', () => {
  const r = comprobar(demo('corregido'));
  assert.equal(r.compatibles, 3);
  assert.equal(r.incompatibles, 0);
});
test('distingue obligatoriedad y campo adicional en la misma respuesta', () => {
  const d = demo();
  ejemplo(d).lineas[1] = { sku:'B2', sobras:1 };
  assert.deepEqual(comprobar(d).resultados[0].errores.map(e => e.ruta), ['/lineas/1/cantidad','/lineas/1/sobras']);
});
test('codifica claves con barra y tilde como JSON Pointer', () => {
  const d = demo('corregido');
  ejemplo(d).lineas[1]['a/b~c'] = 1;
  assert.equal(comprobar(d).resultados[0].errores[0].ruta, '/lineas/1/a~1b~0c');
});
test('una lista null produce un único error en la propiedad', () => {
  const d = demo(); ejemplo(d).lineas = null;
  assert.deepEqual(comprobar(d).resultados[0].errores,[{ruta:'/lineas',detalle:'se esperaba lista'}]);
});
test('un objeto puede exigir null y distinguirlo de false', () => {
  const d = demo('corregido');
  const regla = media(d).schema.properties.lineas.items;
  regla.properties.cantidad = {type:'null'};
  ejemplo(d).lineas[0].cantidad = null;
  ejemplo(d).lineas[1].cantidad = false;
  assert.deepEqual(comprobar(d).resultados[0].errores,[{ruta:'/lineas/1/cantidad',detalle:'se esperaba null'}]);
});
test('los enteros fuera del rango seguro no se certifican', () => {
  const d = demo('corregido'); ejemplo(d).lineas[0].cantidad = Number.MAX_SAFE_INTEGER + 1;
  assert.equal(comprobar(d).incompatibles,1);
});
test('sin additionalProperties:false se permite un campo no declarado', () => {
  const d = demo('corregido'); ejemplo(d).notas = 'aceptadas';
  assert.equal(comprobar(d).incompatibles,0);
});
test('no confunde propiedad toString heredada con una declaración', () => {
  const d = demo('corregido'); ejemplo(d).lineas[1].toString = 'extra';
  assert.equal(comprobar(d).resultados[0].errores[0].ruta,'/lineas/1/toString');
});
test('no adivina una ruta, método o estado alternativos', () => {
  const d = demo();
  for (const [m,p,e] of [['GET','/otro','200'],['POST','/lotes','200'],['GET','/lotes','201']])
    assert.throws(() => revisar(d,m,p,e), /no existe/);
});
test('rechaza una palabra de esquema no implementada aunque no afecte al dato', () => {
  const d = demo('corregido');
  media(d).schema.properties.lineas.items.properties.cantidad.minimum = 0;
  assert.throws(() => comprobar(d), /minimum/);
});
test('no descarga referencias ni ejemplos externos', () => {
  const d = demo();
  media(d).schema = {$ref:'https://example.invalid/externo.json'};
  assert.throws(() => comprobar(d), /tipo único/);
  const x = demo();
  media(x).examples['dos-articulos'] = {externalValue:'https://example.invalid/dato.json'};
  assert.throws(() => comprobar(x), /value en línea/);
});
test('no da verde si la selección no tiene ejemplos con nombre', () => {
  const d = demo(); media(d).examples = {};
  assert.throws(() => comprobar(d), /No hay ejemplos/);
});
test('el orden de ejemplos no depende del orden de entrada', () => {
  const d = demo();
  const r = comprobar(d);
  media(d).examples = Object.fromEntries(Object.entries(media(d).examples).reverse());
  assert.deepEqual(comprobar(d),r);
});
test('CLI detecta el error con código 1 y devuelve JSON utilizable', () => {
  const r = cli('--json','demo/con-error.json',...seleccion);
  assert.equal(r.status,1);
  assert.equal(r.stderr,'');
  assert.deepEqual(JSON.parse(r.stdout),comprobar(demo()));
});
test('CLI confirma la corrección con código 0 y salida humana', () => {
  const r = cli('demo/corregido.json',...seleccion);
  assert.equal(r.status,0);
  assert.match(r.stdout,/3 compatibles · 0 incompatibles/);
});
test('CLI diferencia un archivo ausente y una invocación incompleta (código 2)', () => {
  for (const args of [['demo/no-existe.json',...seleccion],['demo/corregido.json','GET']]) {
    const r = cli(...args);
    assert.equal(r.status,2);
    assert.equal(r.stdout,'');
    assert.match(r.stderr,/No revisado/);
  }
});

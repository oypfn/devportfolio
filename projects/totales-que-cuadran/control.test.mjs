import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { auditar } from './control.mjs';

const cargar = n => JSON.parse(readFileSync(new URL('./demo/' + n + '.json', import.meta.url)));
const cli = (...args) => spawnSync(process.execPath, ['control.mjs', ...args], {
  cwd: fileURLToPath(new URL('.', import.meta.url)), encoding: 'utf8',
});

test('dos errores de grupo se compensan sin alterar el total general', () => {
  const r = auditar(cargar('descuadre'));
  assert.equal(r.estado, 'descuadre');
  assert.equal(r.total.coincide, true);
  assert.deepEqual(r.grupos.map(g => [g.grupo, g.diferencia]), [['norte', 4], ['oeste', 0], ['sur', -4]]);
  assert.deepEqual(r.grupos[0].paginas, [1, 2]);
});
test('página declarada ausente: total parcial visible sin comparar grupos', () => {
  const r = auditar(cargar('incompleto'));
  assert.deepEqual(r.faltan, [2]);
  assert.equal(r.estado, 'incompleto');
  assert.equal(r.total.recibido, 61);
  assert.equal(r.total.coincide, null);
  assert.ok(r.grupos.every(g => g.diferencia === null));
});
test('entrega completa y reparada: total y grupos cuadran', () => {
  const r = auditar(cargar('correcto'));
  assert.equal(r.estado, 'correcto');
  assert.ok(r.grupos.every(g => g.diferencia === 0));
});
test('orden de las páginas no altera el resultado', () => {
  const j = cargar('correcto');
  const r = auditar(j);
  j.paginas.reverse();
  assert.deepEqual(auditar(j), r);
});
test('una página explícita sin filas no se confunde con una ausente', () => {
  const j = { paginasEsperadas: 1, control: { total: 0, grupos: { norte: 0 } }, paginas: [{ numero: 1, filas: [] }] };
  assert.equal(auditar(j).estado, 'correcto');
  j.paginas = [];
  assert.equal(auditar(j).estado, 'incompleto');
});
test('páginas repetidas o fuera del manifiesto se rechazan', () => {
  const j = cargar('correcto');
  j.paginas[2].numero = 1;
  assert.throws(() => auditar(j), /página repetida/);
  j.paginas[2].numero = 4;
  assert.throws(() => auditar(j), /fuera de rango/);
});
test('control con subtotales contradictorios no es una comparación válida', () => {
  const j = cargar('correcto');
  j.control.total++;
  assert.throws(() => auditar(j), /subtotales de control/);
});
test('grupo no previsto se enumera, incluso si aporta cero', () => {
  const j = cargar('correcto');
  j.paginas[0].filas.push({ grupo: 'este', cantidad: 0 });
  const r = auditar(j);
  assert.equal(r.estado, 'descuadre');
  assert.equal(r.grupos.find(g => g.grupo === 'este').esperado, null);
});
test('cantidad inválida cita la página de origen', () => {
  const j = cargar('correcto');
  j.paginas[2].filas[0].cantidad = -1;
  assert.throws(() => auditar(j), /página 3/);
});
test('la suma no pierde precisión silenciosamente', () => {
  const j = cargar('correcto');
  j.paginas[0].filas[0].cantidad = Number.MAX_SAFE_INTEGER;
  assert.throws(() => auditar(j), /rango entero seguro/);
});
test('CLI conserva mensajes, granularidad y códigos 0 y 1', () => {
  const mal = cli('demo/descuadre.json');
  assert.equal(mal.status, 1);
  assert.match(mal.stdout, /100 · control 100 · coincide/);
  assert.match(mal.stdout, /norte: 40 \/ 36 · \+4/);
  assert.equal(cli('demo/correcto.json').status, 0);
});
test('CLI entrega JSON con parcial explícito y no imprime informe si falta argumento', () => {
  const incompleto = cli('--json', 'demo/incompleto.json');
  assert.equal(incompleto.status, 1);
  assert.deepEqual(JSON.parse(incompleto.stdout).faltan, [2]);
  const sin = cli();
  assert.equal(sin.status, 2);
  assert.equal(sin.stdout, '');
});

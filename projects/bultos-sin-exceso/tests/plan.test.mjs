import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { comparar } from '../plan.mjs';

const script = fileURLToPath(new URL('../plan.mjs', import.meta.url));
const ejemplo = fileURLToPath(new URL('../lote.json', import.meta.url));
const caso = (pesos, limite_g = 10, caja_g = 0) => ({
  limite_g, caja_g, articulos: pesos.map((peso_g, i) => ({ codigo: 'X' + i, unidades: 1, peso_g })),
});

test('la caja vacía resta capacidad al artículo', () => {
  const r = comparar(caso([7, 2], 10, 2));
  assert.equal(r.carga_util_g, 8);
  assert.equal(r.orden_original.length, 2);
  assert.deepEqual(r.orden_original.map((b) => b.bruto_g), [9, 4]);
});

test('una unidad admite el límite exacto', () => {
  const r = comparar(caso([8], 10, 2));
  assert.equal(r.peso_descendente[0].bruto_g, 10);
  assert.equal(r.peso_descendente[0].libres_g, 0);
});

test('una unidad demasiado pesada bloquea el lote entero', () => {
  assert.throws(() => comparar(caso([3, 9], 10, 2)), /X1.*supera.*8 g/);
});

test('rechaza cantidades y pesos decimales', () => {
  const datos = caso([3]);
  datos.articulos[0].unidades = 0.5;
  assert.throws(() => comparar(datos), /unidades.*entero/);
  assert.throws(() => comparar(caso([1.5])), /peso.*entero/);
});

test('rechaza código repetido y campos ajenos', () => {
  const datos = caso([2, 3]);
  datos.articulos[1].codigo = 'X0';
  assert.throws(() => comparar(datos), /Código repetido/);
  assert.throws(() => comparar({ ...caso([2]), otros: [] }), /Entrada/);
});

test('el máximo incluye el conjunto de referencias', () => {
  const datos = caso([1, 1]);
  datos.articulos[0].unidades = 3000;
  assert.throws(() => comparar(datos), /hasta 3000 unidades/);
  assert.equal(comparar({ ...datos, articulos: datos.articulos.slice(0, 1) }).unidades, 3000);
});

test('conserva pesos y unidades por SKU en 120 lotes reproducibles', () => {
  for (let semilla = 1; semilla <= 120; semilla++) {
    const datos = caso(Array.from({ length: 10 }, (_, i) => 1 + ((7 * semilla + 19 * i) % 46)), 50, 4);
    datos.articulos.forEach((art, i) => { art.unidades = 1 + (semilla + i) % 4; });
    const r = comparar(datos);
    const esperado = Object.fromEntries(datos.articulos.map(({ codigo, unidades }) => [codigo, unidades]));
    const pesos = Object.fromEntries(datos.articulos.map(({ codigo, peso_g }) => [codigo, peso_g]));
    for (const plan of [r.orden_original, r.peso_descendente]) {
      const contado = {};
      for (const b of plan) {
        const peso = datos.caja_g + b.contenido.reduce((suma, u) => {
          contado[u.codigo] = (contado[u.codigo] ?? 0) + u.unidades;
          return suma + pesos[u.codigo] * u.unidades;
        }, 0);
        assert.equal(b.bruto_g, peso);
        assert.equal(b.libres_g, datos.limite_g - peso);
        assert.ok(b.libres_g >= 0);
      }
      assert.deepEqual(contado, esperado);
    }
    assert.equal(r[r.propuesta].length, Math.min(r.orden_original.length, r.peso_descendente.length));
  }
});

test('conserva el orden original si usa menos cajas que el descendente', () => {
  const r = comparar(caso([3, 4, 6, 4, 4, 9, 4, 3, 9, 2, 10, 9, 5, 10, 1, 8, 2, 10, 3, 2]));
  assert.equal(r.orden_original.length, 11);
  assert.equal(r.peso_descendente.length, 12);
  assert.equal(r.propuesta, 'orden_original');
});

test('la planificación es determinista y no modifica los datos de entrada', () => {
  const datos = caso([3, 1, 3, 8]);
  const original = JSON.stringify(datos);
  assert.deepEqual(comparar(datos), comparar(datos));
  assert.equal(JSON.stringify(datos), original);
});

test('el comando del README produce 4 frente a 3 con el lote real', () => {
  const r = JSON.parse(execFileSync(process.execPath, [script, ejemplo]));
  assert.equal(r.unidades, 6);
  assert.deepEqual(r.orden_original.map((x) => x.bruto_g), [8000, 10000, 6200, 6200]);
  assert.deepEqual(r.peso_descendente.map((x) => x.bruto_g), [10000, 10000, 10000]);
  assert.equal(r.propuesta, 'peso_descendente');
});

test('CLI inválida: sale con 2 y no emite un plan parcial', () => {
  for (const argumentos of [[], [ejemplo + '.404'], [script]]) {
    const proceso = spawnSync(process.execPath, [script, ...argumentos], { encoding: 'utf8' });
    assert.equal(proceso.status, 2);
    assert.equal(proceso.stdout, '');
    assert.match(proceso.stderr, /Uso|Error/);
  }
});

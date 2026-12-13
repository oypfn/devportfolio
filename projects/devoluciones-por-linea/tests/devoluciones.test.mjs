import test from 'node:test';
import assert from 'node:assert/strict';
import { simularDevolucion as simular } from '../devoluciones.mjs';

const lineas = Object.freeze([
  Object.freeze({ id:'1', sku:'x', compradas:3, devueltas:2 }),
  Object.freeze({ id:'2', sku:'x', compradas:4, devueltas:0 }),
  Object.freeze({ id:'3', sku:'y', compradas:2, devueltas:0 })
]);
const p = (id, unidades) => ({ id, unidades });
const saldos = plan => plan.lineas.map(x => x.restantes);
const asignadas = plan => plan.lineas.map(x => x.asignadas);
test('cantidad exacta disponible, dejando saldo cero en la línea', () => {
  const x = simular(lineas, [p('1', 1), p('2', 2)]);
  assert.equal(x.aceptada, true);
  assert.deepEqual(asignadas(x), [1,2,0]);
  assert.deepEqual(saldos(x), [0,2,2]);
});
test('un mismo SKU no permite prestar unidades de otra línea', () => {
  const x = simular(lineas, [p('1', 2)]);
  assert.deepEqual(x.errores, [{ codigo:'saldo', id:'1', saldo:1, solicitadas:'2' }]);
  assert.equal(x.aceptada,false);
});
test('si una línea falla, no se asigna ninguna ni se cambia el saldo', () => {
  const x = simular(lineas, [p('2', 2), p('1', 2), p('3', 1)]);
  assert.deepEqual(asignadas(x), [0,0,0]);
  assert.deepEqual(saldos(x), [1,4,2]);
});
test('las solicitudes repetidas se suman antes de validar', () => {
  const x = simular(lineas, [p('2', 2), p('2', 3)]);
  assert.equal(x.errores[0].solicitadas,'5');
  assert.equal(x.errores[0].saldo,4);
  assert.equal(x.aceptada,false);
});
test('las solicitudes repetidas válidas se asignan juntas', () => {
  const x = simular(lineas, [p('2', 2), p('2', 2)]);
  assert.equal(x.aceptada,true);
  assert.deepEqual(asignadas(x), [0,4,0]);
});
test('saldo agotado antes de solicitar queda bloqueado', () => {
  const x = simular([{ id:'1', compradas:1, devueltas:1 }], [p('1', 1)]);
  assert.deepEqual(x.errores, [{ codigo:'saldo', id:'1', saldo:0, solicitadas:'1' }]);
});
test('rechaza una línea desconocida aunque exista stock en otra', () => {
  assert.deepEqual(simular(lineas, [p('99', 1)]).errores, [{codigo:'linea', fila:1}]);
});
test('rechaza cero, negativo, fracción, cadena, NaN, infinito y entero no seguro', () => {
  const cantidades = [0,-1,0.5,'1',NaN,Infinity,Number.MAX_SAFE_INTEGER+1];
  const x = simular(lineas, cantidades.map(n=>p('1',n)));
  assert.deepEqual(x.errores.map(e => e.codigo), Array(7).fill('cantidad'));
  assert.equal(x.errores.at(-1).fila,7);
});
test('sin unidades no hay lote', () => {
  assert.deepEqual(simular(lineas, []).errores,[{codigo:'vacia'}]);
});
test('rechaza datos de partida inconsistentes y claves duplicadas', () => {
  assert.throws(() => simular([{ id:'1', compradas:1, devueltas:2 }], []), TypeError);
  assert.throws(() => simular([lineas[1],lineas[1]], []), TypeError);
  assert.throws(() => simular([{ id:' ', compradas:1, devueltas:0 }], []), TypeError);
});
test('la suma repetida en el límite seguro sigue siendo exacta', () => {
  const max = Number.MAX_SAFE_INTEGER;
  const x = simular([{id:'1',compradas:max,devueltas:0}],[p('1',max),p('1',2)]);
  assert.equal(x.errores[0].solicitadas,'9007199254740993');
  assert.equal(x.aceptada,false);
});
test('la simulación no modifica ni acumula el saldo original', () => {
  const primera = simular(lineas,[p('2',4)]);
  const segunda = simular(lineas,[p('2',4)]);
  assert.deepEqual(primera, segunda);
  assert.equal(lineas[1].devueltas,0);
});

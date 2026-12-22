const test = require('node:test');
const assert = require('node:assert/strict');
const { DEMO, estado, libre, cantidad, aplicar } = require('./reparto.js');
const enviar = (web, tienda, actual = DEMO) => aplicar(actual, { web, tienda });

test('saldo inicial: 24 - 4 - 8 - 6 = 6', () => assert.equal(libre(DEMO), 6));
test('14 + 8 rebasa dos unidades; se conserva el objeto confirmado', () => {
  assert.deepEqual(enviar('14', '8'), { valido: false, error: 'exceso', exceso: 2, actual: DEMO });
  assert.equal(libre(DEMO), 6);
});
test('12 + 8 cabe justo y la reserva se conserva', () => {
  const r = enviar('12', '8');
  assert.equal(r.valido, true);
  assert.deepEqual(r.actual, { fisico: 24, reserva: 4, web: 12, tienda: 8 });
  assert.equal(libre(r.actual), 0);
});
test('un canal puede ceder unidades al otro sin quedar bloqueado por el saldo anterior', () => {
  const lleno = enviar('12', '8').actual;
  assert.equal(libre(lleno), 0);
  assert.deepEqual(enviar('0', '20', lleno).actual, estado(24, 4, 0, 20));
});
test('dos cantidades cero liberan todos los cupos sin tocar la reserva', () => {
  assert.equal(libre(enviar('0', '0').actual), 20);
});
test('repetir el envío sustituye en vez de acumular los cupos', () => {
  const primero = enviar('11', '9').actual;
  assert.deepEqual(enviar('11', '9', primero).actual, primero);
});
test('si solo falla un campo no se aplica tampoco el que sí es válido', () => {
  assert.deepEqual(enviar('11', ''), { valido: false, error: 'cantidad', campos: ['tienda'], actual: DEMO });
});
test('el resultado identifica ambos campos inválidos por su orden', () => {
  assert.deepEqual(enviar('11.2', '-1').campos, ['web', 'tienda']);
});
test('se aceptan solo enteros decimales escritos con uno a cinco dígitos', () => {
  for (const n of ['1e1', '3.0', '1\n', ' 4', '100000', '４', '0x3', '-0', 5]) {
    assert.equal(cantidad(n), null, JSON.stringify(n));
  }
  assert.equal(cantidad('99999'), 99999);
  assert.equal(cantidad('00003'), 3);
});
test('se rechaza un estado inicial con reserva o cupos que exceden stock', () => {
  assert.throws(() => estado(24, 25, 0, 0), RangeError);
  assert.throws(() => estado(24, 4, 10, 11), RangeError);
});
test('stock físico cero admite únicamente cupos cero', () => {
  const vacio = estado(0, 0, 0, 0);
  assert.equal(enviar('0', '0', vacio).valido, true);
  assert.equal(enviar('1', '0', vacio).exceso, 1);
});
test('el estado de confirmación no se modifica al proponer otro reparto', () => {
  const r = enviar('9', '7');
  assert.equal(Object.isFrozen(r.actual), true);
  assert.equal(DEMO.web, 8);
  assert.equal(DEMO.tienda, 6);
});

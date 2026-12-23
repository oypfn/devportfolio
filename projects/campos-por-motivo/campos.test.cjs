'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validar } = require('./campos.js');
const pedido = 'P-1042';
test('la copia solo incluye correo entre los datos del motivo', () => {
  assert.deepEqual(validar({ pedido, motivo: 'copia', correo: 'demo@example.com', referencia: 'OBSOLETA' }),
    { payload: { pedido, motivo: 'copia', correo: 'demo@example.com' } });
});
test('la corrección descarta incluso un correo residual válido', () => {
  assert.deepEqual(validar({ pedido, motivo: 'corregir', referencia: 'REF-B17', correo: 'demo@example.com' }),
    { payload: { pedido, motivo: 'corregir', referencia: 'REF-B17' } });
});
test('propiedades adicionales no se copian al JSON', () => {
  const { payload } = validar({ pedido, motivo: 'copia', correo: 'demo@example.com', token: 'ejemplo', rol: 'extra' });
  assert.deepEqual(Object.keys(payload), ['pedido', 'motivo', 'correo']);
});
test('pedido y referencia se normalizan y el correo conserva el caso', () => {
  assert.equal(validar({ pedido: ' p-1042 ', motivo: 'corregir', referencia: ' ref-b17 ' }).payload.referencia, 'REF-B17');
  assert.equal(validar({ pedido, motivo: 'copia', correo: ' Persona@example.com ' }).payload.correo, 'Persona@example.com');
});
test('un pedido numérico, incompleto o demasiado largo se rechaza', () => {
  for (const pedido of [1042, '', 'P-12', 'P-12345']) assert.equal(validar({ pedido, motivo: 'copia' }).campo, 'pedido');
});
test('un motivo inexistente o heredado queda fuera del contrato', () => {
  for (const motivo of ['', '__proto__', 'toString', 'envio']) assert.equal(validar({ pedido, motivo }).campo, 'motivo');
});
test('un correo con huecos, varios @ o dominio sin punto no pasa', () => {
  for (const correo of ['', 'a b@example.com', 'a@@example.com', 'a@local', 'a@.com', 'a@host..com'])
    assert.equal(validar({ pedido, motivo: 'copia', correo }).campo, 'correo');
});
test('la referencia rechaza espacios internos, solo guiones y longitudes fuera de rango', () => {
  for (const referencia of ['', 'AB', '---', 'REF 1', 'A'.repeat(19)])
    assert.equal(validar({ pedido, motivo: 'corregir', referencia }).campo, 'referencia');
});
test('los límites de referencia de 3 y 18 caracteres sí pasan', () => {
  for (const referencia of ['A-9', 'A'.repeat(18)]) assert.equal(validar({ pedido, motivo: 'corregir', referencia }).payload.referencia, referencia);
});
test('un valor del motivo inactivo no sustituye al requerido', () => {
  assert.equal(validar({ pedido, motivo: 'corregir', correo: 'demo@example.com' }).campo, 'referencia');
});

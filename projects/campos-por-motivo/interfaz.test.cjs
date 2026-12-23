'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { runInNewContext } = require('node:vm');

function abrir() {
  const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
  assert.match(html, /id="estado" role="status"/);
  let foco;
  const evento = () => ({ callbacks: {}, addEventListener(tipo, f) { this.callbacks[tipo] = f; } });
  const control = (id, value) => ({ ...evento(), id, value, atributos: {},
    setAttribute(k,v) { this.atributos[k] = v; }, removeAttribute(k) { delete this.atributos[k]; },
    focus() { foco = id; }
  });
  const fields = Object.fromEntries([...html.matchAll(/<(?:input|select)\b[^>]*\sid="([^"]+)"[^>]*>/g)].map(([tag, id]) => [id, control(id, /value="([^"]+)"/.exec(tag)?.[1] ?? '')]));
  fields.motivo.value = /<option value="([^"]+)"/.exec(html)[1];
  const nodos = { 'solicitud-form': { ...evento(), elements: { namedItem: k => fields[k] } },
    'rama-correo': {}, 'rama-referencia': {}, payload: {}, estado: {} };
  const doc = { getElementById: id => nodos[id] };
  const sandbox = { document: doc,
    FormData: function () { return Object.entries(fields).filter(([, c]) => !c.disabled).map(([id, c]) => [id, c.value]); }
  };
  const rutas = [...html.matchAll(/<script defer src="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(rutas, ['campos.js', 'interfaz.js']);
  for (const ruta of rutas) runInNewContext(fs.readFileSync(__dirname + '/' + ruta, 'utf8'), sandbox, { filename: ruta });
  const form = nodos['solicitud-form'];
  return {
    fields, nodos, foco: () => foco,
    cambiar(valor) { fields.motivo.value = valor; fields.motivo.callbacks.change(); },
    entrada(id, valor) { fields[id].value = valor; form.callbacks.input({ target: fields[id] }); },
    previa() {
      let prevenido = false;
      form.callbacks.submit({ preventDefault() { prevenido = true; } });
      assert.equal(prevenido, true);
      return nodos.payload.textContent;
    }
  };
}
test('cambiar de motivo mantiene el pedido y elimina correo y vista previa', () => {
  const ui = abrir();
  assert.equal(ui.nodos['rama-referencia'].hidden, true);
  assert.equal(ui.fields.referencia.disabled, true);
  const copia = JSON.parse(ui.previa());
  ui.cambiar('corregir');
  assert.equal(ui.fields.pedido.value, copia.pedido);
  assert.equal(ui.fields.correo.value, '');
  assert.equal(ui.fields.correo.disabled, true);
  assert.equal(ui.nodos['rama-referencia'].hidden, false);
  assert.equal(ui.fields.referencia.required, true);
  assert.equal(ui.nodos.payload.textContent, 'Sin vista previa.');
  ui.entrada('referencia', 'REF-B17');
  const correccion = JSON.parse(ui.previa());
  assert.deepEqual(correccion, { pedido: copia.pedido, motivo: 'corregir', referencia: 'REF-B17' });
  if (process.env.CAMPOS_DEMO === '1') console.log('DEMO ' + JSON.stringify({ copia, correccion }));
});
test('si falta el campo activo, no hay JSON y el foco señala el error', () => {
  const ui = abrir();
  ui.cambiar('corregir');
  assert.equal(ui.previa(), 'Sin vista previa.');
  assert.equal(ui.foco(), 'referencia');
  assert.equal(ui.fields.referencia.atributos['aria-invalid'], 'true');
  assert.equal(ui.fields.referencia.atributos['aria-describedby'], 'estado');
  ui.entrada('referencia', 'REF-B17');
  assert.equal('aria-invalid' in ui.fields.referencia.atributos, false);
});
test('volver al motivo inicial no recupera lo descartado ni altera el pedido', () => {
  const ui = abrir();
  ui.cambiar('corregir');
  ui.entrada('referencia', 'REF-B17');
  ui.cambiar('copia');
  assert.equal(ui.fields.referencia.value, '');
  assert.equal(ui.fields.correo.value, '');
  assert.equal(ui.fields.pedido.value, 'P-1042');
  assert.equal(ui.previa(), 'Sin vista previa.');
  assert.equal(ui.foco(), 'correo');
});
test('editar un campo visible invalida una vista previa antigua', () => {
  const ui = abrir();
  assert.notEqual(ui.previa(), 'Sin vista previa.');
  ui.entrada('correo', 'new@example.com');
  assert.equal(ui.nodos.payload.textContent, 'Sin vista previa.');
  assert.equal(JSON.parse(ui.previa()).correo, 'new@example.com');
});

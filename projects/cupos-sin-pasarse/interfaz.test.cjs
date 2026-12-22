const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

function cargarPagina() {
  const leer = ruta => readFileSync(join(__dirname, ruta), 'utf8');
  const html = leer('index.html');
  const controles = {};
  const doc = { activeElement: null, getElementById: id => controles[id] };
  for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) {
    assert.equal(controles[id], undefined, 'ID único: ' + id);
    const listeners = {};
    controles[id] = {
      textContent: '', value: '', style: {}, dataset: {}, atributos: {},
      addEventListener(evento, fn) { listeners[evento] = fn; },
      emitir(evento) {
        const e = { prevenido:false, preventDefault() { this.prevenido = true; } };
        listeners[evento](e);
        return e;
      },
      removeAttribute(n) { delete this.atributos[n]; },
      setAttribute(n, v) { this.atributos[n] = v; },
      focus() { doc.activeElement = id; },
    };
  }
  const contexto = vm.createContext({document: doc});
  const scripts = [...html.matchAll(/<script src="([^"]+)" defer>/g)].map(m=>m[1]);
  assert.deepEqual(scripts,['reparto.js','interfaz.js']);
  for (const script of scripts) vm.runInContext(leer(script),contexto,{filename:script});
  return { controles,doc,html };
}

test('la página confirma el ejemplo inicial y carga la propuesta sin aplicarla', () => {
  const { controles:c } = cargarPagina();
  assert.equal(c.fisico.textContent,'24');
  assert.equal(c.libre.textContent,'6');
  c.ejemplo.emitir('click');
  assert.deepEqual([c.web.value,c.tienda.value],['14','8']);
  assert.equal(c.webConfirmado.textContent,'8');
  assert.equal(c.tiendaConfirmada.textContent,'6');
});
test('el rechazo de la propuesta deja los controles y el reparto disponibles', () => {
  const { controles:c,html } = cargarPagina();
  c.ejemplo.emitir('click');
  assert.equal(c.formulario.emitir('submit').prevenido,true);
  assert.match(c.aviso.textContent,/2 unidades/);
  assert.match(html,/<p id="aviso" role="status" aria-atomic="true">/);
  assert.deepEqual([c.web.value,c.tienda.value,c.libre.textContent],['14','8','6']);
  c.web.value='12';
  c.formulario.emitir('submit');
  assert.deepEqual([c.webConfirmado.textContent,c.tiendaConfirmada.textContent,c.libre.textContent,c.reserva.textContent],
                   ['12','8','0','4']);
});
test('campo inválido recibe el foco y el atributo se limpia al corregirlo', () => {
  const { controles:c,doc } = cargarPagina();
  c.web.value='';
  c.formulario.emitir('submit');
  assert.equal(doc.activeElement,'web');
  assert.equal(c.web.atributos['aria-invalid'],'true');
  assert.equal(c.webConfirmado.textContent,'8');
  c.web.value='0';
  c.tienda.value='20';
  c.formulario.emitir('submit');
  assert.equal(c.web.atributos['aria-invalid'],undefined);
  assert.equal(c.tiendaConfirmada.textContent,'20');
  assert.equal(c.libre.textContent,'0');
});

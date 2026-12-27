'use strict';
const app = crearEditor({
  A: {titulo:'Mesa de trabajo', nota:'Revisar medidas'},
  B: {titulo:'Estante', nota:'Confirmar color'}
});
const obtener = id => document.getElementById(id);
const titulo = obtener('titulo'), nota = obtener('nota');
const mostrar = () => {
  const x = app.estado();
  obtener('actual').textContent = 'Registro ' + x.id;
  titulo.value = x.borrador.titulo;
  nota.value = x.borrador.nota;
  obtener('base').textContent = x.guardado.titulo + ' · ' + x.guardado.nota;
  obtener('estado').textContent = x.sucio ? 'Cambios sin guardar' : 'Sin cambios pendientes';
  obtener('estado').dataset.tipo = x.sucio ? 'pendiente' : 'limpio';
  obtener('error').textContent = x.error;
  obtener('guardar').disabled = !!x.pendiente || !x.sucio || !!x.error;
  titulo.disabled = nota.disabled = !!x.pendiente;
  for (const id of x.ids) {
    const b = obtener('registro-' + id);
    b.disabled = !!x.pendiente || x.id === id;
    b.setAttribute('aria-pressed', String(x.id === id));
  }
  obtener('confirmacion').hidden = !x.pendiente;
  obtener('destino').textContent = x.pendiente ? '¿Descartar cambios y abrir el registro ' + x.pendiente + '?' : '';
};
for (const campo of ['titulo','nota']) obtener(campo).addEventListener('input', e => {
  app.editar(campo, e.target.value); mostrar();
});
for (const id of ['A','B']) obtener('registro-' + id).addEventListener('click', () => {app.elegir(id); mostrar();});
obtener('guardar').addEventListener('click', () => {app.guardar(); mostrar();});
obtener('cancelar').addEventListener('click', () => {app.cancelar(); mostrar();});
obtener('descartar').addEventListener('click', () => {app.descartar(); mostrar();});
mostrar();

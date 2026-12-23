'use strict';
const form = document.getElementById('solicitud-form');
const estado = document.getElementById('estado');
const previa = document.getElementById('payload');
const leer = nombre => form.elements.namedItem(nombre);
const motivo = leer('motivo');
const ramas = Object.values(Campos.motivos);

function marcar(nombre) {
  for (const id of ['pedido', 'motivo', ...ramas]) {
    const control = leer(id);
    if (id === nombre) {
      control.setAttribute('aria-invalid', 'true');
      control.setAttribute('aria-describedby', 'estado');
    } else {
      control.removeAttribute('aria-invalid');
      control.removeAttribute('aria-describedby');
    }
  }
}

function cambiar(borrar) {
  for (const id of ramas) {
    const control = leer(id);
    const activo = id === Campos.motivos[motivo.value];
    document.getElementById('rama-' + id).hidden = !activo;
    control.disabled = !activo;
    control.required = activo;
    if (borrar || !activo) control.value = '';
  }
  marcar();
  previa.textContent = 'Sin vista previa.';
  estado.textContent = borrar ? 'Motivo cambiado. El pedido se conserva; el dato anterior se ha borrado.' : '';
}
motivo.addEventListener('change', () => cambiar(true));
form.addEventListener('input', ({ target }) => {
  if (target === motivo) return;
  marcar();
  previa.textContent = 'Sin vista previa.';
  estado.textContent = '';
});
form.addEventListener('submit', ev => {
  ev.preventDefault();
  const r = Campos.validar(Object.fromEntries(new FormData(form)));
  marcar(r.campo);
  if (!r.payload) {
    previa.textContent = 'Sin vista previa.';
    estado.textContent = r.mensaje;
    leer(r.campo).focus();
  } else {
    previa.textContent = JSON.stringify(r.payload, null, 2);
    estado.textContent = 'Vista previa lista. No se ha enviado nada.';
  }
});
cambiar(false);

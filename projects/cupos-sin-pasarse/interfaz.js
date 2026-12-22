'use strict';

const { DEMO, libre, aplicar } = globalThis.Reparto;
const ver = id => document.getElementById(id);
let actual = DEMO;
const campos = ['web', 'tienda'];

function mostrar() {
  const saldo = libre(actual);
  for (const [id, valor] of Object.entries({
    fisico: actual.fisico, reserva: actual.reserva, webConfirmado: actual.web,
    tiendaConfirmada: actual.tienda, libre: saldo,
  })) ver(id).textContent = String(valor);
  for (const [id, valor] of Object.entries({
    bReserva: actual.reserva, bWeb: actual.web, bTienda: actual.tienda, bLibre: saldo,
  })) {
    ver(id).style.width = actual.fisico ? (100 * valor / actual.fisico) + '%' : '0%';
  }
}

function avisar(mensaje, clase) {
  const aviso = ver('aviso');
  aviso.dataset.tipo = clase;
  aviso.textContent = mensaje;
}

function cargar(web, tienda) {
  for (const [id, valor] of Object.entries({ web, tienda })) {
    ver(id).value = String(valor);
    ver(id).removeAttribute('aria-invalid');
  }
}

ver('formulario').addEventListener('submit', evento => {
  evento.preventDefault();
  for (const campo of campos) ver(campo).removeAttribute('aria-invalid');
  const respuesta = aplicar(actual, { web: ver('web').value, tienda: ver('tienda').value });
  if (!respuesta.valido) {
    if (respuesta.error === 'cantidad') {
      for (const campo of respuesta.campos) ver(campo).setAttribute('aria-invalid', 'true');
      avisar('Usa enteros de 0 a 99.999 en los campos indicados. No se aplicó ningún cambio.', 'error');
      ver(respuesta.campos[0]).focus();
    } else {
      const excedentes = respuesta.exceso === 1 ? '1 unidad' : respuesta.exceso + ' unidades';
      avisar('La propuesta supera el stock repartible por ' + excedentes + '. El reparto anterior se mantiene.', 'error');
    }
    return;
  }
  actual = respuesta.actual;
  mostrar();
  const saldo = libre(actual);
  avisar('Reparto aplicado. Quedan ' + saldo + (saldo === 1 ? ' unidad' : ' unidades') + ' sin asignar.', 'bien');
});

ver('ejemplo').addEventListener('click', () => {
  cargar(14, 8);
  avisar('Propuesta de ejemplo cargada; todavía no está aplicada.', 'info');
});
cargar(actual.web, actual.tienda);
mostrar();

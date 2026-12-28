'use strict';
const inicio = [
  { id: 'catalogo', nombre: 'Revisar catálogo', area: 'Inventario' },
  { id: 'pedidos', nombre: 'Preparar pedidos', area: 'Operaciones' },
  { id: 'incidencia', nombre: 'Resolver incidencia', area: 'Soporte' },
];
let tareas = inicio.slice();
const lista = document.getElementById('lista');
const mensaje = document.getElementById('mensaje');

function control(tarea, paso, deshabilitado) {
  const boton = document.createElement('button');
  const verbo = paso === -1 ? 'Subir' : 'Bajar';
  boton.type = 'button';
  boton.textContent = verbo;
  boton.setAttribute('aria-label', verbo + ' ' + tarea.nombre);
  boton.disabled = deshabilitado;
  boton.addEventListener('click', () => desplazar(tarea.id, paso));
  return boton;
}

function pintar(foco) {
  const fragmento = document.createDocumentFragment();
  let objetivo;
  tareas.forEach((tarea, indice) => {
    const fila = document.createElement('li');
    fila.dataset.id = tarea.id;
    const numero = document.createElement('span');
    numero.className = 'numero';
    numero.setAttribute('aria-hidden', 'true');
    numero.textContent = String(indice + 1).padStart(2, '0');
    const detalle = document.createElement('div');
    detalle.className = 'detalle';
    const nombre = document.createElement('strong');
    nombre.textContent = tarea.nombre;
    const area = document.createElement('small');
    area.textContent = tarea.area;
    detalle.append(nombre, area);
    const acciones = document.createElement('div');
    acciones.className = 'acciones';
    const arriba = control(tarea, -1, indice === 0);
    const abajo = control(tarea, 1, indice === tareas.length - 1);
    acciones.append(arriba, abajo);
    fila.append(numero, detalle, acciones);
    fragmento.append(fila);
    if (foco && tarea.id === foco.id) {
      const preferido = foco.paso === -1 ? arriba : abajo;
      const alternativo = foco.paso === -1 ? abajo : arriba;
      objetivo = preferido.disabled ? alternativo : preferido;
    }
  });
  lista.replaceChildren(fragmento);
  if (objetivo && !objetivo.disabled) objetivo.focus({ preventScroll: true });
}

function desplazar(id, paso) {
  const resultado = Orden.mover(tareas, id, paso);
  if (!resultado.cambiado) return;
  tareas = resultado.tareas;
  pintar({ id, paso });
  const tarea = tareas[resultado.posicion - 1];
  mensaje.textContent = tarea.nombre + ': posición ' + resultado.posicion + ' de ' + tareas.length + '.';
}
document.getElementById('restaurar').addEventListener('click', () => {
  tareas = inicio.slice();
  pintar();
  mensaje.textContent = 'Orden inicial restaurado.';
});
pintar();

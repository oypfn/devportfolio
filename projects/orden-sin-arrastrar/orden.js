(function (raiz) {
  'use strict';
  function mover(tareas, id, paso) {
    if (!Array.isArray(tareas) || ![-1, 1].includes(paso)) throw new TypeError('Paso no válido');
    const actual = tareas.findIndex(tarea => tarea.id === id);
    if (actual < 0) return { tareas, cambiado: false, motivo: 'desconocido' };
    const destino = actual + paso;
    if (destino < 0 || destino >= tareas.length) return { tareas, cambiado: false, motivo: 'límite' };
    const siguiente = tareas.slice();
    [siguiente[destino], siguiente[actual]] = [siguiente[actual], siguiente[destino]];
    return { tareas: siguiente, cambiado: true, posicion: destino + 1 };
  }
  if (typeof module !== 'undefined') module.exports = { mover };
  else raiz.Orden = { mover };
})(globalThis);

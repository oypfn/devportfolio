(function (root) {
  'use strict';
  function editor(registros) {
    const ids = Object.keys(registros);
    const guardados = structuredClone(registros);
    let id = ids[0], borrador = {...guardados[id]}, pendiente = null;
    const sucio = () => Object.keys(borrador).some(k => borrador[k] !== guardados[id][k]);
    const error = () => !borrador.titulo.trim() ? 'Escribe un título.' :
      borrador.titulo.length > 40 || borrador.nota.length > 120 ? 'Revisa la longitud.' : '';
    function abrir(destino) {
      id = destino;
      borrador = {...guardados[id]};
      pendiente = null;
    }
    return {
      estado() {
        return {id, borrador: {...borrador}, guardado: {...guardados[id]},
          pendiente, sucio: sucio(), error: error(), ids: [...ids]};
      },
      editar(campo, valor) {
        if (pendiente || !['titulo','nota'].includes(campo) || typeof valor !== 'string') return false;
        borrador[campo] = valor;
        return true;
      },
      elegir(destino) {
        if (pendiente || !ids.includes(destino) || destino === id) return false;
        if (sucio()) pendiente = destino;
        else abrir(destino);
        return true;
      },
      cancelar() {
        if (!pendiente) return false;
        pendiente = null;
        return true;
      },
      descartar() {
        if (!pendiente) return false;
        abrir(pendiente);
        return true;
      },
      guardar() {
        if (pendiente || !sucio() || error()) return false;
        guardados[id] = {...borrador};
        return true;
      }
    };
  }
  root.crearEditor = editor;
  if (typeof module !== 'undefined') module.exports = editor;
})(globalThis);

(function (raiz) {
  'use strict';
  // La reserva física no se reparte. Cada cupo sustituye su valor anterior.
  const DEMO = Object.freeze({ fisico: 24, reserva: 4, web: 8, tienda: 6 });
  const MAX = 99999;
  function cantidad(texto) {
    if (typeof texto !== 'string' || !/^[0-9]{1,5}$/u.test(texto)) return null;
    return Number(texto);
  }
  function estado(fisico, reserva, web, tienda) {
    const valores = [fisico, reserva, web, tienda];
    if (!valores.every(n => Number.isInteger(n) && n >= 0 && n <= MAX)
        || reserva + web + tienda > fisico) {
      throw new RangeError('El reparto inicial no cabe en las existencias.');
    }
    return Object.freeze({ fisico, reserva, web, tienda });
  }
  function libre(actual) {
    return actual.fisico - actual.reserva - actual.web - actual.tienda;
  }
  function aplicar(actual, solicitud) {
    const web = cantidad(solicitud.web);
    const tienda = cantidad(solicitud.tienda);
    const campos = [web === null ? 'web' : null, tienda === null ? 'tienda' : null].filter(Boolean);
    if (campos.length) return { valido: false, error: 'cantidad', campos, actual };
    const exceso = web + tienda - (actual.fisico - actual.reserva);
    if (exceso > 0) return { valido: false, error: 'exceso', exceso, actual };
    return { valido: true, actual: estado(actual.fisico, actual.reserva, web, tienda) };
  }
  const api = { DEMO, cantidad, estado, libre, aplicar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.Reparto = api;
})(globalThis);

(function (g) {
  function crear(valor = "Mesa") {
    return { actual: valor, guardado: valor, pendiente: null, siguiente: 1, mensaje: "Sin cambios." };
  }
  function sucio(s) { return s.actual !== s.guardado; }
  function editar(s, valor) {
    if (typeof valor !== "string") throw new TypeError("Se requiere texto");
    return { ...s, actual: valor, mensaje: s.pendiente ? "Guardado en curso." : sucio({...s, actual:valor}) ? "Cambios sin guardar." : "Sin cambios." };
  }
  function enviar(s) {
    if (s.pendiente || !sucio(s)) return s;
    return { ...s, siguiente: s.siguiente + 1,
      pendiente: { id: s.siguiente, valor: s.actual },
      mensaje: "Guardado en curso." };
  }
  function responder(s, id, exito) {
    if (!s.pendiente || s.pendiente.id !== id || typeof exito !== "boolean") return s;
    const guardado = exito ? s.pendiente.valor : s.guardado;
    return { ...s, guardado, pendiente: null, mensaje: exito ?
      (s.actual === guardado ? "Guardado confirmado." : "Guardado confirmado; quedan cambios.") :
      "No se confirmó el guardado." };
  }
  const api = {crear, sucio, editar, enviar, responder};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else g.Guardado = api;
})(globalThis);

(function (root, build) {
  const api = build();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Campos = api;
})(globalThis, function () {
  'use strict';
  const motivos = Object.freeze({ copia: 'correo', corregir: 'referencia' });
  function validar(datos = {}) {
    const limpiar = valor => typeof valor === 'string' ? valor.trim() : '';
    const pedido = limpiar(datos.pedido).toUpperCase();
    const motivo = limpiar(datos.motivo);
    if (!/^P-\d{4}$/.test(pedido)) return { campo: 'pedido', mensaje: 'Escribe un pedido como P-1042.' };
    if (!Object.hasOwn(motivos, motivo)) return { campo: 'motivo', mensaje: 'Escoge un motivo.' };
    if (motivo === 'copia') {
      const correo = limpiar(datos.correo);
      if (correo.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(correo))
        return { campo: 'correo', mensaje: 'Escribe un correo como demo@example.com.' };
      return { payload: { pedido, motivo, correo } };
    }
    const referencia = limpiar(datos.referencia).toUpperCase();
    if (!/^[A-Z0-9-]{3,18}$/.test(referencia) || !/[A-Z0-9]/.test(referencia))
      return { campo: 'referencia', mensaje: 'Escribe de 3 a 18 letras, números o guiones para la referencia.' };
    return { payload: { pedido, motivo, referencia } };
  }
  return { motivos, validar };
});

const entero = n => Number.isSafeInteger(n) && n >= 0;

export function simularDevolucion(lineas, solicitudes) {
  if (!Array.isArray(lineas) || !Array.isArray(solicitudes)) {
    throw new TypeError('Se esperaban dos listas');
  }
  const registro = new Map();
  for (const linea of lineas) {
    if (!linea || typeof linea.id !== 'string' || !linea.id.trim()
        || registro.has(linea.id) || !entero(linea.compradas) || !entero(linea.devueltas)
        || linea.devueltas > linea.compradas) {
      throw new TypeError('Línea de pedido no válida o duplicada');
    }
    registro.set(linea.id, linea);
  }

  const acumuladas = new Map();
  const errores = [];
  if (solicitudes.length === 0) errores.push({ codigo: 'vacia' });
  for (const [i, peticion] of solicitudes.entries()) {
    const id = peticion?.id;
    const unidades = peticion?.unidades;
    if (!registro.has(id)) {
      errores.push({ codigo: 'linea', fila: i + 1 });
    } else if (!entero(unidades) || unidades === 0) {
      errores.push({ codigo: 'cantidad', fila: i + 1, id });
    } else {
      const previo = acumuladas.get(id);
      // BigInt mantiene exacta la suma de peticiones incluso en los extremos de Number.
      acumuladas.set(id, (previo ?? 0n) + BigInt(unidades));
    }
  }
  for (const [id, unidades] of acumuladas) {
    const { compradas, devueltas } = registro.get(id);
    const saldo = compradas - devueltas;
    if (unidades > BigInt(saldo)) {
      errores.push({ codigo: 'saldo', id, saldo, solicitadas: unidades.toString() });
    }
  }
  const aceptada = errores.length === 0;
  return {
    aceptada,
    errores,
    lineas: lineas.map(linea => {
      const asignadas = aceptada ? Number(acumuladas.get(linea.id) ?? 0n) : 0;
      return {
        ...linea, asignadas,
        restantes: linea.compradas - linea.devueltas - asignadas
      };
    })
  };
}

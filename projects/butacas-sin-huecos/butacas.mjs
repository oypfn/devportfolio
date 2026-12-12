export const ejemplo = [
  { nombre: "A", ocupadas: [false, false, false, true, false, false, true, true, false, false] },
  { nombre: "B", ocupadas: [true, false, false, false, true, false, false, false, true, true] },
  { nombre: "C", ocupadas: [false, false, true, false, false, false, true, false, false, true] },
];

function validar(filas, cantidad) {
  if (!Number.isInteger(cantidad) || cantidad < 2 || cantidad > 6) {
    throw new RangeError("El grupo debe tener entre 2 y 6 personas.");
  }
  if (!Array.isArray(filas) || !filas.length || filas.length > 50) {
    throw new TypeError("El plano debe contener entre 1 y 50 filas.");
  }
  const nombres = new Set();
  for (const fila of filas) {
    if (!fila || typeof fila.nombre !== "string" || !fila.nombre.trim() ||
        nombres.has(fila.nombre) || !Array.isArray(fila.ocupadas) ||
        fila.ocupadas.length < 1 || fila.ocupadas.length > 50 ||
        Array.from(fila.ocupadas).some(v => typeof v !== 'boolean')) {
      throw new TypeError("Cada fila necesita un nombre único y entre 1 y 50 estados booleanos.");
    }
    nombres.add(fila.nombre);
  }
}

function aisladas(ocupadas) {
  return ocupadas.flatMap((ocupada, i) =>
    !ocupada && (i === 0 || ocupadas[i - 1]) &&
    (i + 1 === ocupadas.length || ocupadas[i + 1]) ? [i] : []);
}

export function comparar(filas, cantidad) {
  validar(filas, cantidad);
  const candidatos = [];
  for (const [orden, { nombre, ocupadas }] of filas.entries()) {
    const antes = new Set(aisladas(ocupadas));
    for (let i = 0; i + cantidad <= ocupadas.length; i++) {
      if (ocupadas.slice(i, i + cantidad).some(Boolean)) continue;
      const despues = ocupadas.slice();
      despues.fill(true, i, i + cantidad);
      candidatos.push({
        fila: nombre, desde: i + 1, hasta: i + cantidad,
        huecos: aisladas(despues).filter(j => !antes.has(j)).map(j => j + 1),
        distanciaDoble: Math.abs(2 * i + cantidad - ocupadas.length), orden,
      });
    }
  }
  return {
    primero: candidatos[0] ?? null,
    recomendado: candidatos.slice().sort((a, b) =>
      a.huecos.length - b.huecos.length || a.distanciaDoble - b.distanciaDoble ||
      a.orden - b.orden || a.desde - b.desde)[0] ?? null,
    total: candidatos.length,
  };
}

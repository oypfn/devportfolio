export const inicial = Object.freeze({origen: 12, transito: 0, destino: 3, estado: "Pendiente"});
export function aplicar(s, accion, cantidad) {
  if (!Number.isSafeInteger(cantidad) || cantidad < 1) throw Error("Introduce una cantidad entera positiva.");
  if (accion === "salida") {
    if (s.estado !== "Pendiente") throw Error("La salida ya está registrada.");
    if (cantidad > s.origen) throw Error("No hay suficientes unidades en origen.");
    return {...s, origen: s.origen - cantidad, transito: cantidad, estado: "En tránsito"};
  }
  if (accion !== "recepcion") throw Error("Acción desconocida.");
  if (!s.transito) throw Error("No quedan unidades pendientes de recepción.");
  if (cantidad > s.transito) throw Error("No puedes recibir más unidades de las que quedan en tránsito.");
  const transito = s.transito - cantidad;
  return {...s, transito, destino: s.destino + cantidad, estado: transito ? "Recepción parcial" : "Recibido"};
}

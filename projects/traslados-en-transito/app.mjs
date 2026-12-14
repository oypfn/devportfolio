import {inicial, aplicar} from "./traslado.mjs";
const id = (n) => document.getElementById(n);
let saldo = inicial;
function pintar(mensaje, error = false) {
  for (const n of ["origen","transito","destino"]) id(n).textContent = saldo[n];
  id("estado").textContent = saldo.estado;
  id("resultado").textContent = mensaje;
  id("resultado").classList.toggle("error", error);
}
document.querySelector("form").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const accion = ev.submitter?.name;
  if (!accion) return;
  const cantidad = id("cantidad").valueAsNumber;
  try {
    saldo = aplicar(saldo, accion, cantidad);
    pintar(accion === "salida" ? `Salida: ${cantidad} unidades en camino.` : `Recepción de ${cantidad} unidades · Quedan ${saldo.transito} en tránsito.`);
  } catch (e) {
    pintar(e.message, true);
  }
});
id("reiniciar").addEventListener("click", () => {
  saldo = inicial;
  id("cantidad").value = 8;
  pintar("Prueba una salida de 8 y una recepción parcial de 5.");
});
pintar("Prueba una salida de 8 y una recepción parcial de 5.");

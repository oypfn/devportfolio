import { comparar, ejemplo } from "./butacas.mjs";

const cantidad = document.querySelector("#cantidad");
const filas = document.querySelector("#filas");
let plano = structuredClone(ejemplo);
const botones = [];

for (const [orden, fila] of plano.entries()) {
  const linea = document.createElement("div");
  linea.className = "fila";
  const clave = document.createElement("span");
  clave.textContent = fila.nombre;
  clave.setAttribute("aria-label", `Fila ${fila.nombre}`);
  linea.append(clave);
  botones[orden] = fila.ocupadas.map((_, i) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = i + 1;
    boton.addEventListener("click", () => {
      plano[orden].ocupadas[i] = !plano[orden].ocupadas[i];
      actualizar();
    });
    linea.append(boton);
    return boton;
  });
  filas.append(linea);
}

function mostrar(id, plan) {
  document.getElementById(id).textContent =
    plan ? `${plan.fila}${plan.desde}–${plan.fila}${plan.hasta}` : "Sin bloque";
  document.getElementById(`huecos-${id}`).textContent = !plan
    ? "No hay suficientes butacas libres contiguas."
    : plan.huecos.length
      ? `${plan.huecos.length} ${plan.huecos.length === 1 ? 'hueco nuevo' : 'huecos nuevos'} · ${plan.huecos.map(n => plan.fila + n).join(", ")}`
      : "0 huecos nuevos";
}

function actualizar() {
  const { primero, recomendado, total } = comparar(plano, Number(cantidad.value));
  for (const [orden, fila] of plano.entries()) {
    for (const [i, boton] of botones[orden].entries()) {
      const ocupada = fila.ocupadas[i];
      const sugerida = recomendado?.orden === orden &&
        i + 1 >= recomendado.desde && i + 1 <= recomendado.hasta;
      boton.className = ocupada ? "ocupada" : sugerida ? "sugerida" : "libre";
      boton.setAttribute("aria-label", `Butaca ${fila.nombre}${i + 1}${sugerida ? ", recomendada" : ""}`);
      boton.setAttribute("aria-pressed", String(ocupada));
    }
  }
  mostrar("primero", primero);
  mostrar("recomendado", recomendado);
  document.getElementById("estado").textContent =
    `${total} ${total === 1 ? 'bloque posible' : 'bloques posibles'}. La demo no reserva ni guarda butacas.`;
}
cantidad.addEventListener("change", actualizar);
document.querySelector("#restaurar").addEventListener("click", () => {
  plano = structuredClone(ejemplo);
  cantidad.value = "2";
  actualizar();
});
actualizar();

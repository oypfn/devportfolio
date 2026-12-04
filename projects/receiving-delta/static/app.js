"use strict";

const form = document.querySelector("#compare-form");
const demoButton = document.querySelector("#load-example");
const demoTag = document.querySelector("#demo-tag");
const statusLine = document.querySelector("#status");
const panel = document.querySelector("#results");
const rows = document.querySelector("#rows");
const empty = document.querySelector("#empty");
const wording = { cambio: "Con cambio", falta: "No recibido", nuevo: "Nuevo", igual: "Sin cambio" };
const input = {
  esperado: {
    format: document.querySelector("#expected-format"),
    text: document.querySelector("#expected-text"),
    error: document.querySelector("#expected-error"),
  },
  recibido: {
    format: document.querySelector("#received-format"),
    text: document.querySelector("#received-text"),
    error: document.querySelector("#received-error"),
  },
};
let generation = 0;

function showStatus(message, failed = false) {
  statusLine.textContent = message;
  statusLine.classList.toggle("failure", failed);
}

function showErrors(errors = {}) {
  for (const [side, field] of Object.entries(input)) {
    const message = errors[side] || "";
    field.error.hidden = !message;
    field.error.textContent = message;
    if (message) field.text.setAttribute("aria-invalid", "true");
    else field.text.removeAttribute("aria-invalid");
  }
}

function showResults(result) {
  const size = result.filas.length;
  for (const key of Object.keys(wording)) {
    document.querySelector("#stat-" + key).textContent = result.resumen[key];
  }
  rows.replaceChildren();
  for (const record of result.filas) {
    const tr = document.createElement("tr");
    const sku = document.createElement("th");
    sku.scope = "row";
    sku.textContent = record.sku;
    tr.append(sku);
    const difference = record.delta > 0 ? "+" + record.delta : (record.delta ?? "—");
    for (const value of [record.esperada ?? "—", record.recibida ?? "—", difference]) {
      const td = document.createElement("td");
      td.textContent = value;
      tr.append(td);
    }
    const last = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "badge " + record.estado;
    badge.textContent = wording[record.estado];
    last.append(badge);
    tr.append(last);
    rows.append(tr);
  }
  empty.hidden = size > 0;
  panel.hidden = false;
  showStatus(size === 1 ? "1 referencia comparada." : size + " referencias comparadas.");
}

async function compare() {
  const current = ++generation;
  showErrors();
  showStatus("Comparando…");
  panel.hidden = true;
  const payload = Object.fromEntries(Object.entries(input).map(([side, field]) => [
    side, { format: field.format.value, text: field.text.value },
  ]));
  try {
    const response = await fetch("/api/compare", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (current !== generation) return;
    if (!response.ok) {
      showErrors(data.errores);
      showStatus(data.errores?.solicitud || "Corrige los documentos señalados y vuelve a comparar.", true);
      return;
    }
    showResults(data);
  } catch {
    if (current === generation) showStatus("No se pudo conectar con el servidor local.", true);
  }
}

async function loadDemo() {
  const current = ++generation;
  showErrors();
  showStatus("Cargando ejemplo…");
  demoTag.hidden = true;
  panel.hidden = true;
  try {
    const response = await fetch("/api/demo");
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (current !== generation) return;
    for (const [key, field] of Object.entries(input)) {
      field.format.value = data[key].format;
      field.text.value = data[key].text;
    }
    demoTag.hidden = false;
    await compare();
  } catch {
    if (current === generation) showStatus("No se pudo cargar el ejemplo local.", true);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  void compare();
});
form.addEventListener("input", () => {
  generation += 1;
  demoTag.hidden = true;
  panel.hidden = true;
  showErrors();
  showStatus("Documentos modificados. Compara para actualizar el resultado.");
});
demoButton.addEventListener("click", () => void loadDemo());
void loadDemo();

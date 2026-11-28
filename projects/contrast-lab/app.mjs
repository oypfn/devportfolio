import { bestTextColor, contrastRatio, normalizeHex, textChecks } from "./contrast.mjs";

const get = (id) => document.getElementById(id);
const names = ["foreground", "background"];
const ratioFormat = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function render() {
  const colors = names.map((name) => {
    const input = get(name);
    const value = normalizeHex(input.value);
    input.setAttribute("aria-invalid", String(value === null));
    if (value !== null) get(name + "-picker").value = value.toLowerCase();
    return value;
  });
  const [foreground, background] = colors;
  const valid = foreground !== null && background !== null;
  for (const id of ["swap", "recommend", "copy"]) get(id).disabled = !valid;
  get("status").textContent = valid ? "" : "Corrige el color marcado. Se muestra el último resultado válido.";
  if (!valid) return;
  const ratio = contrastRatio(foreground, background);
  get("ratio").textContent = ratioFormat.format(Math.floor(ratio * 100) / 100) + " : 1";
  get("preview").style.color = foreground;
  get("preview").style.backgroundColor = background;
  get("css").value = "color: " + foreground + ";\nbackground-color: " + background + ";";
  const rows = textChecks(ratio).map(({ level, size, minimum, passes }) => {
    const row = document.createElement("tr");
    const status = passes ? "Cumple" : "No cumple";
    for (const value of [level, size, String(minimum).replace(".", ",") + " : 1", status]) {
      const cell = row.insertCell();
      cell.textContent = value;
    }
    row.lastElementChild.className = passes ? "pass" : "fail";
    return row;
  });
  get("checks").replaceChildren(...rows);
}

for (const name of names) {
  get(name).addEventListener("input", render);
  const picker = get(name + "-picker");
  picker.addEventListener("input", () => {
    get(name).value = picker.value.toUpperCase();
    render();
  });
}

get("swap").addEventListener("click", () => {
  const foreground = get("foreground");
  const background = get("background");
  [foreground.value, background.value] = [background.value, foreground.value];
  render();
});

get("recommend").addEventListener("click", () => {
  get("foreground").value = bestTextColor(get("background").value);
  render();
  get("status").textContent = "Color de texto actualizado.";
});

get("copy").addEventListener("click", async () => {
  const css = get("css");
  try {
    await navigator.clipboard.writeText(css.value);
    get("status").textContent = "CSS copiado.";
  } catch {
    css.focus();
    css.select();
    get("status").textContent = "CSS seleccionado. Cópialo con el teclado o el menú del dispositivo.";
  }
});

render();

import { addDays, dateKey, minutes, monday, overlaps, toCsv } from "./schedule.mjs";

const storageKey = "turno-board-v1";
const select = (selector) => document.querySelector(selector);
const form = select("#shift-form");
const status = select("#status");
const now = new Date();
const formatter = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric" });
const dayFormatter = new Intl.DateTimeFormat("es-ES", { weekday: "short", day: "numeric", month: "short" });
let week = monday(now);
let shifts = [];
try {
  shifts = JSON.parse(localStorage.getItem(storageKey)) ?? [];
  if (!Array.isArray(shifts)) shifts = [];
} catch {
  status.textContent = "No se pudieron cargar los turnos guardados.";
}
form.elements.date.value = dateKey(now);

function save(nextShifts, message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(nextShifts));
  } catch {
    status.textContent = "No se pudieron guardar los cambios en este navegador.";
    return false;
  }
  shifts = nextShifts;
  status.textContent = message;
  render();
  return true;
}

function weekShifts() {
  const first = dateKey(week);
  const last = dateKey(addDays(week, 6));
  return shifts.filter(({ date }) => date >= first && date <= last)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
}

function render() {
  const active = weekShifts();
  select("#week-label").textContent = formatter.formatRange(week, addDays(week, 6));
  select("#shift-count").textContent = active.length;
  select("#people-count").textContent = new Set(active.map(({ person }) => person.toLowerCase())).size;
  const total = active.reduce((sum, { start, end }) => sum + minutes(end) - minutes(start), 0);
  select("#hours-count").textContent = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 }).format(total / 60);
  select("#export").disabled = active.length === 0;
  const calendar = select("#schedule");
  calendar.replaceChildren();
  for (let index = 0; index < 7; index++) {
    const date = addDays(week, index);
    const row = document.createElement("div");
    row.className = "day";
    const label = document.createElement("h3");
    label.textContent = dayFormatter.format(date);
    row.append(label);
    const entries = active.filter((shift) => shift.date === dateKey(date));
    if (entries.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = "Sin turnos";
      row.append(empty);
    } else {
      const list = document.createElement("ul");
      for (const shift of entries) {
        const item = document.createElement("li");
        const details = document.createElement("span");
        details.textContent = shift.person + " · " + shift.start + "–" + shift.end;
        const remove = document.createElement("button");
        remove.textContent = "Eliminar";
        remove.setAttribute("aria-label", "Eliminar turno de " + shift.person + " a las " + shift.start);
        remove.addEventListener("click", () => {
          if (save(shifts.filter(({ id }) => id !== shift.id), "Turno eliminado.")) {
            form.elements.person.focus();
          }
        });
        item.append(details, remove);
        list.append(item);
      }
      row.append(list);
    }
    calendar.append(row);
  }
}

function showWeek(nextWeek, entryDate = nextWeek) {
  week = monday(nextWeek);
  form.elements.date.value = dateKey(entryDate);
  render();
}

select("#previous").addEventListener("click", () => showWeek(addDays(week, -7)));
select("#next").addEventListener("click", () => showWeek(addDays(week, 7)));
select("#today").addEventListener("click", () => showWeek(new Date()));
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const shift = Object.fromEntries(new FormData(form));
  shift.person = shift.person.trim();
  if (!shift.person || shift.start >= shift.end) {
    status.textContent = "Introduce una persona y una hora de fin posterior al inicio.";
    return;
  }
  if (shifts.some((existing) => overlaps(existing, shift))) {
    status.textContent = "Esta persona ya tiene un turno que coincide con ese horario.";
    return;
  }
  const date = new Date(shift.date + "T12:00:00");
  if (save([...shifts, { ...shift, id: crypto.randomUUID() }], "Turno guardado.")) {
    form.elements.person.value = "";
    showWeek(date, date);
    form.elements.person.focus();
  }
});
select("#export").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob(["\uFEFF", toCsv(weekShifts())], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "turnos-" + dateKey(week) + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
render();

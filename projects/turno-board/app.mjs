import { addDays, dateKey, duration, monday, overlaps, personKey, toCsv, validateShift } from "./schedule.mjs";

const storageKey = "turno-board-v1";
const select = (selector) => document.querySelector(selector);
const form = select("#shift-form");
const fields = form.elements;
const status = select("#status");
const formError = select("#form-error");
const filter = select("#person-filter");
const dateRange = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric" });
const dayFormat = new Intl.DateTimeFormat("es-ES", { weekday: "short", day: "numeric", month: "short" });
const numberFormat = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });
const now = new Date();
let week = monday(now);
let shifts = [];
let editing = null;
let storageReadable = true;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey)) ?? [];
  if (!Array.isArray(saved) || saved.some((shift) =>
    !shift || typeof shift.id !== "string" || !shift.id || validateShift(shift))) {
    throw new Error("Invalid stored shifts");
  }
  shifts = saved;
} catch {
  storageReadable = false;
  announce("No se han podido leer los turnos guardados. El calendario se ha abierto en modo de solo lectura.");
}
fields.date.value = dateKey(now);
if (!storageReadable) {
  for (const field of form.elements) field.disabled = true;
}

function announce(message) {
  status.classList.toggle("visually-hidden", !message);
  status.textContent = message;
}

function showError(message = "") {
  formError.hidden = !message;
  formError.textContent = message;
}

function save(next) {
  if (!storageReadable) return false;
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    announce("No se pudieron guardar los cambios en este navegador.");
    return false;
  }
  shifts = next;
  return true;
}

function weekShifts() {
  const first = dateKey(week);
  const last = dateKey(addDays(week, 6));
  return shifts.filter(({ date }) => date >= first && date <= last)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start) || a.person.localeCompare(b.person, "es"));
}

function resetEditor(date = dateKey(week)) {
  editing = null;
  form.reset();
  fields.date.value = date;
  select("#form-title").textContent = "Añadir turno";
  select("#save").textContent = "Guardar turno";
  select("#cancel").hidden = true;
  showError();
}

function editShift(shift) {
  editing = shift.id;
  for (const field of ["person", "date", "start", "end"]) fields[field].value = shift[field];
  select("#form-title").textContent = "Editar turno";
  select("#save").textContent = "Guardar cambios";
  select("#cancel").hidden = false;
  showError();
  fields.person.focus();
}

function removeShift(shift) {
  if (!save(shifts.filter(({ id }) => id !== shift.id))) return;
  if (editing === shift.id) resetEditor(shift.date);
  announce("Turno eliminado.");
  render();
  fields.person.focus();
}

function shiftRow(shift) {
  const item = document.createElement("li");
  const details = document.createElement("div");
  details.className = "shift-details";
  const person = document.createElement("strong");
  person.textContent = shift.person;
  const hours = document.createElement("span");
  const overnight = shift.end < shift.start ? " (+1 día)" : "";
  hours.textContent = shift.start + "–" + shift.end + overnight;
  details.append(person, hours);
  const actions = document.createElement("div");
  actions.className = "actions";
  for (const [label, perform] of [["Editar", editShift], ["Eliminar", removeShift]]) {
    const button = document.createElement("button");
    button.textContent = label;
    button.disabled = !storageReadable;
    button.setAttribute("aria-label", label + " turno de " + shift.person + " a las " + shift.start);
    button.addEventListener("click", () => perform(shift));
    actions.append(button);
  }
  item.append(details, actions);
  return item;
}

function render() {
  const all = weekShifts();
  const query = personKey(filter.value);
  const active = all.filter(({ person }) => personKey(person).includes(query));
  select("#week-label").textContent = dateRange.formatRange(week, addDays(week, 6));
  select("#shift-count").textContent = active.length;
  select("#people-count").textContent = new Set(active.map(({ person }) => personKey(person))).size;
  select("#hours-count").textContent = numberFormat.format(active.reduce((sum, shift) => sum + duration(shift), 0) / 60);
  select("#export").disabled = active.length === 0;
  const calendar = select("#schedule");
  calendar.replaceChildren();
  select("#empty-state").hidden = active.length > 0;
  select("#empty-message").textContent = query ? "No hay turnos para ese nombre." : "Todavía no hay turnos esta semana.";
  select("#load-demo").hidden = Boolean(query) || all.length > 0 || !storageReadable;
  if (active.length === 0) return;

  for (let index = 0; index < 7; index++) {
    const date = addDays(week, index);
    const row = document.createElement("div");
    row.className = "day";
    const label = document.createElement("h3");
    label.textContent = dayFormat.format(date);
    row.append(label);
    const entries = active.filter((shift) => shift.date === dateKey(date));
    if (entries.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = "Sin turnos";
      row.append(empty);
    } else {
      const list = document.createElement("ul");
      list.append(...entries.map(shiftRow));
      row.append(list);
    }
    calendar.append(row);
  }
}

function showWeek(date) {
  week = monday(date);
  resetEditor(dateKey(date));
  if (storageReadable) announce("");
  render();
}

select("#previous").addEventListener("click", () => showWeek(addDays(week, -7)));
select("#next").addEventListener("click", () => showWeek(addDays(week, 7)));
select("#today").addEventListener("click", () => showWeek(new Date()));
select("#cancel").addEventListener("click", () => {
  resetEditor(fields.date.value);
  fields.person.focus();
});
filter.addEventListener("input", render);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const shift = Object.fromEntries(new FormData(form));
  shift.person = shift.person.trim();
  const error = validateShift(shift);
  if (error) return showError(error);
  if (shifts.some((existing) => existing.id !== editing && overlaps(existing, shift))) {
    showError("Esta persona ya tiene un turno que coincide con ese horario.");
    return;
  }
  const id = editing ?? crypto.randomUUID();
  const updated = [...shifts.filter((existing) => existing.id !== id), { ...shift, id }];
  if (!save(updated)) return;
  announce(editing ? "Cambios guardados." : "Turno guardado.");
  week = monday(new Date(shift.date + "T12:00:00"));
  if (!personKey(shift.person).includes(personKey(filter.value))) filter.value = "";
  resetEditor(shift.date);
  render();
  fields.person.focus();
});

select("#load-demo").addEventListener("click", () => {
  const demo = [
    [0, "Ane", "08:00", "14:00"],
    [0, "Hugo", "14:00", "20:00"],
    [1, "Nora", "09:00", "17:00"],
    [2, "Ane", "10:00", "16:30"],
    [3, "Hugo", "22:00", "06:00"],
    [4, "Nora", "12:00", "18:00"],
    [5, "Ane", "09:00", "13:00"],
  ].map(([day, person, start, end]) => ({
    id: crypto.randomUUID(), date: dateKey(addDays(week, day)), person, start, end,
  })).filter((shift) => !shifts.some((existing) => overlaps(existing, shift)));
  if (!save([...shifts, ...demo])) return;
  announce(demo.length ? "Semana de ejemplo cargada." : "Los turnos de ejemplo se solapan con turnos ya guardados.");
  render();
  fields.person.focus();
});

select("#export").addEventListener("click", () => {
  const visible = weekShifts().filter(({ person }) => personKey(person).includes(personKey(filter.value)));
  const url = URL.createObjectURL(new Blob(["\uFEFF", toCsv(visible)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "turnos-" + dateKey(week) + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

render();

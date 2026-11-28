const MINUTES_PER_DAY = 24 * 60;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/u;
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/u;

export function dateKey(date) {
  const parts = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
  return parts.map((part, index) => String(part).padStart(index === 0 ? 4 : 2, "0")).join("-");
}

export function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function monday(date) {
  return addDays(date, -((date.getDay() + 6) % 7));
}

export function minutes(time) {
  const [hours, mins] = time.split(":").map(Number);
  return hours * 60 + mins;
}

export function personKey(person) {
  return person.trim().normalize("NFC").toLocaleLowerCase("es");
}

export function validateShift(values) {
  const person = typeof values.person === "string" ? values.person.trim() : "";
  const { date, start, end } = values;
  if (!person || person.length > 60) return "Introduce un nombre de entre 1 y 60 caracteres.";
  const timestamp = typeof date === "string" && DATE_PATTERN.test(date) && Number(date.slice(0, 4)) > 0
    ? Date.parse(date + "T00:00:00Z")
    : NaN;
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== date) {
    return "Introduce una fecha válida.";
  }
  if (typeof start !== "string" || typeof end !== "string" ||
      !TIME_PATTERN.test(start) || !TIME_PATTERN.test(end) || start === end) {
    return "Introduce horas válidas y distintas.";
  }
  return "";
}

export function duration(shift) {
  return (minutes(shift.end) - minutes(shift.start) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

function startsAt(shift) {
  return Date.parse(shift.date + "T00:00:00Z") / 60_000 + minutes(shift.start);
}

export function overlaps(existing, proposed) {
  if (personKey(existing.person) !== personKey(proposed.person)) return false;
  const first = startsAt(existing);
  const second = startsAt(proposed);
  return first < second + duration(proposed) && second < first + duration(existing);
}

export function toCsv(shifts) {
  const escape = (value) => {
    const text = /^\s*[=+@-]/u.test(value) ? "'" + value : value;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  return ["Persona,Fecha,Inicio,Fin,Termina al d\u00eda siguiente", ...shifts.map((shift) =>
    [shift.person, shift.date, shift.start, shift.end, shift.end < shift.start ? "Sí" : "No"]
      .map(escape).join(",")
  )].join("\r\n");
}

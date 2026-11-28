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

export function overlaps(existing, proposed) {
  return existing.date === proposed.date &&
    existing.person.toLowerCase() === proposed.person.toLowerCase() &&
    existing.start < proposed.end && proposed.start < existing.end;
}

export function toCsv(shifts) {
  const escape = (value) => {
    const text = /^[\s]*[=+@-]/u.test(value) ? "'" + value : value;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  return ["Persona,Fecha,Inicio,Fin", ...shifts.map((shift) =>
    [shift.person, shift.date, shift.start, shift.end].map(escape).join(",")
  )].join("\r\n");
}

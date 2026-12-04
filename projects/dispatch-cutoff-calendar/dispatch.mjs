export const ZONE = 'Europe/Madrid';
export const DEMO = Object.freeze({
  date: '2026-04-10', time: '16:00', cutoff: '16:00',
  closures: '2026-04-13'
});

const DAY = 86_400_000;
const LIMIT = 30;
const fromDay = day => new Date(day).toISOString().slice(0, 10);
const displayDate = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC'
});

export class PolicyError extends Error {
  constructor(field, message) {
    super(message);
    this.field = field;
  }
}

function civilDay(value, field, context = 'La fecha del pedido') {
  if (typeof value !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(value)) {
    throw new PolicyError(field, `${context} debe estar entre 2000 y 2099 (AAAA-MM-DD).`);
  }
  const [year, month, day] = value.split('-').map(Number);
  // UTC is a stable coordinate system for calendar arithmetic only, not a time-zone conversion.
  const at = Date.UTC(year, month - 1, day);
  if (fromDay(at) !== value) {
    throw new PolicyError(field, `${context} no existe en el calendario.`);
  }
  return at;
}

function clock(value, field) {
  if (typeof value !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    throw new PolicyError(field, 'Indica una hora válida entre 00:00 y 23:59 (HH:MM).');
  }
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
}

function hhmm(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function closuresFrom(text) {
  if (typeof text !== 'string' || text.length > 2000) {
    throw new PolicyError('closures', 'La lista de cierres es demasiado larga.');
  }
  const days = new Set();
  for (const [index, raw] of text.split(/\r?\n/).entries()) {
    const value = raw.trim();
    if (!value) continue;
    const day = civilDay(value, 'closures', `La fecha de la línea ${index + 1}`);
    if (days.has(day)) {
      throw new PolicyError('closures', `La línea ${index + 1} repite el cierre ${value}.`);
    }
    days.add(day);
    if (days.size > LIMIT) throw new PolicyError('closures', 'Puedes indicar hasta 30 cierres.');
  }
  return days;
}

function blocked(day, closures) {
  // A closure entered on a weekend is still closed, with weekend as the primary reason.
  const weekday = new Date(day).getUTCDay();
  if (weekday === 0 || weekday === 6) return 'weekend';
  if (closures.has(day)) return 'closure';
  return null;
}

function run(date, order, cutoff, closures) {
  const block = blocked(date, closures);
  const reason = block ?? (order < cutoff ? 'before' : 'cutoff');
  let dispatch = date;
  const path = [];
  if (reason !== 'before') {
    path.push({date: fromDay(date), state: reason});
    do {
      dispatch += DAY;
      const closed = blocked(dispatch, closures);
      if (closed) path.push({date: fromDay(dispatch), state: closed});
      else break;
    } while (true);
  }
  path.push({date: fromDay(dispatch), state: 'dispatch'});
  return {orderTime: hhmm(order), dispatch: fromDay(dispatch),
    elapsed: (dispatch - date) / DAY, reason, path};
}

export function evaluate({date, time, cutoff, closures}) {
  const day = civilDay(date, 'date');
  const order = clock(time, 'time');
  const boundary = clock(cutoff, 'cutoff');
  const closed = closuresFrom(closures);
  return {
    result: run(day, order, boundary, closed),
    before: boundary > 0 ? run(day, boundary - 1, boundary, closed) : null,
    boundary: run(day, boundary, boundary, closed),
    cutoff: hhmm(boundary)
  };
}

export function formatDate(value) {
  // Results may extend into 2100 when a late order rolls over from December 2099.
  return displayDate.format(new Date(`${value}T00:00:00Z`));
}

import { readFile, stat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const LIMIT = 1_000_000;
const MINUTE = 60_000;
const STATES = new Set(['open', 'waiting-customer', 'closed']);

function time(value, label) {
  if (typeof value !== 'string' || !ISO.test(value)) throw new Error(label + ': expected a UTC timestamp (YYYY-MM-DDTHH:mm:ssZ)');
  const ms = Date.parse(value);
  if (!Number.isFinite(ms) || new Date(ms).toISOString() !== value.replace(/Z$/, '.000Z')) {
    throw new Error(label + ': invalid calendar date or time');
  }
  return ms;
}

export function review(tickets, asOf, targetHours) {
  const cutoff = time(asOf, 'as-of');
  if (!Number.isSafeInteger(targetHours) || targetHours < 1 || targetHours > 168) throw new Error('target hours must be 1–168');
  if (!Array.isArray(tickets)) throw new Error('tickets must be an array');
  const seen = new Set();
  const report = { asOf, targetHours, total: tickets.length, waitingCustomer: 0, closed: 0, openWithinTarget: 0, needsReview: [] };
  tickets.forEach((ticket, i) => {
    const tag = 'row ' + (i + 1);
    if (!ticket || typeof ticket !== 'object' || typeof ticket.id !== 'string' || !/^[A-Z0-9-]{1,24}$/.test(ticket.id)) {
      throw new Error(tag + ': invalid ticket ID');
    }
    if (seen.has(ticket.id)) throw new Error(tag + ': duplicate ID ' + ticket.id);
    seen.add(ticket.id);
    if (!STATES.has(ticket.status)) throw new Error(tag + ': unknown status');
    const created = time(ticket.createdAt, tag + ' createdAt');
    if (created > cutoff) throw new Error(tag + ': timestamp is after as-of');
    const elapsed = cutoff - created;
    if (ticket.status === 'waiting-customer') report.waitingCustomer++;
    else if (ticket.status === 'closed') report.closed++;
    else if (elapsed < targetHours * 60 * MINUTE) report.openWithinTarget++;
    else report.needsReview.push({ id: ticket.id, ageMinutes: Math.floor(elapsed / MINUTE), createdAt: ticket.createdAt });
  });
  report.needsReview.sort((a, b) => a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return report;
}

async function main(args) {
  try {
    if (args.length !== 3 || !/^\d{1,3}$/.test(args[2])) throw new Error('usage: node queue.mjs <tickets.json> <as-of UTC> <target hours>');
    if ((await stat(args[0])).size > LIMIT) throw new Error('file exceeds 1 MB');
    const data = JSON.parse(await readFile(args[0], 'utf8'));
    const result = review(data, args[1], Number(args[2]));
    console.log(JSON.stringify(result, null, 2));
    return result.needsReview.length ? 1 : 0;
  } catch (error) {
    console.error('Cannot review queue: ' + error.message);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2));
}

export const zonas = new Map([
 ['America/New_York','Nueva York'],['Europe/Madrid','Madrid'],
 ['Asia/Kolkata','Calcuta'],['Asia/Tokyo','Tokio'],['Pacific/Honolulu','Honolulu'],
 ['UTC','UTC']
]);
const minuto = 60000;
const unDia = 1440 * minuto;
const formateadores = new Map([...zonas.keys()].map(zona => [zona,
 new Intl.DateTimeFormat('es-ES-u-ca-gregory-nu-latn', {
  timeZone:zona, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit',
  minute:'2-digit', hourCycle:'h23'
 })]));
function lectura(t, zona) {
 const p = Object.fromEntries(formateadores.get(zona).formatToParts(t).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
 const minutos = (Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute)-t)/minuto;
 const offset = (minutos < 0 ? '−' : '+') + String(Math.floor(Math.abs(minutos)/60)).padStart(2,'0') +
  ':' + String(Math.abs(minutos)%60).padStart(2,'0');
 return {dia:p.year+'-'+p.month+'-'+p.day, hora:p.hour+':'+p.minute, offset:'UTC'+offset};
}
function selloCivil(dia, hora) {
 if (typeof dia!=='string' || typeof hora!=='string' || !/^20(?:2[0-9]|3[0-5])-\d\d-\d\d$/.test(dia) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora))
  throw new Error('Introduce una fecha entre 2020 y 2035 y una hora en formato HH:MM.');
 const ms = Date.parse(dia+'T'+hora+':00Z');
 if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0,16)!==dia+'T'+hora)
  throw new Error('La fecha indicada no existe en el calendario.');
 return ms;
}
export function comparar({dia,hora,origen,destino}) {
 const base = selloCivil(dia,hora);
 if (!zonas.has(origen) || !zonas.has(destino)) throw new Error('Selecciona dos zonas de la lista.');
 const opciones = [];
 // For these modern zones, all possible offsets are whole minutes inside ±24 h.
 // Search every candidate UTC minute; match wall time exactly instead of assuming one offset.
 for (let t=base-unDia; t<=base+unDia; t+=minuto) {
  const local = lectura(t,origen);
  if (local.dia!==dia || local.hora!==hora) continue;
  const otra = lectura(t,destino);
  const origenMedianoche = Date.parse(dia+'T00:00:00Z');
  const destinoMedianoche = Date.parse(otra.dia+'T00:00:00Z');
  opciones.push({iso:new Date(t).toISOString(),origen:local,destino:otra,salto:(destinoMedianoche-origenMedianoche)/unDia});
 }
 return {dia,hora,origen,destino,opciones};
}
export const ejemplo = Object.freeze({dia:'2026-11-01',hora:'01:30',origen:'America/New_York',destino:'Europe/Madrid'});

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { crearServidor } from './servidor.mjs';
import { comparar, ejemplo } from './zonas.mjs';

let server, base;
before(async()=>{
 server=crearServidor();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 base='http://127.0.0.1:'+server.address().port;
});
after(async()=>{await new Promise(resolve=>server.close(resolve));});
const compararCon=(c)=>comparar({...ejemplo,...c}).opciones;
const json=(c)=>fetch(base+'/comparacion.json?'+new URLSearchParams({...ejemplo,...c}));
test('dos 01:30 distintos: se conserva el desfase y el orden UTC',()=>{
 const r=compararCon({});
 assert.deepEqual(r.map(e=>[e.iso,e.origen.offset,e.destino.hora]),[
  ['2026-11-01T05:30:00.000Z','UTC−04:00','06:30'],
  ['2026-11-01T06:30:00.000Z','UTC−05:00','07:30']
 ]);
});
test('el salto de primavera no crea un instante artificial',()=>assert.deepEqual(compararCon({dia:'2026-03-08',hora:'02:30'}),[]));
test('los minutos contiguos al salto de primavera sí existen',()=>{
 assert.equal(compararCon({dia:'2026-03-08',hora:'01:59'})[0].iso,'2026-03-08T06:59:00.000Z');
 assert.equal(compararCon({dia:'2026-03-08',hora:'03:00'})[0].iso,'2026-03-08T07:00:00.000Z');
});
test('cambio de día y año a Tokio',()=>{
 const [r]=compararCon({dia:'2026-12-31',hora:'23:30',origen:'Europe/Madrid',destino:'Asia/Tokyo'});
 assert.deepEqual([r.destino.dia,r.destino.hora,r.salto],['2027-01-01','07:30',1]);
});
test('el aviso puede indicar el día anterior',()=>{
 const [r]=compararCon({dia:'2026-01-01',hora:'00:30',origen:'Europe/Madrid',destino:'Pacific/Honolulu'});
 assert.deepEqual([r.destino.dia,r.destino.hora,r.salto],['2025-12-31','13:30',-1]);
});
test('un desfase de media hora no se redondea',()=>{
 const [r]=compararCon({dia:'2026-06-14',hora:'00:00',origen:'Asia/Kolkata',destino:'UTC'});
 assert.deepEqual([r.origen.offset,r.destino.dia,r.destino.hora],['UTC+05:30','2026-06-13','18:30']);
});
test('sin cruce europeo y estadounidense en la misma semana',()=>{
 assert.equal(compararCon({dia:'2026-10-25',hora:'01:30'}).length,1);
});
test('día inexistente, hora inválida, fecha fuera del intervalo y zona desconocida',()=>{
 for(const c of [{dia:'2026-02-29'},{hora:'24:00'},{dia:'2019-12-31'},{origen:'zona inventada'}])
  assert.throws(()=>compararCon(c));
 assert.equal(compararCon({dia:'2028-02-29'}).length,1);
});
test('HTML inicial real: formulario nativo etiquetado y ambas opciones',async()=>{
 const res=await fetch(base+'/'); assert.equal(res.status,200);
 const html=await res.text();
 for (const id of ['dia','hora','origen','destino']) assert.match(html,new RegExp('label for="'+id+'"'));
 assert.match(html,/action="\/#resultado" method="get"/);
 assert.match(html,/La misma hora, 2 instantes/);
 assert.match(html,/<strong>06:30<\/strong>/);
 assert.match(html,/<strong>07:30<\/strong>/);
 assert.doesNotMatch(html,/<script/);
});
test('enlazar un caso de ejemplo funciona por HTTP y muestra el estado vacío',async()=>{
 const html=await (await fetch(base+'/')).text();
 const href=html.match(/<a href="([^"]+)">Hora que no existe<\/a>/)[1].replaceAll('&amp;','&');
 const res=await fetch(base+href); assert.equal(res.status,200);
 const body=await res.text(); assert.match(body,/Esta hora local no existe/); assert.doesNotMatch(body,/Opción 1/);
});
test('respuesta JSON real con cruce de fecha y tipo correcto',async()=>{
 const res=await json({dia:'2026-12-21',hora:'23:30',origen:'Europe/Madrid',destino:'Asia/Tokyo'});
 assert.equal(res.status,200);
 assert.match(res.headers.get('content-type'),/^application\/json/);
 const [r]=(await res.json()).opciones;
 assert.deepEqual([r.destino.dia,r.destino.hora,r.salto],['2026-12-22','07:30',1]);
});
test('la hora inválida produce 400 con error visible y sin opciones',async()=>{
 const res=await fetch(base+'/?'+new URLSearchParams({...ejemplo,hora:'24:00'}));
 assert.equal(res.status,400);
 const html=await res.text();assert.match(html,/role="alert"/);assert.doesNotMatch(html,/Opción 1/);
 const api=await json({hora:'24:00'});assert.equal(api.status,400);assert.equal(typeof (await api.json()).error,'string');
});
test('rutas: CSS, 404 y POST no admitido',async()=>{
 const css=await fetch(base+'/estilo.css');assert.equal(css.status,200);
 assert.match(css.headers.get('content-type'),/^text\/css/);
 assert.equal((await fetch(base+'/no-existe')).status,404);
 assert.equal((await fetch(base+'/',{method:'POST'})).status,405);
});

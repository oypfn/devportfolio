import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { crearServidor } from './servidor.mjs';

export async function conServidor(fn) {
  const servidor=crearServidor().listen(0,'127.0.0.1');
  await once(servidor,'listening');
  const base=`http://127.0.0.1:${servidor.address().port}`;
  const get=(ruta,op)=>fetch(base+ruta,op);
  const post=(ruta,campos,op={})=>get(ruta,{method:'POST',redirect:'manual',body:new URLSearchParams(campos),...op});
  try {return await fn({get,post});}
  finally {await new Promise((ok,fail)=>servidor.close(e=>e?fail(e):ok()));}
}
const prueba=(n,fn)=>test(n,()=>conServidor(fn));
const selecciona=async(post,campos)=>assert.equal((await post('/seleccionar',campos)).status,303);
const rev=html=>html.match(/name="rev" value="(\d+)"/)?.[1];
const abrir=async(get)=>await (await get('/revisar?categoria=Etiquetado')).text();

prueba('la portada conserva HTML en español y no selecciona al cargar',async({get})=>{
  const r=await get('/'); const html=await r.text();
  assert.equal(r.status,200); assert.equal(r.headers.get('cache-control'),'no-store');
  assert.match(html,/<html lang="es">/); assert.match(html,/0 en la selección/);
  assert.match(html,/Página 1 de 3/);
});
prueba('marcar la primera página no incluye artículos de la segunda',async({get,post})=>{
  await selecciona(post,{pagina_completa:1});
  assert.match(await (await get('/')).text(),/3 en la selección/);
  assert.match(await (await get('/?pagina=2')).text(),/0 en esta página · 3 fuera/);
  const html=await abrir(get);
  for(const id of ['L-101','L-102','L-103']) assert.match(html,new RegExp(id));
  assert.doesNotMatch(html,/L-104/);
});
prueba('la selección persiste entre páginas y filtros; revisar muestra también las ocultas',async({get,post})=>{
  await selecciona(post,{pagina_completa:1});
  const html=await (await get('/?categoria=Etiquetado')).text();
  assert.match(html,/1 en esta página · 2 fuera/);
  assert.match(html,/aria-label="Marcar Etiquetas térmicas" aria-pressed="true"/);
  const review=await abrir(get);
  assert.equal((review.match(/>Fuera de esta página</g)??[]).length,2);
});
prueba('quitar marcas en la segunda página conserva la selección en la primera',async({get,post})=>{
  await selecciona(post,{alternar:'L-101'});
  await selecciona(post,{pagina:2,pagina_completa:1});
  await selecciona(post,{pagina:2,quitar_pagina:1});
  assert.match(await (await get('/')).text(),/1 en la selección/);
});
prueba('ningún GET archiva y volver de revisión preserva las marcas',async({get,post})=>{
  await selecciona(post,{pagina_completa:1});
  assert.equal((await get('/archivar')).status,404);
  assert.match(await abrir(get),/Volver sin cambios/);
  assert.match(await (await get('/')).text(),/3 en la selección/);
});
prueba('confirmar archiva solo el lote revisado, devuelve 303 y limpia las marcas',async({get,post})=>{
  await selecciona(post,{pagina_completa:1});
  const r=await post('/archivar',{rev:rev(await abrir(get)),categoria:'Etiquetado'});
  assert.equal(r.status,303); assert.match(r.headers.get('location'),/categoria=Etiquetado/);
  const html=await (await get('/')).text();
  assert.match(html,/0 en la selección/); assert.match(html,/Último lote archivado: 3/);
  assert.doesNotMatch(html,/L-101|L-102|L-103/); assert.match(html,/L-104/);
});
prueba('si cambian las marcas, una revisión antigua recibe 409 y no archiva',async({get,post})=>{
  await selecciona(post,{alternar:'L-101'});
  const revision=rev(await abrir(get));
  await selecciona(post,{alternar:'L-102'});
  assert.equal((await post('/archivar',{rev:revision})).status,409);
  const html=await (await get('/')).text();
  assert.match(html,/2 en la selección/); assert.match(html,/L-101/);
  assert.doesNotMatch(html,/Último lote archivado/);
});
prueba('deshacer restaura solo el último lote',async({get,post})=>{
  await selecciona(post,{alternar:'L-101'});
  await post('/archivar',{rev:rev(await abrir(get))});
  await selecciona(post,{alternar:'L-102'});
  await post('/archivar',{rev:rev(await abrir(get))});
  assert.equal((await post('/deshacer',{})).status,303);
  const html=await (await get('/')).text();
  assert.doesNotMatch(html,/L-101/); assert.match(html,/L-102/);
  assert.equal((await post('/deshacer',{})).status,409);
});
prueba('rechaza ID que no estaba visible y mantiene las marcas intactas',async({get,post})=>{
  assert.equal((await post('/seleccionar',{alternar:'L-104',pagina:1})).status,400);
  assert.equal((await post('/seleccionar',[['alternar','L-101'],['alternar','L-101']])).status,400);
  assert.match(await (await get('/')).text(),/0 en la selección/);
});
prueba('sin selección no se puede revisar ni confirmar',async({get,post})=>{
  assert.equal((await get('/revisar',{redirect:'manual'})).status,303);
  assert.equal((await post('/archivar',{rev:0})).status,409);
});
prueba('al vaciar la última página, se vuelve a la última que existe',async({get,post})=>{
  await selecciona(post,{pagina:3,pagina_completa:1});
  const r=await post('/archivar',{rev:rev(await abrir(get)),pagina:3});
  assert.equal(r.headers.get('location'),'/?pagina=2&categoria=Todas');
  assert.match(await (await get(r.headers.get('location'))).text(),/Página 2 de 2/);
});
prueba('rechaza un POST de un origen distinto y un cuerpo que no es formulario',async({post})=>{
  assert.equal((await post('/seleccionar',{alternar:'L-101'},{headers:{origin:'https://example.com'}})).status,403);
  assert.equal((await post('/seleccionar',{},{body:'{}',headers:{'content-type':'application/json'}})).status,400);
});

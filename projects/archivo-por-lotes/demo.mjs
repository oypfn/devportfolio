import { once } from 'node:events';
import assert from 'node:assert/strict';
import { crearServidor } from './servidor.mjs';

const server=crearServidor().listen(0,'127.0.0.1');
await once(server,'listening');
const base=`http://127.0.0.1:${server.address().port}`;
const get=route=>fetch(base+route);
const post=(route,body)=>fetch(base+route,{method:'POST',redirect:'manual',body:new URLSearchParams(body)});
try {
  assert.equal((await post('/seleccionar',{pagina_completa:1})).status,303);
  const lista=await (await get('/?categoria=Etiquetado')).text();
  const match=lista.match(/(\d+) en la selección<\/strong>\s*<p>(\d+) en esta página · (\d+) fuera/);
  assert.ok(match);
  const [,total,enPagina,fuera]=match.map(Number);
  const review=await (await get('/revisar?categoria=Etiquetado')).text();
  const filas=Array.from(review.matchAll(/<span class="code">(L-\d+)<\/span><strong>([^<]+)<\/strong><\/div><span>([^<]+)<\/span>/g), m=>({id:m[1],nombre:m[2],visible:m[3]==='En esta página'}));
  const rev=review.match(/name="rev" value="(\d+)"/)?.[1];
  assert.ok(rev);
  assert.equal(filas.length,total);
  assert.equal(filas.filter(row=>row.visible).length,enPagina);
  assert.equal(filas.filter(row=>!row.visible).length,fuera);
  assert.equal((await post('/seleccionar',{alternar:'L-104',categoria:'Etiquetado'})).status,303);
  const respuesta=await post('/archivar',{rev,categoria:'Etiquetado'});
  assert.equal(respuesta.status,409);
  const paginas = await Promise.all([1,2,3].map(async p => await (await get('/?pagina='+p)).text()));
  const restantes = new Set(paginas.flatMap(html => Array.from(
    html.matchAll(/<span class="code">(L-\d+) · /g), m=>m[1])));
  const archivados=7-restantes.size;
  assert.equal(archivados,0);
  assert.ok(paginas.every(html=>!html.includes('Último lote archivado')));
  process.stdout.write(JSON.stringify({total,enPagina,fuera,filas,revisionAnterior:{estado:respuesta.status,archivados}},null,2)+'\n');
} finally {
  await new Promise((ok,fail)=>server.close(e=>e?fail(e):ok()));
}

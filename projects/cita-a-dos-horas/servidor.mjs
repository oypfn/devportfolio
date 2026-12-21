import http from 'node:http';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { comparar, ejemplo, zonas } from './zonas.mjs';

const css = await fs.readFile(new URL('./estilo.css',import.meta.url));
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const fecha = s => s.split('-').reverse().join('/');
const presets = [
 ['Hora repetida',ejemplo],
 ['Hora que no existe',{...ejemplo,dia:'2026-03-08',hora:'02:30'}],
 ['Cruza de día',{dia:'2026-12-21',hora:'23:30',origen:'Europe/Madrid',destino:'Asia/Tokyo'}]
];
function menu(id, actual) {
 return '<select id="'+id+'" name="'+id+'" required>'+[...zonas].map(([z,n])=>'<option value="'+z+'"'+(z===actual?' selected':'')+'>'+n+' · '+z+'</option>').join('')+'</select>';
}
function contenido(r) {
 const n=r.opciones.length;
 const titulo=n===0?'Esta hora local no existe':n===1?'Un solo instante':'La misma hora, '+n+' instantes';
 const nota=n===0?'El reloj saltó este tramo. Elige otra hora; no se ha aplicado un ajuste automático.':n===1?'Fecha y desfase corresponden al mismo instante.':'El reloj pasó dos veces por esta hora. Confirma cuál de las opciones necesitas.';
 const tarjetas=r.opciones.map((x,i)=>'<li><article><h3>Opción '+(i+1)+'</h3><div class="horas">'+[[x.origen,r.origen,0],[x.destino,r.destino,x.salto]].map(([p,z,s])=>
 '<div><span class="ciudad">'+zonas.get(z)+'</span><strong>'+p.hora+'</strong><span>'+fecha(p.dia)+' · '+p.offset+'</span>'+
 (s?'<span class="badge">'+(s>0?'+':'−')+Math.abs(s)+' día'+(Math.abs(s)===1?'':'s')+'</span>':'')+'</div>').join('')+
 '</div><footer>Instante UTC: <time datetime="'+x.iso+'">'+x.iso.slice(11,16)+' UTC</time></footer></article></li>').join('');
 return '<section class="resultado" aria-labelledby="resultado"><p class="rotulo">RESULTADO · '+n+(n===1?' COINCIDENCIA':' COINCIDENCIAS')+'</p><h2 id="resultado" tabindex="-1">'+titulo+'</h2><p>'+nota+'</p>'+
 (n?'<ol class="tarjetas">'+tarjetas+'</ol>':'')+'</section>';
}
export function pagina(entrada,r,error) {
 return '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Cita a dos horas</title><link rel="stylesheet" href="/estilo.css"><main><header><p class="rotulo">AGENDA / ZONAS HORARIAS</p><h1>Cita a dos horas</h1><p>Comprueba si una hora local existe y qué hora marca en otro lugar.</p></header>'+
 '<form action="/#resultado" method="get" aria-label="Comparar zonas"><div><label for="dia">Fecha de origen</label><input id="dia" name="dia" type="date" min="2020-01-01" max="2035-12-31" required value="'+esc(entrada.dia)+'"></div><div><label for="hora">Hora de origen</label><input id="hora" name="hora" type="time" required value="'+esc(entrada.hora)+'"></div>'+
 '<div><label for="origen">Zona de origen</label>'+menu('origen',entrada.origen)+'</div><div><label for="destino">Zona de destino</label>'+menu('destino',entrada.destino)+'</div><button>Comparar horas</button></form>'+
 '<nav aria-label="Cargar un ejemplo">'+presets.map(([n,p])=>'<a href="/?'+esc(new URLSearchParams(p))+'#resultado">'+n+'</a>').join('')+'</nav>'+
 (error?'<section class="resultado"><h2 id="resultado" tabindex="-1">No se pudo comparar</h2><p role="alert">'+esc(error)+'</p></section>':contenido(r))+
 '<p class="pie">Utilidad local · 6 zonas · sin cuentas, reservas ni calendario compartido</p></main></html>';
}
export function crearServidor() {
 return http.createServer((req,res)=>{
  let u;
  try { u=new URL(req.url,'http://127.0.0.1'); } catch {res.writeHead(400).end();return;}
  if(req.method!=='GET'){res.writeHead(405,{Allow:'GET'}).end();return;}
  if(u.pathname==='/estilo.css'){res.writeHead(200,{'Content-Type':'text/css; charset=utf-8'}).end(css);return;}
  if(u.pathname!=='/' && u.pathname!=='/comparacion.json'){res.writeHead(404).end();return;}
  const entrada = u.search ? Object.fromEntries(Object.keys(ejemplo).map(k=>[k,u.searchParams.get(k)??''])) : ejemplo;
  let r,error;
  try {r=comparar(entrada);} catch(e){error=e.message;}
  const json=u.pathname==='/comparacion.json';
  res.writeHead(error?400:200,{'Content-Type':json?'application/json; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-store'})
   .end(json?JSON.stringify(error?{error}:r):pagina(entrada,r,error));
 });
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 const puerto=Number(process.env.PORT??8080);
 crearServidor().listen(puerto,'127.0.0.1',()=>console.log('Abre http://127.0.0.1:'+puerto));
}

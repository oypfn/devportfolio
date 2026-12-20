import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const inicial = [
  ['L-101', 'Etiquetas térmicas', 'Etiquetado'],
  ['L-102', 'Cajas pequeñas', 'Embalaje'],
  ['L-103', 'Precintos azules', 'Embalaje'],
  ['L-104', 'Etiquetas de lote', 'Etiquetado'],
  ['L-105', 'Sobres acolchados', 'Embalaje'],
  ['L-106', 'Bobinas de control', 'Etiquetado'],
  ['L-107', 'Cajas medianas', 'Embalaje']
];
const categorias = ['Todas','Etiquetado','Embalaje'];
const css = await readFile(new URL('./estilo.css', import.meta.url));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const boton = (name, value, label, extras = '') => `<button name="${name}" value="${esc(value)}" ${extras}>${esc(label)}</button>`;
const hidden = (name,value) => `<input type="hidden" name="${name}" value="${esc(value)}">`;
const enlaceLista = v => '/?' + new URLSearchParams({pagina:v.pagina,categoria:v.categoria});
const activos = (state, categoria) => inicial.filter(([id,,c]) => !state.archivados.has(id) && (categoria === 'Todas' || c === categoria));
function vista(state, search) {
  const categoria = categorias.includes(search.get('categoria')) ? search.get('categoria') : 'Todas';
  const filas = activos(state, categoria);
  const maxPagina = Math.max(1, Math.ceil(filas.length/3));
  const n = Number(search.get('pagina'));
  const pagina = Number.isSafeInteger(n) ? Math.min(maxPagina, Math.max(1,n)) : 1;
  return {categoria, pagina, maxPagina, filas:filas.slice((pagina-1)*3,pagina*3)};
}
function contador(estado,v) {
  const visibles = v.filas.filter(([id]) => estado.seleccion.has(id)).length;
  return {total:estado.seleccion.size, visibles, fuera:estado.seleccion.size-visibles};
}
function portada(title,html) {
  return `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} · Archivo por lotes</title><link rel="stylesheet" href="/estilo.css"><main><header><p class="eyebrow">LABORATORIO · OPERACIONES</p><h1>${title}</h1><p>Inventario de ejemplo, sin datos reales.</p></header>${html}</main></html>`;
}
function seleccionar(state,v) {
  const c = contador(state,v);
  const vuelta = hidden('categoria',v.categoria) + hidden('pagina',v.pagina);
  const fuera = c.fuera === 1 ? '1 fuera de esta página' : `${c.fuera} fuera de esta página`;
  const fila = ([id,nombre,cat]) => `<li><div><span class="code">${id} · ${cat}</span><strong>${nombre}</strong></div>${boton('alternar',id,state.seleccion.has(id)?'Marcada':'Marcar',`type="submit" aria-label="Marcar ${nombre}" aria-pressed="${state.seleccion.has(id)}"`)}</li>`;
  const filas = v.filas.length ? v.filas.map(fila).join('') : '<li>No quedan artículos en esta categoría.</li>';
  const anterior = v.pagina>1 ? `<a href="${esc(enlaceLista({...v,pagina:v.pagina-1}))}">Anterior</a>` : '';
  const siguiente = v.pagina<v.maxPagina ? `<a href="${esc(enlaceLista({...v,pagina:v.pagina+1}))}">Siguiente</a>` : '';
  return portada('Archivo por lotes',`
    <section class="summary" aria-label="Selección"><strong>${c.total} en la selección</strong>
    <p>${c.visibles} en esta página · ${fuera}</p>
    ${c.total ? `<a class="action" href="/revisar?${esc(enlaceLista(v).slice(2))}">Revisar selección</a>` : '<span>Marca una o más filas para revisar.</span>'}
    </section>
    ${state.ultimo.length ? `<form method="post" action="/deshacer" class="notice">${vuelta}<p role="status">Último lote archivado: ${state.ultimo.length}.</p><button>Deshacer último archivo</button></form>`:''}
    <form class="filter" method="get" action="/"><label for="cat">Filtrar por categoría</label><select id="cat" name="categoria">${categorias.map(cat=>`<option${cat===v.categoria?' selected':''}>${cat}</option>`).join('')}</select><button>Aplicar filtro</button></form>
    <form method="post" action="/seleccionar">${vuelta}<ul>${filas}</ul>
    <div class="tools">${boton('pagina_completa','1','Marcar esta página',v.filas.length ? '' : 'disabled')}${boton('quitar_pagina','1','Quitar marcas de esta página',c.visibles ? '' : 'disabled')}</div></form>
    <nav aria-label="Paginación">${anterior}<span>Página ${v.pagina} de ${v.maxPagina}</span>${siguiente}</nav>`);
}
function revisar(state,v) {
  const visibles = new Set(v.filas.map(([id]) => id));
  const filas = inicial.filter(([id])=>state.seleccion.has(id)).map(([id,nombre]) =>
    `<li><div><span class="code">${id}</span><strong>${nombre}</strong></div><span>${visibles.has(id)?'En esta página':'Fuera de esta página'}</span></li>`).join('');
  return portada('Antes de archivar', `<section class="summary"><strong>${state.seleccion.size} artículos en el lote</strong><p>${contador(state,v).fuera} fuera de la página desde la que abriste la revisión.</p></section>
  <ul>${filas}</ul><form class="tools" method="post" action="/archivar">${hidden('rev',state.rev)}${hidden('categoria',v.categoria)}${hidden('pagina',v.pagina)}
  <a href="${esc(enlaceLista(v))}">Volver sin cambios</a><button class="action">Archivar lote</button></form>`);
}
function responde(res, status, body, tipo='text/html; charset=utf-8') {
  res.writeHead(status, {'content-type':tipo,'cache-control':'no-store','x-content-type-options':'nosniff'});
  res.end(body);
}
function redirige(res,ruta) {
  res.writeHead(303, {location:ruta,'cache-control':'no-store'});
  res.end();
}
async function formulario(req) {
  if (!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers['content-type'] ?? '')) return null;
  let cuerpo = '';
  for await (const bloque of req) {
    cuerpo += bloque.toString('utf8');
    if (cuerpo.length > 4096) return null;
  }
  return new URLSearchParams(cuerpo);
}
export function crearServidor() {
  const state={seleccion:new Set(),archivados:new Set(),ultimo:[],rev:0};
  return http.createServer(async (req,res)=>{
    const u = new URL(req.url,'http://127.0.0.1');
    const ruta = u.pathname;
    const error = (n,title)=>responde(res,n,portada(title,'<p>No se han archivado artículos con esta petición.</p><a href="/">Volver al inventario</a>'));
    if (req.method === 'GET') {
      const v = vista(state,u.searchParams);
      if (ruta === '/') return responde(res,200,seleccionar(state,v));
      if (ruta === '/estilo.css') return responde(res,200,css,'text/css; charset=utf-8');
      if (ruta === '/revisar') return state.seleccion.size ? responde(res,200,revisar(state,v)) : redirige(res,enlaceLista(v));
      return error(404,'Página no encontrada');
    }
    if (req.method !== 'POST') return error(405,'Método no admitido');
    if (!['/seleccionar','/archivar','/deshacer'].includes(ruta)) return error(404,'Página no encontrada');
    if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) return error(403,'Origen no admitido');
    let datos;
    try { datos = await formulario(req); } catch { return error(400,'Formulario no válido'); }
    if (!datos) return error(400,'Formulario no válido');
    const v = vista(state,datos);
    if (ruta === '/seleccionar') {
      const acciones = ['alternar','pagina_completa','quitar_pagina'].flatMap(a=>datos.getAll(a).map(val=>[a,val]));
      if (acciones.length !== 1) return error(400,'Selección no válida');
      const [[a,id]] = acciones;
      if (a === 'alternar' && !v.filas.some(([key])=>key===id)) return error(400,'Artículo fuera de esta página');
      if (a === 'alternar') state.seleccion.has(id) ? state.seleccion.delete(id) : state.seleccion.add(id);
      if (a === 'pagina_completa') v.filas.forEach(([key])=>state.seleccion.add(key));
      if (a === 'quitar_pagina') v.filas.forEach(([key])=>state.seleccion.delete(key));
    } else if (ruta === '/archivar') {
      if (!state.seleccion.size || datos.getAll('rev').join(',') !== String(state.rev)) {
        return error(409,'La selección cambió: vuelve a revisarla');
      }
      state.ultimo=[...state.seleccion];
      state.ultimo.forEach(id=>state.archivados.add(id));
      state.seleccion.clear();
    } else {
      if (!state.ultimo.length) return error(409,'No hay un lote para deshacer');
      state.ultimo.forEach(id=>state.archivados.delete(id));
      state.ultimo=[];
    }
    state.rev++;
    return redirige(res,enlaceLista(vista(state,datos)));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const puerto=Number(process.env.PORT ?? 8000);
  crearServidor().listen(puerto,'127.0.0.1',()=>console.log(`Demo local: http://127.0.0.1:${puerto}`));
}

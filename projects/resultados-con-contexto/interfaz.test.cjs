const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {runInNewContext}=require('node:vm');
function abrir(){
  const html=fs.readFileSync(__dirname+'/index.html','utf8');
  assert.match(html,/<p class="sr" id="estado" role="status" aria-atomic="true">/);
  assert.match(html,/<form id="busqueda" role="search">/);
  const nodos={};
  function elemento(tag,id,text='',attrs=''){
    return {tag,id,children:[],textContent:text,dataset:{},hidden:/\bhidden\b/.test(attrs),value:'',handlers:{},
      addEventListener(tipo,fn){this.handlers[tipo]=fn},
      disparar(tipo){assert.ok(this.handlers[tipo]);let prevented=false;this.handlers[tipo]({preventDefault(){prevented=true}});return prevented},
      append(n){this.children.push(n)},replaceChildren(...args){this.children=args}};
  }
  for(const coincidencia of html.matchAll(/<([a-z0-9]+)\b([^>]*?\bid="([^"]+)"[^>]*)>([^<]*)/g)){
    const [_,tag,attrs,id,text]=coincidencia; nodos[id]=elemento(tag,id,text,attrs);
  }
  const opts=[...html.matchAll(/<option value="([^"]+)">/g)].map(x=>x[1]);
  assert.deepEqual(opts,['datos','vacio','fallo']);
  nodos.escenario.value=opts[0];
  const document={getElementById(id){assert.ok(nodos[id],id);return nodos[id]},createElement(tag){return elemento(tag,'')}};
  const scripts=[...html.matchAll(/<script defer src="([^"]+)"/g)].map(x=>x[1]);
  assert.deepEqual(scripts,['estados.js','interfaz.js']);
  const sandbox={document};
  for(const file of scripts)runInNewContext(fs.readFileSync(__dirname+'/'+file,'utf8'),sandbox,{filename:file});
  return {
    nodos,
    carga(t){assert.ok(opts.includes(t));nodos.escenario.value=t;nodos.aplicar.disparar('click')},
    buscar(q){nodos.consulta.value=q;assert.equal(nodos.busqueda.disparar('submit'),true)},
    click(id){nodos[id].disparar('click')},
    salida(){return {tipo:nodos.panel.dataset.tipo,titulo:nodos['titulo-estado'].textContent,resumen:nodos.resumen.textContent,detalle:nodos.detalle.textContent,accion:nodos.accion.textContent,antiguo:!nodos['etiqueta-antiguo'].hidden,oculta:nodos.tabla.hidden,filas:nodos.filas.children.map(tr=>tr.children.map(td=>td.textContent)),estado:nodos.estado.textContent}}
  };
}
test('inicio y carga visible',()=>{const ui=abrir();assert.equal(ui.salida().tipo,'inicial');ui.click('accion');assert.equal(ui.salida().resumen,'3 de 3 productos');assert.equal(ui.salida().oculta,false);assert.equal(ui.salida().filas.length,3)});
test('búsqueda sin coincidencias y recuperación contextual',()=>{const ui=abrir();ui.carga('datos');ui.buscar('bicicleta');const r=ui.salida();assert.equal(r.tipo,'filtro');assert.equal(r.accion,'Borrar búsqueda');assert.equal(r.oculta,true);assert.match(r.estado,/Sin coincidencias\. 0 de 3 productos/);ui.click('accion');assert.equal(ui.nodos.consulta.value,'');assert.equal(ui.salida().filas.length,3)});
test('carga vacía correcta y recuperación',()=>{const ui=abrir();ui.carga('vacio');assert.equal(ui.salida().resumen,'0 de 0 productos');assert.equal(ui.salida().titulo,'Catálogo vacío');assert.equal(ui.salida().accion,'Cargar datos de ejemplo');ui.click('accion');assert.equal(ui.salida().filas.length,3)});
test('error inicial no presenta 0 productos como resultado',()=>{const ui=abrir();ui.carga('fallo');const r=ui.salida();assert.equal(r.resumen,'Sin datos cargados');assert.equal(r.tipo,'error');assert.equal(r.antiguo,false);assert.match(r.estado,/No hay una copia anterior/);ui.click('accion');assert.equal(ui.salida().filas.length,3)});
test('fallo de actualización retiene filas y contexto del filtro',()=>{const ui=abrir();ui.carga('datos');ui.buscar('mesa');const prev=ui.salida().filas;ui.carga('fallo');const r=ui.salida();assert.deepEqual(r.filas,prev);assert.equal(r.antiguo,true);assert.equal(r.resumen,'1 de 3 productos');assert.match(r.estado,/desactualizados/);ui.click('accion');assert.equal(ui.salida().antiguo,false);assert.equal(ui.nodos.consulta.value,'mesa');assert.equal(ui.salida().resumen,'1 de 3 productos')});
test('reinicio elimina la copia anterior, consulta y selección',()=>{const ui=abrir();ui.carga('datos');ui.buscar('mesa');ui.carga('fallo');ui.click('reiniciar');assert.equal(ui.salida().tipo,'inicial');assert.equal(ui.salida().filas.length,0);assert.equal(ui.nodos.consulta.value,'');assert.equal(ui.nodos.escenario.value,'datos');ui.carga('fallo');assert.equal(ui.salida().tipo,'error')});
test('salidas reales para el gráfico',()=>{
  const ui=abrir();
  ui.carga('vacio');const vacio=ui.salida();
  ui.carga('datos');ui.buscar('bicicleta');const filtro=ui.salida();
  ui.click('reiniciar');ui.carga('fallo');const error=ui.salida();
  ui.click('accion');ui.carga('fallo');const antiguo=ui.salida();
  assert.deepEqual([vacio.tipo,filtro.tipo,error.tipo,antiguo.tipo],['vacio','filtro','error','antiguo']);
  assert.deepEqual([vacio.filas.length,filtro.filas.length,error.filas.length,antiguo.filas.length],[0,0,0,3]);
  if(process.env.RESULTADOS_DEMO==='1')console.log('DEMO '+JSON.stringify({vacio,filtro,error,antiguo}));
});

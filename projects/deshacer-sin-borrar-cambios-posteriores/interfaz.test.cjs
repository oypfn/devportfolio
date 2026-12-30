const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function montar(){
  const leer=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),html=leer('index.html');
  const nodes=Object.fromEntries([...html.matchAll(/<([a-z][a-z0-9]*)\b([^>]*\bid="([^"]+)"[^>]*)>([^<]*)/g)].map(([,tag,attributes,id,content])=>[id,{tag,attrs:Object.fromEntries([...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].map(([,k,v])=>[k,v])),disabled:/\sdisabled(?:\s|$)/.test(attributes),dataset:{},textContent:content,events:{},addEventListener(k,f){this.events[k]=f},click(){if(!this.disabled)this.events.click?.()}}]));
  const ctx=vm.createContext({document:{getElementById:id=>nodes[id]}});
  const scripts=[...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(x=>x[1]);
  assert.deepEqual(scripts,['estado.js','interfaz.js']);
  scripts.forEach(s=>vm.runInContext(leer(s),ctx));
  function snap(){return {mensaje:nodes.mensaje.textContent,contador:nodes.contador.textContent,filas:['T-01','T-02','T-03'].map(id=>({id,estado:nodes['estado-'+id].textContent,deshacer:!nodes['deshacer-'+id].disabled,token:nodes['deshacer-'+id].dataset.token}))};}
  return {html,nodes,snap,click:id=>nodes[id].click()};
}
test('inicio: tres activas y ningun deshacer disponible',()=>{const a=montar();assert.equal(a.snap().contador,'3 activas · 0 archivadas');assert.ok(a.snap().filas.every(f=>f.estado==='Activa'&&!f.deshacer));});
test('flujo real del controlador: archivo doble y deshacer selectivo',()=>{const a=montar(),inicio=a.snap();a.click('archivo-T-01');const primera=a.snap();a.click('archivo-T-02');const segunda=a.snap();a.click('deshacer-T-01');const final=a.snap();assert.equal(segunda.contador,'1 activa · 2 archivadas');assert.equal(final.contador,'2 activas · 1 archivada');assert.equal(final.filas[0].estado,'Activa');assert.deepEqual(final.filas[1],segunda.filas[1]);assert.equal(final.mensaje,'Archivo deshecho: T-01.');if(process.env.DEMO)console.log('DEMO '+JSON.stringify({inicio,primera,segunda,final}));});
test('control manual restaura e invalida deshacer',()=>{const a=montar();a.click('archivo-T-01');a.click('archivo-T-01');assert.equal(a.snap().filas[0].token,'');assert.equal(a.snap().filas[0].deshacer,false);assert.equal(a.nodes['archivo-T-01'].textContent,'Archivar T-01');});
test('rearchivar asigna token nuevo y el viejo se rechaza',()=>{const a=montar();a.click('archivo-T-01');const viejo=a.snap().filas[0].token;a.click('archivo-T-01');a.click('archivo-T-01');assert.equal(a.snap().filas[0].token,'3');a.nodes['deshacer-T-01'].dataset.token=viejo;a.click('deshacer-T-01');assert.equal(a.snap().filas[0].estado,'Archivada');assert.match(a.snap().mensaje,/ya no corresponde/);assert.equal(a.snap().filas[0].token,'3');});
test('deshacer deshabilitado no dispara otro cambio',()=>{const a=montar();const s=a.snap();a.click('deshacer-T-01');assert.deepEqual(a.snap(),s);});
test('controles son botones contextualizados y estado identificado',()=>{const a=montar();for(const id of ['T-01','T-02','T-03'])for(const prefijo of ['archivo','deshacer']){const b=a.nodes[prefijo+'-'+id];assert.equal(b.tag,'button');assert.equal(b.attrs.type,'button');assert.match(b.textContent,new RegExp(id));}assert.equal(a.nodes.mensaje.attrs.role,'status');});
test('los nodos de control se conservan entre acciones',()=>{const a=montar(),b=a.nodes['archivo-T-02'];a.click('archivo-T-01');a.click('archivo-T-02');a.click('deshacer-T-01');assert.equal(a.nodes['archivo-T-02'],b);});

const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
function montar() {
  const html=fs.readFileSync('index.html','utf8');
  const nodos=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(([,id])=>[id,{value:'',textContent:'',disabled:false,hidden:false,dataset:{},listeners:{},attributes:{},setAttribute(k,v){this.attributes[k]=v},addEventListener(k,f){this.listeners[k]=f}}]));
  const ctx=vm.createContext({document:{getElementById:id=>nodos[id]},structuredClone});
  for(const [,script] of html.matchAll(/<script src="([^"]+)"><\/script>/g))vm.runInContext(fs.readFileSync(script,'utf8'),ctx);
  const x = id=>nodos[id];
  const click=id=>{if(!x(id).disabled)x(id).listeners.click({target:x(id)});};
  const input=(id,value)=>{if(!x(id).disabled){x(id).value=value;x(id).listeners.input({target:x(id)});}};
  const snap=()=>({registro:x('actual').textContent,titulo:x('titulo').value,nota:x('nota').value,estado:x('estado').textContent,referencia:x('base').textContent,confirmacion:!x('confirmacion').hidden,guardar:!x('guardar').disabled});
  return {x,click,input,snap};
}
test('inicio y reversión del borrador',()=>{let a=montar();assert.equal(a.snap().guardar,false);a.input('titulo','Mesa XL');assert.equal(a.snap().guardar,true);a.input('titulo','Mesa de trabajo');assert.equal(a.snap().guardar,false)});
test('cancelar, guardar y regresar: demo con estado interfaz',()=>{let a=montar();const inicio=a.snap();a.input('titulo','Mesa XL');a.click('registro-B');const aviso=a.snap();assert.equal(aviso.confirmacion,true);assert.equal(aviso.registro,'Registro A');a.click('cancelar');const cancelado=a.snap();assert.equal(cancelado.titulo,'Mesa XL');assert.equal(cancelado.guardar,true);a.click('guardar');const guardado=a.snap();assert.equal(guardado.estado,'Sin cambios pendientes');a.click('registro-B');a.click('registro-A');const vuelve=a.snap();assert.equal(vuelve.titulo,'Mesa XL');assert.equal(vuelve.referencia,'Mesa XL · Revisar medidas');if(process.env.DEMO) console.log('DEMO '+JSON.stringify({inicio,aviso,cancelado,guardado,vuelve}));});
test('descartar no modifica la referencia',()=>{let a=montar();a.input('nota','Temporal');a.click('registro-B');a.click('descartar');assert.equal(a.snap().registro,'Registro B');a.click('registro-A');assert.equal(a.snap().nota,'Revisar medidas')});
test('durante aviso bloquea controles y selección',()=>{let a=montar();a.input('nota','Temporal');a.click('registro-B');assert.equal(a.x('nota').disabled,true);assert.equal(a.x('registro-A').disabled,true);assert.equal(a.snap().guardar,false);a.click('cancelar');assert.equal(a.x('nota').disabled,false)});
test('título inválido muestra error y no guarda',()=>{let a=montar();a.input('titulo','   ');assert.equal(a.snap().guardar,false);assert.equal(a.x('error').textContent,'Escribe un título.');a.input('titulo','Valido');assert.equal(a.snap().guardar,true)});

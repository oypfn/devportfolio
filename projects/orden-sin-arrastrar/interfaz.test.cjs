const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
function montar() {
  const leer = archivo => fs.readFileSync(path.join(__dirname,archivo),'utf8');
  const html = leer('index.html');
  let activo = null;
  function nodo(tag) {
    return {tag, children:[], dataset:{}, attrs:{}, events:{}, textContent:'', disabled:false,
      append(...children){this.children.push(...children)},
      replaceChildren(fragmento){this.children=[...fragmento.children];activo=null},
      setAttribute(k,v){this.attrs[k]=v},
      addEventListener(k,f){this.events[k]=f},
      focus(){if(!this.disabled) activo=this},
      click(){if(!this.disabled) this.events.click?.()}
    };
  }
  const nodos = Object.fromEntries([...html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"/g)].map(([,tag,id]) => [id,nodo(tag)]));
  nodos.mensaje.textContent = 'Orden inicial cargado.';
  const ctx=vm.createContext({document:{getElementById:id=>nodos[id],createElement:nodo,createDocumentFragment:()=>nodo('fragmento')}});
  for(const [,script] of html.matchAll(/<script\s+defer\s+src="([^"]+)"><\/script>/g)) vm.runInContext(leer(script),ctx);
  const fila=id=>nodos.lista.children.find(n=>n.dataset.id===id);
  const boton=(id,paso)=>fila(id).children[2].children[paso===-1?0:1];
  function snap() {
    return {
      orden:nodos.lista.children.map(n=>n.dataset.id),
      nombres:nodos.lista.children.map(n=>n.children[1].children[0].textContent),
      posiciones:nodos.lista.children.map(n=>n.children[0].textContent),
      disabled:nodos.lista.children.map(n=>n.children[2].children.map(b=>b.disabled)),
      foco:activo?.attrs['aria-label']??null,
      mensaje:nodos.mensaje.textContent
    };
  }
  return {html,snap,boton,click:(id,paso)=>boton(id,paso).click(),restaurar:()=>nodos.restaurar.click()};
}
test('inicial y botones de los extremos',()=>{let a=montar();assert.deepEqual(a.snap().orden,['catalogo','pedidos','incidencia']);assert.deepEqual(a.snap().disabled,[[true,false],[false,false],[false,true]]);});
test('la primera subida conserva orden y mensaje',()=>{let a=montar(),before=a.snap();a.click('catalogo',-1);assert.deepEqual(a.snap(),before)});
test('la última bajada no altera el estado',()=>{let a=montar(),before=a.snap();a.click('incidencia',1);assert.deepEqual(a.snap(),before)});
test('demo: dos subidas de la incidencia hasta el primer puesto',()=>{
  let a=montar(),inicio=a.snap();a.click('incidencia',-1);const intermedio=a.snap();
  assert.deepEqual(intermedio.orden,['catalogo','incidencia','pedidos']);
  assert.equal(intermedio.foco,'Subir Resolver incidencia');
  a.click('incidencia',-1);const fin=a.snap();
  assert.deepEqual(fin.orden,['incidencia','catalogo','pedidos']);
  assert.equal(fin.foco,'Bajar Resolver incidencia');
  assert.equal(fin.mensaje,'Resolver incidencia: posición 1 de 3.');
  assert.deepEqual(fin.posiciones,['01','02','03']);
  assert.deepEqual(fin.disabled,[[true,false],[false,false],[false,true]]);
  if(process.env.DEMO) console.log('DEMO '+JSON.stringify({inicio,intermedio,fin}));
});
test('bajar hasta el límite traslada el foco al control disponible',()=>{let a=montar();a.click('catalogo',1);a.click('catalogo',1);assert.equal(a.snap().foco,'Subir Revisar catálogo');assert.equal(a.snap().mensaje,'Revisar catálogo: posición 3 de 3.');});
test('restaurar recupera orden y límites originales',()=>{let a=montar();a.click('incidencia',-1);a.restaurar();assert.deepEqual(a.snap().orden,['catalogo','pedidos','incidencia']);assert.deepEqual(a.snap().disabled,[[true,false],[false,false],[false,true]]);assert.equal(a.snap().mensaje,'Orden inicial restaurado.');});
test('nombres de controles contextualizados y región de estado declarada',()=>{let a=montar();assert.equal(a.boton('pedidos',-1).attrs['aria-label'],'Subir Preparar pedidos');assert.match(a.html,/<p id="mensaje" role="status" aria-atomic="true">/);});

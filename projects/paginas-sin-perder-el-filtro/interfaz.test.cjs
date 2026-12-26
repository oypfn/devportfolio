const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
function montar(enlace) {
  class Elemento {
    constructor(){this.value="";this.children=[];this.handlers={};this.disabled=false;}
    addEventListener(tipo,fn){this.handlers[tipo]=fn;}
    replaceChildren(...children){this.children=children;}
    evento(tipo){if(tipo==="click"&&this.disabled)return;this.handlers[tipo]();}
  }
  const ids=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Elemento()]));
  const location=new URL(enlace), historial=[location.href], eventos={}, llamadas=[];
  let indice=0;
  const history={
    pushState(_,__,url){historial.splice(++indice,Infinity,url);location.href=url;llamadas.push("push");},
    replaceState(_,__,url){historial[indice]=url;location.href=url;llamadas.push("replace");}
  };
  const ctx=vm.createContext({URL,location,history,document:{getElementById:id=>ids[id],createElement:()=>new Elemento()},window:{addEventListener:(tipo,fn)=>eventos[tipo]=fn}});
  for(const [,src] of html.matchAll(/<script\b[^>]*src="([^"]+)"/g))vm.runInContext(fs.readFileSync(path.join(__dirname,src),"utf8"),ctx);
  const cambiar=cat=>{ids.categoria.value=cat;ids.categoria.evento("change");};
  const mover=delta=>{indice+=delta;location.href=historial[indice];eventos.popstate();};
  const captura=()=>({url:ids.enlace.textContent,estado:ids.estado.textContent,categoria:ids.categoria.value,filas:ids.lista.children.map(x=>x.textContent),anterior:ids.anterior.disabled,siguiente:ids.siguiente.disabled});
  return {ids,location,historial,llamadas,cambiar,mover,captura};
}
const base="https://ejemplo.test/catalogo";
test("inicio por enlace con página 2",()=>{const a=montar(base+"?ref=mail&categoria=tecnologia&pagina=2#lista");assert.deepEqual(a.captura().filas,["Monitor","Cable USB"]);assert.equal(a.captura().estado,"Página 2 de 2 · 4 artículos");assert.deepEqual(a.llamadas,[]);});
test("filtro reinicia página, conserva ref y fragmento",()=>{const a=montar(base+"?ref=mail&categoria=tecnologia&pagina=2#lista");a.cambiar("libros");assert.equal(a.captura().url,"/catalogo?ref=mail&categoria=libros#lista");assert.deepEqual(a.captura().filas,["Atlas","Guía de SQL"]);assert.deepEqual(a.llamadas,["push"]);});
test("atrás y adelante restauran controles sin nuevas entradas",()=>{const a=montar(base+"?ref=mail&categoria=tecnologia&pagina=2#lista");a.cambiar("libros");a.mover(-1);assert.equal(a.ids.categoria.value,"tecnologia");assert.deepEqual(a.captura().filas,["Monitor","Cable USB"]);a.mover(1);assert.equal(a.ids.categoria.value,"libros");assert.deepEqual(a.llamadas,["push"]);assert.equal(a.historial.length,2);});
test("seleccionar el mismo filtro no cambia página ni historial",()=>{const a=montar(base+"?categoria=tecnologia&pagina=2");a.cambiar("tecnologia");assert.equal(a.captura().estado,"Página 2 de 2 · 4 artículos");assert.deepEqual(a.llamadas,[]);});
test("botones y límites",()=>{const a=montar(base+"?categoria=libros");a.ids.anterior.evento("click");assert.deepEqual(a.llamadas,[]);a.ids.siguiente.evento("click");assert.equal(a.captura().estado,"Página 2 de 2 · 3 artículos");assert.equal(a.ids.siguiente.disabled,true);a.ids.siguiente.evento("click");assert.deepEqual(a.llamadas,["push"]);});
test("normalización inicial reemplaza, no añade",()=>{const a=montar(base+"?categoria=libros&pagina=99&ref=x");assert.equal(a.captura().estado,"Página 2 de 2 · 3 artículos");assert.deepEqual(a.llamadas,["replace"]);assert.equal(a.historial.length,1);});
test("restaurar un historial no canónico no escribe",()=>{const a=montar(base+"?ref=x");a.cambiar("libros");a.historial[0]=base+"?pagina=999";a.mover(-1);assert.equal(a.captura().estado,"Página 5 de 5 · 9 artículos");assert.deepEqual(a.llamadas,["push"]);});
if(process.env.DEMO_URL==="1"){
  const a=montar(base+"?ref=mail&categoria=tecnologia&pagina=2#lista");
  const inicial=a.captura();a.cambiar("libros");const cambio=a.captura();a.mover(-1);const atras=a.captura();a.mover(1);const adelante=a.captura();
  console.log("DEMO "+JSON.stringify({inicial,cambio,atras,adelante,llamadas:a.llamadas,entradas:a.historial.length}));
}

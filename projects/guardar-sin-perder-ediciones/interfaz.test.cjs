const test=require("node:test"),a=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
function app(){
  const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
  const nodes=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,{textContent:"",value:id==="valor"?"Mesa":"",disabled:false,handlers:{},addEventListener(k,f){this.handlers[k]=f}}]));
  const ctx=vm.createContext({document:{getElementById:id=>nodes[id]}});
  for(const [,src] of html.matchAll(/<script defer src="([^"]+)"/g))vm.runInContext(fs.readFileSync(path.join(__dirname,src),"utf8"),ctx);
  const click=id=>{if(!nodes[id].disabled)nodes[id].handlers.click()};
  const edit=v=>{nodes.valor.value=v;nodes.valor.handlers.input()};
  const state=()=>Object.fromEntries(["guardado","pendiente","actual","sucio","mensaje"].map(id=>[id,nodes[id].textContent]));
  return {nodes,click,edit,state};
}
test("DOM inicial y controles",()=>{const x=app();a.equal(x.nodes.enviar.disabled,true);a.equal(x.nodes.exito.disabled,true);a.equal(x.state().guardado,"Mesa")});
test("DOM confirmación anterior no toca el input actual",()=>{const x=app();x.edit("Mesa XL");x.click("enviar");const envio=x.state();x.edit("Mesa XXL");const espera=x.state();x.click("exito");const confirmacion=x.state();a.equal(x.nodes.valor.value,"Mesa XXL");a.equal(confirmacion.guardado,"Mesa XL");a.equal(confirmacion.sucio,"Cambios sin guardar");a.equal(x.nodes.enviar.disabled,false);x.click("enviar");x.click("exito");const final=x.state();a.equal(final.sucio,"Sin cambios pendientes");a.equal(final.guardado,"Mesa XXL");if(process.env.DEMO)console.log("DEMO "+JSON.stringify({envio,espera,confirmacion,final}))});
test("DOM fallo y reintento",()=>{const x=app();x.edit("XL");x.click("enviar");x.edit("XXL");x.click("fallo");a.equal(x.state().guardado,"Mesa");a.equal(x.state().actual,"XXL");x.click("enviar");a.equal(x.state().pendiente,"#2: XXL")});
test("DOM confirmación limpia",()=>{const x=app();x.edit("XL");x.click("enviar");x.click("exito");a.equal(x.nodes.enviar.disabled,true);a.equal(x.state().mensaje,"Guardado confirmado.")});
test("DOM segunda petición desactivada, input todavía editable",()=>{const x=app();x.edit("XL");x.click("enviar");x.edit("XXL");x.click("enviar");a.equal(x.state().pendiente,"#1: XL");a.equal(x.nodes.valor.disabled,false)});
test("DOM fallo sin cambios actuales respecto a guardado",()=>{const x=app();x.edit("XL");x.click("enviar");x.edit("Mesa");x.click("fallo");a.equal(x.state().sucio,"Sin cambios pendientes");a.equal(x.nodes.enviar.disabled,true)});

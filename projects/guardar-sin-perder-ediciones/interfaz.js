(function () {
  const M=globalThis.Guardado;
  let estado=M.crear();
  const el=id=>document.getElementById(id);
  const input=el("valor");
  function pintar(){
    el("guardado").textContent=estado.guardado;
    el("pendiente").textContent=estado.pendiente ? '#' + estado.pendiente.id + ': ' + estado.pendiente.valor : '—';
    el("actual").textContent=estado.actual;
    el("sucio").textContent=M.sucio(estado)?"Cambios sin guardar":"Sin cambios pendientes";
    el("mensaje").textContent=estado.mensaje;
    el("enviar").disabled=!!estado.pendiente||!M.sucio(estado);
    el("exito").disabled=el("fallo").disabled=!estado.pendiente;
  }
  input.addEventListener("input",()=>{estado=M.editar(estado,input.value);pintar()});
  el("enviar").addEventListener("click",()=>{estado=M.enviar(estado);pintar()});
  function completar(ok){if(estado.pendiente){estado=M.responder(estado,estado.pendiente.id,ok);pintar();}}
  el("exito").addEventListener("click",()=>completar(true));
  el("fallo").addEventListener("click",()=>completar(false));
  pintar();
})();

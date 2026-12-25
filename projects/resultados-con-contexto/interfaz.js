(function(){
  'use strict';
  const {inicial,buscar,cargar,vista,recuperar}=globalThis.Resultados;
  const $=id=>document.getElementById(id);
  const escenario=$('escenario');
  const consulta=$('consulta');
  const panel=$('panel');
  let estado=inicial();
  function renderizar() {
    const v=vista(estado);
    panel.dataset.tipo=v.tipo;
    $('titulo-estado').textContent=v.titulo;
    $('detalle').textContent=v.detalle;
    $('resumen').textContent=v.resumen;
    $('etiqueta-antiguo').hidden=!v.antiguo;
    $('estado').textContent=`${v.titulo}. ${v.resumen}. ${v.detalle}`;
    $('accion').textContent=v.accion;
    $('tabla').hidden=!v.filas.length;
    const filas=v.filas.map(item=>{
      const fila=document.createElement('tr');
      for(const valor of [item.codigo,item.nombre,item.zona]){
        const celda=document.createElement('td');
        celda.textContent=valor;
        fila.append(celda);
      }
      return fila;
    });
    $('filas').replaceChildren(...filas);
  }
  $('busqueda').addEventListener('submit',e=>{
    e.preventDefault();
    estado=buscar(estado,consulta.value);
    renderizar();
  });
  $('aplicar').addEventListener('click',()=>{
    estado=cargar(estado,escenario.value);
    renderizar();
  });
  $('reiniciar').addEventListener('click',()=>{
    estado=inicial(); consulta.value=''; escenario.value='datos'; renderizar();
  });
  $('accion').addEventListener('click',()=>{
    estado=recuperar(estado); consulta.value=estado.consulta; renderizar();
  });
  renderizar();
})();

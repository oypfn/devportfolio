'use strict';
(function(){
  let estado=Pedidos.inicial();
  const filtro=document.getElementById('filtro');
  const mensaje=document.getElementById('mensaje');
  function pintar(){
    const filas=Pedidos.proyectar(estado);
    for(const f of filas){
      document.getElementById('fila-'+f.id).hidden=!f.filaVisible;
      const boton=document.getElementById('boton-'+f.id);
      boton.setAttribute('aria-expanded',String(f.expandido));
      document.getElementById('detalle-'+f.id).hidden=!f.detalleVisible;
    }
    const visibles=filas.filter(f=>f.filaVisible).length;
    const abiertos=filas.filter(f=>f.detalleVisible).length;
    mensaje.textContent=visibles+' de '+filas.length+' pedidos visibles · '+'detalles abiertos: '+abiertos;
  }
  filtro.addEventListener('change',()=>{estado=Pedidos.filtrar(estado,filtro.value);filtro.value=estado.filtro;pintar();});
  for(const p of Pedidos.pedidos)
    document.getElementById('boton-'+p.id).addEventListener('click',()=>{estado=Pedidos.alternar(estado,p.id);pintar();});
  pintar();
})();

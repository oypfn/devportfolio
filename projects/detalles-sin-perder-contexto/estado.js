(function(root){
  'use strict';
  const pedidos=Object.freeze([
    Object.freeze({id:'p101',estado:'pendiente'}),
    Object.freeze({id:'p102',estado:'enviado'}),
    Object.freeze({id:'p103',estado:'pendiente'})
  ]);
  const filtros=['todos','pendiente','enviado'];
  function inicial(){return {filtro:'todos',abiertos:[]};}
  function visible(pedido,estado){return estado.filtro==='todos'||pedido.estado===estado.filtro;}
  function filtrar(estado,filtro){
    if(!filtros.includes(filtro))return estado;
    return {...estado,filtro};
  }
  function alternar(estado,id){
    const pedido=pedidos.find(p=>p.id===id);
    if(!pedido||!visible(pedido,estado))return estado;
    const abiertos=estado.abiertos.includes(id)?estado.abiertos.filter(x=>x!==id):[...estado.abiertos,id];
    return {...estado,abiertos};
  }
  function proyectar(estado){
    return pedidos.map(pedido=>{
      const filaVisible=visible(pedido,estado);
      const abierto=estado.abiertos.includes(pedido.id);
      return {id:pedido.id,filaVisible,detalleVisible:filaVisible&&abierto,expandido:filaVisible&&abierto};
    });
  }
  const api={pedidos,inicial,filtrar,alternar,proyectar};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.Pedidos=api;
})(globalThis);

(function(root,factory){
  if(typeof module==='object'&&module.exports) module.exports=factory();
  else root.Deshacer=factory();
})(globalThis,function(){
  'use strict';
  function inicial(){
    return [
      {id:'T-01',nombre:'Revisar catálogo',archivada:false,revision:0,token:null},
      {id:'T-02',nombre:'Validar pedidos',archivada:false,revision:0,token:null},
      {id:'T-03',nombre:'Resolver incidencia',archivada:false,revision:0,token:null}
    ];
  }
  function cambiar(filas,id,accion,token){
    const fila=filas.find(f=>f.id===id);
    const sinCambio=()=>({filas,resultado:'sin-cambio'});
    if(!fila)return sinCambio();
    if(accion==='archivar' && !fila.archivada){
      const revision=fila.revision+1;
      return aplicar({...fila,archivada:true,revision,token:revision},'archivada');
    }
    if(accion==='restaurar' && fila.archivada){
      return aplicar({...fila,archivada:false,revision:fila.revision+1,token:null},'restaurada');
    }
    if(accion==='deshacer'){
      if(!fila.archivada || !Number.isSafeInteger(token) || token!==fila.token || token!==fila.revision)
        return {filas,resultado:'caducada'};
      return aplicar({...fila,archivada:false,revision:fila.revision+1,token:null},'deshecha');
    }
    return sinCambio();
    function aplicar(nueva,resultado){
      return {filas:filas.map(f=>f.id===id?nueva:f),resultado};
    }
  }
  return {inicial,cambiar};
});

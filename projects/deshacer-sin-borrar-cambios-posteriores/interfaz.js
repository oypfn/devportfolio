(function(){
  'use strict';
  let filas=Deshacer.inicial();
  const $=id=>document.getElementById(id);
  const mensajes={
    archivada:'Archivada',restaurada:'Restaurada',deshecha:'Archivo deshecho',
    caducada:'La acción ya no corresponde al estado actual','sin-cambio':'Sin cambios'
  };
  function render(mensaje){
    for(const f of filas){
      const s=$('estado-'+f.id),a=$('archivo-'+f.id),u=$('deshacer-'+f.id);
      s.textContent=f.archivada?'Archivada':'Activa';
      s.dataset.estado=f.archivada?'archivada':'activa';
      a.textContent=(f.archivada?'Restaurar ':'Archivar ')+f.id;
      u.disabled=f.token===null;
      u.dataset.token=f.token===null?'':String(f.token);
    }
    const activos=filas.filter(f=>!f.archivada).length;
    $('contador').textContent=activos+(activos===1?' activa':' activas')+' · '+(filas.length-activos)+(filas.length-activos===1?' archivada':' archivadas');
    if(mensaje)$('mensaje').textContent=mensaje;
  }
  function ejecutar(id,accion,token){
    const r=Deshacer.cambiar(filas,id,accion,token);
    filas=r.filas;
    render(mensajes[r.resultado]+': '+id+'.');
  }
  for(const f of filas){
    const id=f.id;
    $('archivo-'+id).addEventListener('click',()=>{
      const actual=filas.find(f=>f.id===id);
      ejecutar(id,actual.archivada?'restaurar':'archivar');
    });
    const u=$('deshacer-'+id);
    u.addEventListener('click',()=>ejecutar(id,'deshacer',Number(u.dataset.token)));
  }
  render();
})();

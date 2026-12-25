(function (raiz) {
  'use strict';
  const CATALOGO = Object.freeze([
    Object.freeze({codigo:'A-01', nombre:'Cuaderno A5', zona:'Papelería'}),
    Object.freeze({codigo:'A-02', nombre:'Lámpara de mesa', zona:'Iluminación'}),
    Object.freeze({codigo:'A-03', nombre:'Estuche verde', zona:'Papelería'})
  ]);
  const inicial = () => ({consulta:'', datos:null, carga:'sin-cargar'});
  const normalizar = texto => String(texto).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
  function buscar(estado, consulta) {
    return {...estado, consulta:String(consulta).trim()};
  }
  function cargar(estado, tipo) {
    if (tipo === 'fallo') return {...estado, carga:'fallo'};
    if (tipo !== 'datos' && tipo !== 'vacio') throw new TypeError('Escenario desconocido');
    return {...estado,carga:'correcta',datos:tipo === 'vacio' ? [] : [...CATALOGO]};
  }
  function vista(estado) {
    const q = normalizar(estado.consulta);
    const filas = (estado.datos || []).filter(r => normalizar([r.codigo,r.nombre,r.zona].join(' ')).includes(q));
    const total = estado.datos === null ? null : estado.datos.length;
    const resumen = total === null ? 'Sin datos cargados' : `${filas.length} de ${total} productos`;
    const base = {filas,total,resumen,antiguo:false};
    if (estado.carga === 'fallo' && total === null) return {...base,tipo:'error',titulo:'No se pudo cargar',detalle:'No hay una copia anterior. Prueba de nuevo.',accion:'Reintentar carga',codigo:'datos'};
    if (estado.carga === 'fallo') return {...base,tipo:'antiguo',antiguo:true,titulo:'No se pudo actualizar',detalle:'Se muestran los datos de la última carga correcta, que pueden estar desactualizados.',accion:'Reintentar carga',codigo:'datos'};
    if (total === null) return {...base,tipo:'inicial',titulo:'Catálogo aún sin cargar',detalle:'Carga los datos de ejemplo para comenzar.',accion:'Cargar catálogo',codigo:'datos'};
    if (total === 0) return {...base,tipo:'vacio',titulo:'Catálogo vacío',detalle:'La carga fue correcta, pero no hay productos.',accion:'Cargar datos de ejemplo',codigo:'datos'};
    if (!filas.length) return {...base,tipo:'filtro',titulo:'Sin coincidencias',detalle:'Hay productos en el catálogo, pero no coinciden con la búsqueda.',accion:'Borrar búsqueda',codigo:'limpiar'};
    return {...base,tipo:'datos',titulo:'Resultados disponibles',detalle:'Última carga correcta.',accion:'Actualizar catálogo',codigo:'datos'};
  }
  function recuperar(estado) {
    const {codigo}=vista(estado);
    return codigo === 'limpiar' ? buscar(estado,'') : cargar(estado,codigo);
  }
  const api={CATALOGO,inicial,buscar,cargar,vista,recuperar};
  if(typeof module==='object'&&module.exports) module.exports=api;
  else raiz.Resultados=api;
})(globalThis);

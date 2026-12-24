(function (root) {
  'use strict';
  const columns = ['codigo','producto','unidades'];
  const collator = new Intl.Collator('es',{sensitivity:'base',numeric:true});
  function ordenar(rows, column, direction) {
    if (!columns.includes(column) || !['ascending','descending'].includes(direction)) throw new TypeError('Orden no válido');
    if (!Array.isArray(rows) || rows.some(r => !r || typeof r.codigo !== 'string' || typeof r.producto !== 'string' || !Number.isSafeInteger(r.unidades) || r.unidades < 0)) throw new TypeError('Fila no válida');
    const sign = direction === 'ascending' ? 1 : -1;
    return rows.map((row,index)=>({row,index})).sort((a,b)=>{
      const x=a.row[column], y=b.row[column];
      const cmp=column==='unidades' ? (x>y)-(x<y) : collator.compare(x,y);
      return sign*cmp || a.index-b.index;
    }).map(x=>x.row);
  }
  const api={ordenar};
  if(typeof module!=='undefined') module.exports=api;
  else root.Orden=api;
})(globalThis);

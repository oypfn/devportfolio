'use strict';
const stock=[
 {codigo:'P-03',producto:'Libreta',unidades:10},
 {codigo:'P-01',producto:'Carpeta',unidades:2},
 {codigo:'P-04',producto:'Grapadora',unidades:100},
 {codigo:'P-02',producto:'Regla',unidades:2},
 {codigo:'P-05',producto:'Bolígrafo',unidades:20},
];
const titles={codigo:'Código',producto:'Producto',unidades:'Unidades'};
const body=document.querySelector('#filas');
const headers=[...document.querySelectorAll('th[data-col]')];
let selected=null, direction='ascending';
function render(rows){
  body.replaceChildren(...rows.map(row=>{
    const tr=document.createElement('tr');
    for (const key of ['codigo','producto','unidades']){
      const td=document.createElement('td');td.textContent=row[key];tr.append(td);
    }
    return tr;
  }));
}
document.querySelector('#lexico').textContent=stock.map(r=>String(r.unidades)).sort().join(' · ');
document.querySelector('#numerico').textContent=Orden.ordenar(stock,'unidades','ascending').map(r=>r.unidades).join(' · ');
render(stock);
for (const th of headers){
  th.querySelector('button').addEventListener('click',()=>{
    const column=th.dataset.col;
    direction=selected===column && direction==='ascending'?'descending':'ascending';
    selected=column;
    for (const header of headers){
      header.removeAttribute('aria-sort');header.querySelector('span').textContent='↕';
    }
    th.setAttribute('aria-sort',direction);
    th.querySelector('span').textContent=direction==='ascending'?'▲':'▼';
    document.querySelector('#estado').textContent=titles[column]+' · '+(direction==='ascending'?'ascendente':'descendente');
    render(Orden.ordenar(stock,column,direction));
  });
}

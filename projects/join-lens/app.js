import {fixtures, joinNames, notes, model, selectedRows, sql} from './engine.mjs';

const $ = id => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
const state = {fixture:'comercio', mode:'full', selection:null};
function elt(tag, cls, content) {
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  if(content != null) node.textContent=content;
  return node;
}
function current() {return fixtures[state.fixture];}
function result() {return model(current(),state.mode);}
function pairText(n) {return n === 1 ? '1 enlace' : n + ' enlaces';}
function rowText(n) {return n === 1 ? '1 fila' : n + ' filas';}

function drawTables(m, focus) {
  const f=current();
  for (const side of ['a','b']) {
    const isLeft=side==='a';
    const target=$(isLeft?'left-table':'right-table');
    const t=isLeft?f.left:f.right;
    const matches=isLeft?m.leftMatches:m.rightMatches;
    const kept=isLeft?m.keptLeft:m.keptRight;
    const head=elt('div','table-head');
    const flag=elt('span','table-flag',side.toUpperCase());
    const name=elt('div','table-name');name.append(elt('strong',null,t.name),elt('span','field',t.field));
    head.append(flag,name);
    const list=elt('ul','table-rows');
    for (const row of t.rows) {
      const n=matches.get(row.id);
      const status=n?'matched':kept.some(item=>item[side].id===row.id)?'preserved':'excluded';
      const isSelected=state.selection?.id===row.id;
      const related=!state.selection||isSelected||m.pairs.some(({a,b}) => side==='a' ? a.id===row.id&&b.id===state.selection.id : b.id===row.id&&a.id===state.selection.id);
      const li=elt('li');
      const btn=elt('button','tr '+status+(related?'':' subdued'));btn.type='button';
      btn.dataset.row=row.id;btn.setAttribute('aria-pressed',String(isSelected));
      const label=elt('span','tr-name',row.label);
      const caption=elt('span','tr-status',n?pairText(n):status==='preserved'?'Conservada':'Excluida');
      const dot=elt('i','tr-dot');dot.setAttribute('aria-hidden','true');
      const key=elt('code','row-key'+(row.key==null?' null':''),row.key??'NULL');
      btn.append(dot,label,key,caption);
      btn.addEventListener('click',()=>{
        state.selection=isSelected?null:{side,id:row.id,label:row.label};
        render(row.id);
      });
      li.append(btn);list.append(li);
    }
    target.replaceChildren(head,list);
  }
  if(focus) document.querySelector('[data-row="'+focus+'"]')?.focus({preventScroll:true});
}

function drawEdges() {
  const svg=$('edges'), box=svg.getBoundingClientRect();
  if(box.width===0||box.height===0) return;
  svg.setAttribute('viewBox',`0 0 ${box.width} ${box.height}`);
  const paths=[];
  for(const {a,b} of result().pairs){
    const from=document.querySelector('[data-row="'+a.id+'"]')?.getBoundingClientRect();
    const to=document.querySelector('[data-row="'+b.id+'"]')?.getBoundingClientRect();
    if(!from||!to) continue;
    const y1=from.top+from.height/2-box.top, y2=to.top+to.height/2-box.top;
    const w=box.width, c=w*.45;
    const active=!state.selection||[a.id,b.id].includes(state.selection.id);
    const path=document.createElementNS(svgNS,'path');
    path.setAttribute('d',`M 0 ${y1} C ${c} ${y1} ${w-c} ${y2} ${w} ${y2}`);
    path.setAttribute('class',active?'line':'line muted');
    paths.push(path);
  }
  svg.replaceChildren(...paths);
}

function drawResult(m) {
  const rows=selectedRows(m.rows,state.selection);
  $('shown').textContent=state.selection?`${rows.length} de ${m.rows.length}`:rowText(rows.length);
  const target=$('result-wrap');
  if(!rows.length) {
    target.replaceChildren(elt('p','empty',state.selection?'La fila elegida no forma parte del resultado en esta unión.':'Esta unión no devuelve filas.'));
    return;
  }
  const table=elt('table'),caption=elt('caption','sr','Filas devueltas por '+joinNames[state.mode]);
  const thead=elt('thead'), header=elt('tr');
  for(const title of ['Fila A','Fila B','Origen']){
    const th=elt('th',null,title);th.scope='col';header.append(th);
  }
  thead.append(header);
  const tbody=elt('tbody');
  for(const {a,b,kind} of rows){
    const tr=elt('tr');
    for(const entry of [a,b]) tr.append(elt('td',entry?'':'null-cell',entry?.label??'NULL'));
    const status=elt('td');status.append(elt('span','result-pill '+kind,{pair:'Pareja',left:'Solo A',right:'Solo B'}[kind]));
    tr.append(status);tbody.append(tr);
  }
  table.append(caption,thead,tbody);target.replaceChildren(table);
}

function render(focus) {
  const m=result(), f=current();
  $('headline').textContent=`${rowText(m.rows.length)} devueltas · ${m.pairs.length} parejas`;
  $('predicate').textContent='a.'+f.left.field+' = b.'+f.right.field;
  $('mode-note').textContent=notes[state.mode];
  $('sql').textContent=sql(f,state.mode);
  $('edge-description').textContent=state.selection?'Filtrando por '+state.selection.label+'.':'Selecciona una fila para seguir su rastro en el resultado.';
  $('reset-filter').disabled=!state.selection;
  $('copy-status').textContent='';
  $('copy').textContent='Copiar SQL';
  drawTables(m,focus);
  drawResult(m);
  requestAnimationFrame(drawEdges);
}
$('fixture').addEventListener('change',e=>{state.fixture=e.target.value;state.selection=null;render();});
$('join-control').addEventListener('change',e=>{if(e.target.name==='join'){state.mode=e.target.value;render();}});
$('reset-filter').addEventListener('click',()=>{const id=state.selection?.id;state.selection=null;render(id);});
$('copy').addEventListener('click',async ()=>{
  try {
    await navigator.clipboard.writeText(sql(current(),state.mode));
    $('copy').textContent='Copiado'; $('copy-status').textContent='Consulta SQL copiada.';
  } catch {
    const range=document.createRange();range.selectNodeContents($('sql'));
    const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
    $('copy').textContent='SQL seleccionado';$('copy-status').textContent='Consulta seleccionada. Puedes copiarla manualmente.';
  }
});
if('ResizeObserver' in window) new ResizeObserver(drawEdges).observe(document.querySelector('.network'));
else addEventListener('resize',drawEdges);
render();

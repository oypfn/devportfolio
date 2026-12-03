import {makeLab,scenarios} from './race.mjs';

const $ = id=>document.getElementById(id);
const element=(tag,cls,value)=>{
  const e=document.createElement(tag);
  if(cls) e.className=cls;
  if(value!==undefined) e.textContent=value;
  return e;
};
const quote = q => '«'+q+'»';

function showPanel(node,view,query) {
  const stale=view.status!=='empty'&&view.status!=='pending'&&view.query!==query;
  node.classList.toggle('stale',stale);
  const stateLabel={
    empty:'Sin consulta',pending:'Buscando…',error:'Error de respuesta',
    success:stale?'Resultado obsoleto':'Resultado vigente'
  }[view.status];
  const head=element('div','screen-meta');
  head.append(element('strong','outcome',stateLabel),element('code','query',view.query?quote(view.query):'—'));
  if(view.status==='success') {
    const list=element('ul','products');
    for(const value of view.products) list.append(element('li','',value));
    if(!view.products.length) list.append(element('li','','Sin coincidencias'));
    node.replaceChildren(head,list);
  } else {
    const message=view.status==='empty'?'No hay resultados que mostrar.':view.status==='pending'?'Esperando la respuesta…':'Error simulado en el catálogo.';
    node.replaceChildren(head,element('p','muted',message));
  }
}
function drawLog(events) {
  $('events').replaceChildren(...events.map(item=>{
    const row=element('li',item.current===false?'discard':'');
    const label=item.type==='clear'?'Campo borrado':item.type==='start'?'Sale '+quote(item.query):
      (item.type==='failure'?'Falla ':'Vuelve ')+quote(item.query);
    const decisions=item.type==='start'||item.type==='clear'?'A y B actualizan la entrada':item.current?
      'A y B aplican la respuesta':'A aplica · B ignora';
    const meta=element('span','log-time',item.at+' ms');
    const action=element('strong','log-action',label);
    const decision=element('span','decision',decisions);
    row.append(meta,action,decision);
    return row;
  }));
  $('hint').hidden=events.length>0;
}
const lab=makeLab({onChange:(state,busy)=>{
  $('current-query').textContent=state.query?quote(state.query):'—';
  $('run').textContent=busy?'↻ Reiniciar demostración':'▶ Reproducir';
  showPanel($('broken-panel'),state.broken,state.query);
  showPanel($('fixed-panel'),state.fixed,state.query);
  drawLog(state.timeline);
  const last=state.timeline.at(-1);
  $('live').textContent=last&&last.current===false?
    'Llegó la respuesta antigua. El panel A la aplica y el panel B la ignora.':
    last&&last.type==='failure'?'La consulta actual ha fallado en los dos paneles.':
    last?.type==='response'?'Los dos paneles muestran la respuesta vigente.':'';
}});
function scenarioChange() {
  $('scenario-description').textContent=scenarios[$('scenario').value].description;
  lab.reset();
}
$('scenario').addEventListener('change',scenarioChange);
$('run').addEventListener('click',()=>lab.play($('scenario').value));
scenarioChange();

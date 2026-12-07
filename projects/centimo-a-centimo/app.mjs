import {allocate,demo,euro,parseCents} from './reparto.mjs';

const $=(s)=>document.querySelector(s);
const el=(tag, content, cls)=>{
  const node=document.createElement(tag);
  if(content!==undefined) node.textContent=content;
  if(cls) node.className=cls;
  return node;
};
const lines=$('#rows'), result=$('#result'), error=$('#error');
let serial=0;

function field(label,value,cls,maxLength){
  const wrap=el('label',label,cls);
  const input=el('input'); input.type='text';input.value=value;input.maxLength=maxLength;
  wrap.append(input);return {wrap,input};
}
function addLine({name='',price=''}={},focus=false){
  if(lines.children.length>=30)return;
  const row=el('div',undefined,'line'), id=++serial;
  const n=field('Producto '+id,name,'item-name',48), amount=field('Precio (€)',price,'price',10);
  amount.input.inputMode='decimal';
  const remove=el('button','×','remove');remove.type='button';remove.setAttribute('aria-label','Quitar producto '+id);
  remove.addEventListener('click',()=>{row.remove(); sync(); calculate();$('#add').focus();});
  row.append(n.wrap,amount.wrap,remove);lines.append(row);sync();if(focus)n.input.focus();
}
function sync(){
  $('#add').disabled=lines.children.length>=30;
  for(const button of lines.querySelectorAll('.remove'))button.disabled=lines.children.length<=1;
}
function calculate(){
  error.hidden=true;
  const names=[],prices=[];
  try{
    for(const [index,row] of [...lines.children].entries()){
      const [name,price]=row.querySelectorAll('input');
      names.push(name.value.trim()||'Producto '+(index+1));
      try{prices.push(parseCents(price.value));}catch(e){throw new Error('Línea '+(index+1)+': '+e.message);}
    }
    const model=allocate(prices,parseCents($('#discount').value));
    const top=el('div',undefined,'tiles');
    for(const [name,value] of [['Subtotal',model.total],['Descuento',model.discount],['Total a cobrar',model.net]]){
      const tile=el('div',undefined,'tile');tile.append(el('span',name),el('strong',euro(value)));top.append(tile);
    }
    const list=el('ul',undefined,'allocations');
    for(const [i,row] of model.rows.entries()){
      const li=el('li'), meta=el('div',undefined,'meta'), amounts=el('div',undefined,'numbers');
      meta.append(el('strong',names[i]),el('span',row.extra?'Recibe 1 céntimo del resto':'Precio original: '+euro(row.amount),row.extra?'extra':''));
      amounts.append(el('strong',euro(row.net)),el('span','Descuento: '+euro(row.discount)));
      li.append(meta,amounts);list.append(li);
    }
    const diff=model.discount-model.independentTotal;
    const insight=el('div',undefined,'insight');
    insight.append(el('strong',diff===0n?'Los dos métodos coinciden en este ejemplo':'Redondear por separado no cuadra'));
    insight.append(el('span','Redondeo por línea: '+euro(model.independentTotal)+' · Reparto exacto: '+euro(model.discount)+(diff===0n?'':' · Diferencia: '+euro(diff))));
    result.replaceChildren(top,list,insight);
    $('#result-status').textContent='Total a cobrar: '+euro(model.net)+'. Descuento repartido: '+euro(model.discount)+'.';
  }catch(e){result.replaceChildren(el('p','Corrige los importes para ver el reparto.'));error.textContent=e.message;error.hidden=false;$('#result-status').textContent='';}
}
function restore(){serial=0;lines.replaceChildren();for(const line of demo)addLine(line);$('#discount').value='1,00';calculate();}
$('#add').addEventListener('click',()=>addLine({},true));
$('#reset').addEventListener('click',restore);
$('#form').addEventListener('submit',e=>{e.preventDefault();calculate();});
restore();

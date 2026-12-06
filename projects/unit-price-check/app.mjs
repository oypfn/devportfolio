import {compare,euros} from './compare.mjs';
const form=document.querySelector('#tool'), output=document.querySelector('#result');
const get=(d,key)=>Object.fromEntries(['price','quantity','unit','packs'].map(k=>[k,d.get(key+k)]));
const cards=(left,right,third)=>'<div class="cards">'+[left,right,third].map(([label,value])=>'<div class="card"><span>'+label+'</span><strong>'+value+'</strong></div>').join('')+'</div>';
function run(){
 try{
  const data=new FormData(form), r=compare(get(data,'a'),get(data,'b'));
  const title=r.winner==='equal'?'Mismo precio por unidad':'La opción '+r.winner.toUpperCase()+' cuesta menos por '+r.unit;
  const pct=(r.percentTenths/10n)+','+(r.percentTenths%10n)+' %';
  output.innerHTML='<h2>'+title+'</h2>'+cards(['Opción A',euros(r.a)+' / '+r.unit],['Opción B',euros(r.b)+' / '+r.unit],['Ahorro relativo',pct])+'<p class="sub">Comparamos sin redondear. El ahorro es frente a la opción con mayor precio unitario.</p>';
 }catch(err){
  const para=document.createElement('p');para.className='error';para.textContent=err.message;output.replaceChildren(para);
 }
}
form.addEventListener('submit',e=>{e.preventDefault();run();});
form.addEventListener('input',()=>{output.textContent='Pulsa Calcular para comparar los datos nuevos.';});
document.querySelector('#sample').addEventListener('click',()=>{form.reset();run();});
run();

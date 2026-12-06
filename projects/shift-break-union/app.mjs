import {calculate,duration,clock} from './shift.mjs';
const form=document.querySelector('#tool'), output=document.querySelector('#result'), holder=document.querySelector('#breaks'), add=document.querySelector('#add');
const sample=[['01:50','02:15'],['02:05','02:30']];
function invalidate(){output.textContent='Pulsa Calcular para ver las horas nuevas.';}
function relabel(){
 const rows=[...holder.children];
 rows.forEach((row,i)=>{
  row.querySelectorAll('label span').forEach((el,k)=>el.textContent=(k?'Fin':'Inicio')+' pausa '+(i+1));
  row.querySelector('button').setAttribute('aria-label','Quitar pausa '+(i+1));
 });
 add.disabled=rows.length>=8;
}
function addRow(from='',to='',focus=false){
 if(holder.children.length>=8)return;
 const row=document.createElement('div');row.className='pause';
 row.innerHTML='<label><span></span><input type="time"></label><label><span></span><input type="time"></label><button type="button">Quitar</button>';
 const [a,b]=row.querySelectorAll('input');a.value=from;b.value=to;
 row.querySelector('button').onclick=()=>{row.remove();relabel();add.focus();invalidate();};
 holder.append(row);relabel();if(focus)a.focus();
}
function run(){
 try{
  const d=new FormData(form);
  const r=calculate(d.get('start'),d.get('end'),[...holder.children].map(row=>[...row.querySelectorAll('input')].map(e=>e.value)));
  const heading='Tiempo trabajado: '+duration(r.net);
  const cards=[['Turno completo',r.total],['Pausas reales',r.paused],['No descontados dos veces',r.avoided]];
  const timeline=document.createElement('div');timeline.className='timeline';timeline.setAttribute('aria-hidden','true');
  const bar=(span,work)=>{if(!span)return;const s=document.createElement('span');s.className=work?'work':'';s.style.width=100*span/r.total+'%';timeline.append(s);};
  let pos=r.start;
  for(const [x,y] of r.merged){bar(x-pos,true);bar(y-x,false);pos=y;}
  bar(r.end-pos,true);
  output.innerHTML='<h2>'+heading+'</h2><div class="cards">'+cards.map(([l,n])=>'<div class="card"><span>'+l+'</span><strong>'+duration(n)+'</strong></div>').join('')+'</div>';
  output.append(timeline);
  const note=document.createElement('p');note.className='sub';
  note.textContent=clock(r.start)+' → '+clock(r.end)+' · Naranja: '+(r.merged.map(([x,y])=>clock(x)+' a '+clock(y)).join(', ')||'sin pausas');
  output.append(note);
 }catch(err){
  const para=document.createElement('p');para.className='error';para.textContent=err.message;output.replaceChildren(para);
 }
}
add.addEventListener('click',()=>{addRow('','',true);invalidate();});
form.addEventListener('input',invalidate);
form.addEventListener('submit',e=>{e.preventDefault();run();});
function reset(){form.reset();holder.replaceChildren();for(const args of sample)addRow(...args);run();}
document.querySelector('#sample').addEventListener('click',reset);
reset();

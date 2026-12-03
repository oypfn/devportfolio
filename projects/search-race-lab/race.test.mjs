import test from 'node:test';
import assert from 'node:assert/strict';
import {findProducts,scenarios,initialState,event,makeLab} from './race.mjs';

function clock() {
  let index=0,now=0;
  const tasks=new Map();
  return {
    schedule(fn,delay) { const id=++index; tasks.set(id,{fn,at:now+delay});return id; },
    cancel(id) {tasks.delete(id);},
    advance(to) {
      if(to<now) throw RangeError('retroceso');
      while(true) {
        const [id,task]=[...tasks.entries()].sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0]??[];
        if(!task||task.at>to) break;
        tasks.delete(id);
        now=task.at;
        task.fn();
      }
      now=to;
    },
    get size() {return tasks.size;}
  };
}
function harness() {
  const c=clock(), history=[];
  const lab=makeLab({schedule:c.schedule,cancel:c.cancel,onChange:(s,busy)=>history.push({s,busy})});
  return {c,lab,history};
}
test('catálogo: prefijo sin distinguir mayúsculas, preservando los acentos',()=>{
  assert.equal(findProducts(' ca ').length,5);
  assert.deepEqual(findProducts('CAFÉ'),['Café molido','Café en grano']);
  assert.deepEqual(findProducts('cafe'),[]);
});
test('la respuesta nueva aparece en ambos paneles antes de la antigua',()=>{
  const {c,lab}=harness();
  lab.play('race');
  c.advance(119);
  assert.equal(lab.state.query,'ca');
  c.advance(120);
  assert.equal(lab.state.query,'café');
  assert.equal(lab.state.fixed.status,'pending');
  c.advance(299);
  assert.equal(lab.state.broken.status,'pending');
  c.advance(300);
  assert.deepEqual(lab.state.broken,lab.state.fixed);
  assert.equal(lab.state.fixed.query,'café');
  assert.equal(lab.state.fixed.products.length,2);
});
test('una respuesta anterior no puede sustituir a la búsqueda vigente',()=>{
  const {c,lab,history}=harness();
  lab.play('race');
  c.advance(900);
  assert.equal(lab.state.query,'café');
  assert.equal(lab.state.broken.query,'ca');
  assert.equal(lab.state.broken.products.length,5);
  assert.equal(lab.state.fixed.query,'café');
  assert.equal(lab.state.fixed.products.length,2);
  assert.deepEqual(lab.state.timeline.map(x=>[x.at,x.type,x.current]),[
    [0,'start',undefined],[120,'start',undefined],[300,'response',true],[900,'response',false]
  ]);
  assert.equal(history.at(-1).busy,false);
});
test('un fallo de la consulta más reciente se conserva al llegar una anterior',()=>{
  const {c,lab}=harness();
  lab.play('failure');
  c.advance(300);
  assert.equal(lab.state.fixed.status,'error');
  c.advance(900);
  assert.equal(lab.state.fixed.status,'error');
  assert.equal(lab.state.fixed.query,'café');
  assert.equal(lab.state.broken.status,'success');
  assert.equal(lab.state.broken.query,'ca');
});
test('al borrar la entrada, la respuesta pendiente no repuebla el panel protegido',()=>{
  const {c,lab}=harness();
  lab.play('clear');
  c.advance(120);
  assert.equal(lab.state.query,'');
  assert.equal(lab.state.fixed.status,'empty');
  c.advance(900);
  assert.equal(lab.state.broken.products.length,5);
  assert.equal(lab.state.fixed.status,'empty');
  assert.deepEqual(lab.state.fixed.products,[]);
  assert.equal(lab.state.timeline.at(-1).current,false);
});
test('un error antiguo tampoco reemplaza un éxito posterior',()=>{
  let s=event(initialState(),{type:'start',query:'ca',at:0});
  s=event(s,{type:'start',query:'café',at:120});
  s=event(s,{type:'response',id:2,query:'café',at:300});
  s=event(s,{type:'response',id:1,query:'ca',at:900,fail:true});
  assert.equal(s.broken.status,'error');
  assert.equal(s.fixed.status,'success');
  assert.equal(s.fixed.query,'café');
});
test('reiniciar elimina temporizadores anteriores sin introducir fallos fantasma',()=>{
  const {c,lab,history}=harness();
  lab.play('failure');
  c.advance(120);
  assert.equal(c.size,2);
  lab.play('clear');
  c.advance(1020);
  assert.equal(lab.state.timeline.length,3);
  assert.ok(lab.state.timeline.every(e=>e.type!=='failure'));
  assert.equal(lab.state.fixed.status,'empty');
  assert.equal(c.size,0);
  assert.equal(history.at(-1).busy,false);
});
test('cambiar de escenario devuelve la interfaz y el reloj pendiente al estado vacío',()=>{
  const {c,lab}=harness();
  lab.play('race');
  lab.reset();
  c.advance(1000);
  assert.deepEqual(lab.state,initialState());
  assert.equal(c.size,0);
});
test('la simulación conserva orden y marcas lógicas a otra velocidad',()=>{
  const {c,lab}=harness();
  lab.play('race',2);
  c.advance(449);
  assert.equal(lab.state.broken.query,'café');
  c.advance(450);
  assert.equal(lab.state.broken.query,'ca');
  assert.equal(lab.state.timeline.at(-1).at,900);
});
test('todos los escenarios tienen entradas iniciales y nombres distintos',()=>{
  assert.equal(new Set(Object.values(scenarios).map(s=>s.title)).size,3);
  assert.ok(Object.values(scenarios).every(s=>s.events[0].at===0));
  const {lab}=harness();
  assert.throws(()=>lab.play('unknown'),TypeError);
  assert.throws(()=>lab.play('race',0),RangeError);
});

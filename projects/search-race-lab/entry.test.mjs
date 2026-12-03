import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

class Element {
  constructor(tag='') {
    this.tag=tag;this.textContent='';this.children=[];this.handlers={};this.hidden=false;
    const classes=new Set();
    this.classList={toggle:(name,on)=>on?classes.add(name):classes.delete(name), contains:name=>classes.has(name)};
  }
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  addEventListener(name,fn){this.handlers[name]=fn;}
  action(name){this.handlers[name]();}
  get fullText(){return this.textContent+this.children.map(c=>c.fullText).join(' ');}
}
function createDom(){
  const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
  assert.match(html,/<script type="module" src="app.mjs">/);
  const elements=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(([,id])=>[id,new Element()]));
  elements.scenario.value='race';
  return {elements,createElement:tag=>new Element(tag),getElementById:id=>elements[id]};
}
test('la entrada real responde a Reproducir y actualiza ambos paneles y la traza',async()=>{
  const originals=[globalThis.document,globalThis.setTimeout,globalThis.clearTimeout];
  const dom=createDom();
  let ix=0,now=0;const queue=new Map();
  globalThis.document=dom;
  globalThis.setTimeout=(fn,delay)=>{const id=++ix;queue.set(id,{fn,at:now+delay});return id;};
  globalThis.clearTimeout=id=>queue.delete(id);
  const tick=to=>{
    for(const [id,t] of [...queue].sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])){
      if(t.at>to) break;
      queue.delete(id);now=t.at;t.fn();
    }
    now=to;
  };
  try {
    await import('./app.mjs');
    const e=dom.elements;
    assert.equal(e['current-query'].textContent,'—');
    e.run.action('click');
    assert.match(e.run.textContent,/Reiniciar/);
    tick(900);
    assert.equal(e['current-query'].textContent,'«café»');
    assert.match(e['broken-panel'].fullText,/Resultado obsoleto.*Cable HDMI/);
    assert.match(e['fixed-panel'].fullText,/Resultado vigente.*Café molido/);
    assert.ok(e['broken-panel'].classList.contains('stale'));
    assert.equal(e.events.children.length,4);
    assert.match(e.events.children.at(-1).fullText,/900 ms.*A aplica · B ignora/);
    e.scenario.value='failure';e.scenario.action('change');e.run.action('click');tick(1800);
    assert.match(e['fixed-panel'].fullText,/Error de respuesta/);
    assert.match(e['broken-panel'].fullText,/Resultado obsoleto/);
    e.scenario.value='clear';e.scenario.action('change');e.run.action('click');tick(2700);
    assert.equal(e['current-query'].textContent,'—');
    assert.match(e['fixed-panel'].fullText,/Sin consulta/);
    assert.match(e['broken-panel'].fullText,/Resultado obsoleto/);
  } finally { [globalThis.document,globalThis.setTimeout,globalThis.clearTimeout]=originals; }
});

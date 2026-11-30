const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8');

function boot() {
  // Small DOM double: tests app wiring using the entry page's script order and actual handlers.
  const events = new Map();
  function node(tag) {
    return {
      tag, textContent:'', children:[], hidden:true, value:'',
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      addEventListener(event, callback) { events.set(this.id + ':' + event,callback); }
    };
  }
  const html = read('index.html'), elements = new Map();
  for (const [,tag,id] of html.matchAll(/<(\w+) [^>]*\bid="([^"]+)"/g))
    elements.set(id,Object.assign(node(tag),{id}));
  const document = {
    getElementById: id => elements.get(id),
    createElement: node,
    createTextNode: textContent => ({textContent}),
  };
  const context = vm.createContext({ document, TextDecoder });
  for (const [,file] of html.matchAll(/<script defer src="\.\/([^"]+)"/g))
    vm.runInContext(read(file), context, {filename:file});
  const call = (id,event,opts) => events.get(id+':'+event)(opts);
  const file = async (buffer,size=buffer.byteLength) => call('file','change',{
    target:{files:[{size, arrayBuffer:async () => buffer}]}
  });
  const value = id => elements.get(id).textContent;
  return { elements, call, file, value };
}

test('entry-page demo shows six rows, the separator and three error lines', () => {
  const {call,elements,value} = boot();
  call('demo','click');
  assert.equal(elements.get('result').hidden,false);
  assert.equal(value('summary'),'Hay que revisar el archivo');
  assert.deepEqual(elements.get('stats').children.map(n=>n.textContent),['6 filas','3 incidencias','Punto y coma']);
  assert.deepEqual(elements.get('issues').children.map(n=>n.children[0].textContent),['Línea 4','Línea 5','Línea 6']);
});

test('entry-page File input accepts a valid UTF-8 CSV and resets after clearing', async () => {
  const {file,value,elements,call} = boot();
  await file(Buffer.from('sku,name,quantity\nA,"Caja, mediana",0\n'));
  assert.equal(value('summary'),'Archivo listo para importar');
  assert.equal(elements.get('issues').children[0].textContent,'No se han encontrado incidencias.');
  await call('file','change',{target:{files:[]}});
  assert.equal(elements.get('result').hidden,true);
});

test('entry-page File input reports unreadable UTF-8 and rejects oversized input before reading', async () => {
  const {file,elements,call} = boot();
  await file(Buffer.from([255]));
  assert.match(elements.get('issues').children[0].children[1].textContent,/CSV UTF-8/);
  let read = false;
  await call('file','change',{target:{files:[{size:2000001,arrayBuffer(){read=true;}}]}});
  assert.equal(read,false);
  assert.match(elements.get('issues').children[0].children[1].textContent,/2 MB/);
});

test('demo selection supersedes a slow file read', async () => {
  const {call,value} = boot();
  let finish;
  const pending = call('file','change',{target:{files:[{size:26,arrayBuffer:()=>new Promise(r=>finish=r)}]}});
  call('demo','click');
  finish(Buffer.from('sku,name,quantity\nA,Caja,1\n'));
  await pending;
  assert.equal(value('summary'),'Hay que revisar el archivo');
});

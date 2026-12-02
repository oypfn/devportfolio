'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {DEMO,LIMIT,parse,p95,summarize} = require('./metrics');
test('acepta CRLF, comentarios y líneas vacías', () => {
  assert.deepEqual(parse('# comentario\r\n\r\nGET /a 200 42\r\n'), {rows:[{method:'GET',route:'/a',status:200,ms:42}], rejected:[]});
});
test('elimina parámetros y conserva rutas codificadas', () => {
  assert.deepEqual(parse('GET /c%20d?q=oculto 302 0').rows[0], {method:'GET',route:'/c%20d',status:302,ms:0});
});
test('rechaza entradas fuera de contrato sin perder sus líneas originales', () => {
  const {rows,rejected} = parse('GET /ok 200 13\n\nGET /bad 600 1\nGET /z 404 -2\nPATCH /ok 204 0\nPOST https://ejemplo.test/a 200 1');
  assert.equal(rows.length,2);
  assert.deepEqual(rejected,[3,4,6]);
});
test('limita el tamaño y diferencia límite de sintaxis', () => {
  assert.throws(() => parse('x'.repeat(LIMIT + 1)), RangeError);
  assert.deepEqual(parse('x'.repeat(LIMIT)).rejected,[1]);
});
test('calcula rango más próximo sin modificar las muestras', () => {
  const rng = [77,8,2,9];
  assert.equal(p95(rng),77);
  assert.deepEqual(rng,[77,8,2,9]);
  assert.equal(p95([]),null);
  assert.equal(p95(Array.from({length:20},(_,i) => 20-i)),19);
});
test('separa rutas por método y mantiene agrupación al omitir la consulta', () => {
  const r = summarize(parse('GET /a?x=1 502 4\nGET /a?x=2 200 1\nPOST /a 400 2\nGET /beta 200 100').rows);
  assert.deepEqual(r.families,[0,2,0,1,1]);
  assert.equal(r.routes[0].key,'GET /a');
  assert.equal(r.routes[0].count,2);
  assert.equal(r.routes[1].key,'GET /beta');
  assert.equal(r.routes[2].key,'POST /a');
});
test('la muestra tiene 20 peticiones, 2 fallos y p95 de 781 ms', () => {
  const r = summarize(parse(DEMO).rows);
  assert.equal(r.count,20);
  assert.equal(r.failures,2);
  assert.equal(r.p95,781);
  assert.deepEqual(r.routes[0],{key:'GET /api/pedidos',count:4,failed:2,p95:836});
});
function boot() {
  const html = fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
  function node() {
    return {textContent:'',value:'',children:[],style:{},handlers:{},append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},addEventListener(key,fn){this.handlers[key]=fn},fire(key){this.handlers[key]()}};
  }
  const dom = new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(([,id])=>[id,node()]));
  const ctx=vm.createContext({document:{getElementById:id=>dom.get(id),createElement:()=>node()},Intl});
  [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].forEach(([,src]) => vm.runInContext(fs.readFileSync(path.join(__dirname,src),'utf8'),ctx));
  return id => dom.get(id);
}
test('arranca con la demo desde los scripts del HTML real', () => {
  const $ = boot();
  assert.equal($('total').textContent,'20');
  assert.equal($('latency').textContent,'781 ms');
  assert.equal($('route-rows').children[0].children[0].textContent,'GET /api/pedidos');
});
test('filtra las rutas sin cambiar el total, con estado vacío', () => {
  const $ = boot();
  $('filter').value='LOGIN'; $('filter').fire('input');
  assert.equal($('route-rows').children.length,1);
  assert.equal($('route-rows').children[0].children[0].textContent,'POST /api/login');
  assert.equal($('total').textContent,'20');
  $('filter').value='/inexistente'; $('filter').fire('input');
  assert.match($('route-rows').children[0].children[0].textContent,/No hay rutas/);
});
test('analiza datos pegados reportando filas rechazadas y recarga la demo', () => {
  const $ = boot();
  $('raw').value = 'GET /ok 201 29\ninvalid';
  $('analyze').fire('click');
  assert.equal($('total').textContent,'1');
  assert.equal($('latency').textContent,'29 ms');
  assert.match($('message').textContent,/líneas 2/);
  $('sample').fire('click');
  assert.equal($('total').textContent,'20');
  assert.equal($('source').textContent,'DATOS DE EJEMPLO');
});

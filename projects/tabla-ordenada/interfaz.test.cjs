const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {runInNewContext}=require('node:vm');
function abrir(){
 const html=fs.readFileSync(__dirname+'/index.html','utf8');
 assert.match(html,/<table><caption/);
 assert.match(html,/id="estado" role="status"/);
 const headers=[...html.matchAll(/<th scope="col" data-col="([^"]+)"><button data-sort="\1">[^<]+<span aria-hidden="true">([^<]+)<\/span><\/button><\/th>/g)].map(m=>{
  const span={textContent:m[2]}, button={addEventListener(e,fn){this[e]=fn}}, attrs={};
  return {dataset:{col:m[1]},span,button,attrs,querySelector(q){return q==='span'?span:button},removeAttribute(k){delete attrs[k]},setAttribute(k,v){attrs[k]=v}};
 });
 assert.deepEqual(headers.map(h=>h.dataset.col),['codigo','producto','unidades']);
 const element=()=>({children:[],append(x){this.children.push(x)},replaceChildren(...args){this.children=args}});
 const nodes=Object.fromEntries(['filas','lexico','numerico','estado'].map(id=>[id,element()]));
 const document={querySelector(q){return nodes[q.slice(1)]},querySelectorAll(q){assert.equal(q,'th[data-col]');return headers},createElement:element};
 const sandbox={document};
 const scripts=[...html.matchAll(/<script defer src="([^"]+)"/g)].map(x=>x[1]);
 assert.deepEqual(scripts,['orden.js','interfaz.js']);
 for(const file of scripts)runInNewContext(fs.readFileSync(__dirname+'/'+file,'utf8'),sandbox,{filename:file});
 return {headers,nodes,rows:()=>nodes.filas.children.map(tr=>tr.children.map(td=>td.textContent)),click(col){headers.find(h=>h.dataset.col===col).button.click()}};
}
test('inicio y criterios comparados',()=>{const ui=abrir();assert.deepEqual(ui.rows().map(r=>r[2]),[10,2,100,2,20]);assert.equal(ui.nodes.lexico.textContent,'10 · 100 · 2 · 2 · 20');assert.equal(ui.nodes.numerico.textContent,'2 · 2 · 10 · 20 · 100');assert.equal(ui.headers.filter(h=>h.attrs['aria-sort']).length,0)});
test('clic ascendente, datos y empates',()=>{const ui=abrir();ui.click('unidades');assert.deepEqual(ui.rows().map(r=>r[0]),['P-01','P-02','P-03','P-05','P-04']);assert.equal(ui.headers[2].attrs['aria-sort'],'ascending');assert.equal(ui.headers[2].span.textContent,'▲');assert.equal(ui.nodes.estado.textContent,'Unidades · ascendente')});
test('segundo clic invierte sin invertir empates',()=>{const ui=abrir();ui.click('unidades');ui.click('unidades');assert.deepEqual(ui.rows().map(r=>r[2]),[100,20,10,2,2]);assert.deepEqual(ui.rows().slice(-2).map(r=>r[0]),['P-01','P-02']);assert.equal(ui.headers[2].attrs['aria-sort'],'descending');assert.equal(ui.headers[2].span.textContent,'▼')});
test('cambiar de columna traslada aria-sort y marca ascendente',()=>{const ui=abrir();ui.click('unidades');ui.click('producto');assert.deepEqual(ui.rows().map(r=>r[0]),['P-05','P-01','P-04','P-03','P-02']);assert.equal(ui.headers.filter(h=>h.attrs['aria-sort']).length,1);assert.equal(ui.headers[2].attrs['aria-sort'],undefined);assert.equal(ui.headers[2].span.textContent,'↕');assert.equal(ui.headers[1].attrs['aria-sort'],'ascending');assert.equal(ui.nodes.estado.textContent,'Producto · ascendente')});
test('datos reales del controlador para el gráfico',()=>{const ui=abrir();ui.click('unidades');const output={lexico:ui.nodes.lexico.textContent,numerico:ui.nodes.numerico.textContent,filas:ui.rows(),estado:ui.nodes.estado.textContent};assert.deepEqual(output.filas.map(r=>r[2]),[2,2,10,20,100]);if(process.env.TABLA_DEMO==='1')console.log('DEMO '+JSON.stringify(output))});

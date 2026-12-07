import {test} from 'node:test';
import assert from 'node:assert/strict';
import {allocate,demo,parseCents,euro} from '../reparto.mjs';

test('acepta coma, punto y un decimal',()=>assert.deepEqual(['3,99','2.1','0',' 8 '].map(parseCents),[399n,210n,0n,800n]));
test('rechaza descuentos ambiguos y no redondea una entrada',()=>{for(const bad of ['','-1','1,009','1e2','1.000,00','12abc','99999999'])assert.throws(()=>parseCents(bad));});
test('el ejemplo reparte 100 céntimos, no 99',()=>{
  const r=allocate(demo.map(x=>parseCents(x.price)),100n);
  assert.deepEqual(r.rows.map(x=>x.discount),[34n,33n,33n]);assert.equal(r.independentTotal,99n);assert.equal(r.net,1097n);
});
test('el resto más alto tiene prioridad sobre la primera fila',()=>assert.deepEqual(allocate([100n,200n,300n],1n).rows.map(x=>x.discount),[0n,0n,1n]));
test('desempata en orden y no reorganiza la salida',()=>assert.deepEqual(allocate([50n,50n,50n],2n).rows.map(x=>x.extra),[true,true,false]));
test('el redondeo separado también puede pasarse',()=>assert.equal(allocate([50n,50n],1n).independentTotal,2n));
test('descuento total y línea de cero',()=>assert.deepEqual(allocate([10n,0n,30n],40n).rows.map(x=>x.net),[0n,0n,0n]));
test('subtotal y descuento cero',()=>assert.equal(allocate([0n],0n).rows[0].net,0n));
test('rechaza descuento superior al subtotal, negativos y pedido vacío',()=>{for(const pair of [[[50n],51n],[[0n],1n],[[] ,0n],[[2n],-1n],[[-2n],0n],[[50],0n]])assert.throws(()=>allocate(...pair));});
test('formatea sin conversiones a coma flotante',()=>assert.equal(euro(123456789012345678901n),'1.234.567.890.123.456.789,01 €'));
test('640 combinaciones: no pierde céntimos, no sobrepasa el precio de ninguna línea',()=>{
  for(let a=0n;a<8n;a++)for(let b=0n;b<8n;b++)for(let c=0n;c<10n;c++){
    const total=a+b+c, discount=(a*7n+b*3n+c)%(total+1n);
    const {rows,net}=allocate([a,b,c],discount);
    assert.equal(rows.reduce((n,r)=>n+r.discount,0n),discount);
    assert.equal(rows.reduce((n,r)=>n+r.net,0n),net);
    for(const r of rows)assert.ok(r.discount>=0n&&r.net>=0n);
  }
});

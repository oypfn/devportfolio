import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fixtures, joinNames, model, selectedRows, sql} from './engine.mjs';

const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('./fixtures.sql', import.meta.url), 'utf8'));
const canonical = rows => rows.map(row=>JSON.stringify(row)).sort();

for (const [fixtureName, fixture] of Object.entries(fixtures)) {
  for (const mode of Object.keys(joinNames)) {
    test(`${fixtureName} / ${mode}: mismos valores y multiplicidad que SQLite`,()=>{
      const actual = db.prepare(sql(fixture, mode)).all().map(row=>({...row}));
      const visual = model(fixture, mode).rows.map(({a,b})=>({
        fila_a:a?.label??null, fila_b:b?.label??null, clave_a:a?.key??null, clave_b:b?.key??null
      }));
      assert.deepEqual(canonical(actual),canonical(visual));
    });
  }
}
test('comercio: FULL produce ocho filas (3 parejas, 3 solo A y 2 solo B)',()=>{
  const { rows, pairs, keptLeft, keptRight }=model(fixtures.comercio,'full');
  assert.deepEqual([rows.length,pairs.length,keptLeft.length,keptRight.length],[8,3,3,2]);
});
test('taller: dos filas a cada lado producen cuatro parejas de la misma clave',()=>{
  const {pairs,leftMatches,rightMatches}=model(fixtures.taller,'inner');
  assert.deepEqual(pairs.map(({a,b})=>a.id+b.id),['A1B1','A1B2','A2B1','A2B2']);
  assert.equal(leftMatches.get('A1'),2);
  assert.equal(rightMatches.get('B2'),2);
});
test('las dos filas reales con clave NULL sobreviven por separado, nunca como pareja',()=>{
  const {rows}=model(fixtures.comercio,'full');
  assert.deepEqual(rows.filter(({a,b}) => a?.key===null || b?.key===null).map(({a,b,kind})=>[a?.id,b?.id,kind]),
    [['A5',undefined,'left'],[undefined,'B5','right']]);
});
test('la selección filtra el resultado y no modifica la unión original',()=>{
  const { rows }=model(fixtures.comercio,'full');
  assert.equal(selectedRows(rows,{side:'a',id:'A1'}).length,2);
  assert.equal(selectedRows(rows,{side:'b',id:'B2'}).length,1);
  assert.equal(rows.length,8);
});
test('una fila omitida no aparece aunque se seleccione en el mapa',()=>{
  const { rows }=model(fixtures.comercio,'inner');
  assert.deepEqual(selectedRows(rows,{side:'a',id:'A3'}),[]);
});
test('el modo inválido se rechaza',()=>{
  assert.throws(()=>model(fixtures.comercio,'cross'),TypeError);
  assert.throws(()=>sql(fixtures.comercio,'cross'),TypeError);
});

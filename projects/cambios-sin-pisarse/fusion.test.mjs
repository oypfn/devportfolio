import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fusionar } from './fusion.mjs';

const b = { título:'Taller de jueves', sala:'Sala 1', hora:'16:00' };
const row = (l, r, k) => fusionar(b, l, r).find(x => x.campo === k);
test('sin cambios', () => assert.equal(row(b,b,'hora').origen,'sin cambios'));
test('cambio solo local', () => assert.equal(row({...b,sala:'Sala 2'},b,'sala').origen,'local'));
test('cambio solo remoto', () => assert.equal(row(b,{...b,hora:'17:00'},'hora').origen,'remoto'));
test('ambos coinciden', () => assert.equal(row({...b,hora:'17:00'},{...b,hora:'17:00'},'hora').origen,'mismo cambio'));
test('dos cambios distintos retienen las tres versiones y no inventan valor', () => {
  const x = row({...b,hora:'17:00'},{...b,hora:'18:00'},'hora');
  assert.deepEqual(x,{campo:'hora',conflicto:true,base:'16:00',local:'17:00',remoto:'18:00'});
  assert.equal(Object.hasOwn(x,'valor'),false);
});
test('borrar texto es un cambio explícito', () => assert.equal(row({...b,título:''},b,'título').valor,''));
test('ficha incompleta, campo inesperado, tipo inválido y salto de línea', () => {
  for (const l of [{}, {...b,extra:'x'}, {...b,hora:42}, {...b,sala:'A\nB'}])
    assert.throws(() => fusionar(b,l,b), TypeError);
});
test('CLI conserva cambios independientes pero no autoriza guardar conflicto', () => {
  const x=spawnSync(process.execPath,['fusion.mjs','demo.json'],{encoding:'utf8'});
  assert.equal(x.status,1);
  const d=JSON.parse(x.stdout);
  assert.deepEqual([d.fusionCompleta,d.conflictos,d.filas[0].valor,d.filas[1].valor],
    [false,1,'Taller de React','Sala 2']);
});
test('archivo no encontrado falla sin emitir resultado parcial', () => {
  const x=spawnSync(process.execPath,['fusion.mjs','no-existe.json'],{encoding:'utf8'});
  assert.equal(x.status,2);
  assert.equal(x.stdout,'');
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { comparar, ejemplo } from "../butacas.mjs";

const fila = (nombre, mascara) => ({ nombre, ocupadas: Array.from(mascara, c => c === "X") });
test("la sala de ejemplo muestra que elegir por orden puede crear un hueco", () => {
  const { primero, recomendado, total } = comparar(ejemplo, 2);
  assert.deepEqual([primero.fila, primero.desde, primero.hasta, primero.huecos], ["A", 1, 2, [3]]);
  assert.deepEqual([recomendado.fila, recomendado.desde, recomendado.hasta, recomendado.huecos], ["A", 5, 6, []]);
  assert.equal(total, 12);
});
test("no une butacas entre filas", () => {
  assert.deepEqual(comparar([fila("A","X."),fila("B",".X")], 2), { primero:null, recomendado:null, total:0 });
});
test("no salta una ocupada en la misma fila", () => {
  assert.equal(comparar([fila("A",".X.")], 2).total, 0);
});
test("un hueco que ya existía no penaliza el bloque", () => {
  const r = comparar([fila("A",".X..")], 2);
  assert.deepEqual(r.recomendado.huecos, []);
});
test("evita el bloque que deja dos huecos, uno a cada lado", () => {
  const r = comparar([fila("A","....")], 2);
  assert.deepEqual(r.recomendado.huecos, []);
  assert.equal(r.recomendado.desde, 1, "evita el bloque centrado 2–3");
});
test("el centro solo desempata si los huecos coinciden", () => {
  const r = comparar([fila("A","......")], 2);
  assert.equal(r.recomendado.desde, 3);
});
test("empate de filas preserva el orden dado", () => {
  const r = comparar([fila("B",".."), fila("A","..")], 2);
  assert.equal(r.recomendado.fila, "B");
});
test("respeta tamaños exactos y ambos bordes", () => {
  const r = comparar([fila("A","X......X")], 6);
  assert.equal(r.total, 1);
  assert.deepEqual([r.recomendado.desde,r.recomendado.hasta], [2,7]);
});
test("entradas permanecen intactas y el resultado es determinista", () => {
  const copia = structuredClone(ejemplo);
  copia.forEach(f => Object.freeze(f.ocupadas));
  assert.deepEqual(comparar(copia, 2), comparar(copia, 2));
  assert.deepEqual(copia, ejemplo);
});
test("valida grupo, nombre, tipos y arreglos dispersos", () => {
  for (const n of [1, 7, "2", 2.5, NaN]) assert.throws(() => comparar(ejemplo,n), RangeError);
  for (const plano of [[], [null], [fila("A","."),fila("A","..")], [{nombre:" ",ocupadas:[false]}],
    [{nombre:"A",ocupadas:[0]}], [{nombre:"A",ocupadas:Array(2)}]]) {
    assert.throws(() => comparar(plano, 2), TypeError);
  }
});
test("enumeración exhaustiva: minimiza huecos y nunca ocupa una butaca reservada", () => {
  for (let mascara=0;mascara<256;mascara++) {
    const sala = Array.from({length:8},(_,i)=>Boolean(mascara & (1<<i)));
    for (let n=2;n<=6;n++) {
      const r = comparar([{nombre:"A",ocupadas:sala}],n);
      const propuestas = [];
      const solas = v => v.reduce((a,x,i) => !x && v[i-1] !== false && v[i+1] !== false ? [...a,i+1] : a, []);
      for (let i=0;i<=sala.length-n;i++) {
        if (sala.slice(i,i+n).includes(true)) continue;
        propuestas.push(solas(sala.map((x,j)=>x || (j>=i && j<i+n))).filter(x=>!solas(sala).includes(x)).length);
      }
      assert.equal(r.total, propuestas.length);
      if (r.total) {
        const { desde,hasta,huecos } = r.recomendado;
        assert.equal(hasta-desde+1,n);
        assert.equal(sala.slice(desde-1,hasta).includes(true),false);
        assert.equal(huecos.length,Math.min(...propuestas));
      }
    }
  }
});

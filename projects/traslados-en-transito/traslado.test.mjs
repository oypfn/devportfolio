import {test} from "node:test";
import assert from "node:assert/strict";
import {aplicar,inicial} from "./traslado.mjs";
const salida = aplicar(inicial, "salida", 8);
const parcial = aplicar(salida, "recepcion", 5);
test("salida no abona destino", () => assert.deepEqual(salida,{origen:4,transito:8,destino:3,estado:"En tránsito"}));
test("recepción de 5 deja 3 pendientes", () => assert.deepEqual(parcial,{origen:4,transito:3,destino:8,estado:"Recepción parcial"}));
test("finaliza con las 3 restantes", () => assert.deepEqual(aplicar(parcial,"recepcion",3),{origen:4,transito:0,destino:11,estado:"Recibido"}));
test("no recibe en exceso ni cambia el estado", () => { const antes={...parcial}; assert.throws(()=>aplicar(parcial,"recepcion",4),/más unidades/);assert.deepEqual(parcial,antes); });
test("sin salida no hay recepción", () => assert.throws(()=>aplicar(inicial,"recepcion",1),/pendientes/));
test("bloquea salida duplicada", () => assert.throws(()=>aplicar(salida,"salida",1),/ya está/));
test("bloquea salida con stock insuficiente", () => assert.throws(()=>aplicar(inicial,"salida",13),/suficientes/));
test("rechaza cero, decimales y no números", () => {for (const n of [0,-1,1.5,NaN,"2"]) assert.throws(()=>aplicar(inicial,"salida",n),/entera/);});
test("conserva total en todos los trayectos completos", () => {
 const total = s => s.origen+s.transito+s.destino;
 for(let a=1;a<=12;a++) for(let b=1;b<=a;b++){
 const x=aplicar(inicial,"salida",a), y=aplicar(x,"recepcion",b);
 assert.equal(total(x),15);assert.equal(total(y),15);
 if(a>b) assert.equal(total(aplicar(y,"recepcion",a-b)),15);
 }
});

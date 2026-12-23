# Totales que cuadran

Un informe tiene **100 unidades**, igual que su control. Aun así, Norte tiene
cuatro unidades de más y Sur cuatro de menos. Si solo se comprueba el total,
los dos errores se cancelan. Este validador local compara también cada grupo y
conserva los números de página que aportaron filas a ese grupo.

![Comparación de un lote completo con dos descuadres y uno incompleto al que le falta la página dos](media/demo.jpg)

## Demostración

Con Node.js 20 o posterior, sin dependencias ni red:

```sh
node control.mjs demo/descuadre.json
node control.mjs demo/incompleto.json
node control.mjs demo/correcto.json
node control.mjs --json demo/descuadre.json
node --test control.test.mjs
```

| Archivo | Qué ocurre | Salida |
| --- | --- | --- |
| `descuadre.json` | Las tres páginas suman 100; Norte +4, Sur −4. | 1 |
| `incompleto.json` | Falta la página 2, según la numeración declarada. Las otras suman 61 y no se evalúan las diferencias. | 1 |
| `correcto.json` | Coinciden los subtotales y el total general. | 0 |

Una entrada inválida devuelve 2 sin informe de éxito. Si solo quieres probar
las dos primeras muestras, espera su código 1; no indica un error de ejecución.

## Formato y límites

- `paginasEsperadas`: último número de página; la numeración es consecutiva
  desde 1. Una página enviada con cero filas no cuenta como ausente.
- `control`: total de unidades y subtotales esperados por grupo; deben sumar.
  Los controles deben venir de una fuente de confianza independiente.
- `paginas`: número y filas. Cada fila tiene `grupo` y `cantidad`: unidades
  enteras no negativas. La cantidad se suma; no se presume que una fila
  represente una unidad.
- Páginas repetidas, fuera de rango y desbordamientos son errores de entrada.
  Una página ausente se establece exclusivamente por la numeración declarada.
  Un grupo sin control no se trata como si tuviera un control de cero.

Las páginas reportadas indican dónde revisar las filas, no dónde se originó
un error. Incluso con todos los totales correctos podrían quedar errores de
fila que se compensen dentro del mismo grupo. Sin peticiones de red,
comprobación de filas contra una base de datos ni deducción de la causa.

Node.js permite usar el mismo módulo sin dependencias para importar el contrato
en las pruebas y ejecutar la CLI. Referencia conceptual para separar subtotales
y total general: [PostgreSQL, GROUPING SETS](https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-GROUPING-SETS).
No se ejecuta SQL ni se simula el motor.

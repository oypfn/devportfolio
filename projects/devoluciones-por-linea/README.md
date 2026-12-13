# Devoluciones por línea

Un cliente compró el mismo producto en dos líneas de un pedido. A pesar de que el
SKU tiene cinco unidades disponibles entre las dos, su primera línea solo
tiene una. Esta demo comprueba cada línea por separado y devuelve un plan local,
sin tocar inventario ni emitir reembolsos.

![Captura de la solicitud bloqueada: la línea L-01 pide dos unidades, pero solo le queda una.](media/demo.jpg)

## Probarlo

Requiere Python 3 para servir los archivos y un navegador moderno. Desde esta carpeta:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Abre <http://127.0.0.1:8000>. No hay dependencias ni instalación.

1. El ejemplo inicial pide dos unidades de L‑01 y dos de L‑02. Aunque comparten
   SKU, L‑01 solo admite una; el lote se bloquea completo y asigna cero.
2. Pulsa **Cargar ejemplo válido** para reducir la petición de L‑01 a una. Se
   asignan tres unidades en total: una de L‑01 y dos de L‑02. Quedan 0 y 2,
   respectivamente.
3. Edita las cantidades y pulsa **Simular lote**. Cada simulación parte del pedido
   original; los saldos mostrados son una previsión, no un registro persistente.

## Decisiones

- Se usa el identificador de línea, no el SKU, como clave. El saldo se calcula
  como unidades compradas menos unidades previamente devueltas.
- El motor acumula las solicitudes repetidas para una misma línea y comprueba el
  total antes de asignar nada. Los errores conservan el saldo de partida en todas
  las líneas. No hay asignaciones parciales si falla un lote.
- Las cantidades de origen son enteros seguros de JavaScript. La suma temporal
  usa `BigInt` para comparar el acumulado sin errores de precisión.
- El pedido es una muestra fija. No hay cuentas, base de datos, persistencia,
  precios, pasarela de pago ni API de devoluciones. Una implementación real
  tendría que volver a comprobar el saldo en el servidor al guardar una devolución.

## Pruebas

Con Node.js 18 o posterior:

```sh
node --test tests/*.test.mjs
```

Cubren el saldo exacto, el saldo agotado, SKU compartido, lote bloqueado, dos
peticiones para una misma línea, entradas inválidas y la suma en el límite seguro.

# Stockroom API

API REST para inventarios pequeños. Consulta el saldo por SKU, detecta productos con pocas existencias y conserva un historial de entradas y salidas con fecha UTC.

## Ejecutar

Requiere Python 3.11 o posterior. La API utiliza SQLite y la biblioteca estándar de Python.

```sh
python3 app.py --db stockroom.sqlite3 --port 8000
```

| Método | Ruta | Operación |
| --- | --- | --- |
| GET | `/health` | Comprobar acceso a la base de datos |
| GET | `/products` | Listar o filtrar por nombre, SKU y saldo máximo |
| POST | `/products` | Crear un producto con saldo cero |
| GET | `/products/{sku}` | Consultar un producto y su saldo |
| GET | `/products/{sku}/movements` | Consultar las entradas y salidas |
| POST | `/products/{sku}/movements` | Registrar un movimiento |

El [contrato OpenAPI](openapi.yaml) describe los parámetros, las respuestas y los esquemas JSON.

## Probar con curl

En una base nueva, crea un producto, añade 12 unidades y retira 2.

```sh
curl -sS http://127.0.0.1:8000/health
curl -sS -H 'Content-Type: application/json' \
  -d '{"sku":"BOX-01","name":"Cajas medianas"}' http://127.0.0.1:8000/products
curl -sS -H 'Content-Type: application/json' -H 'Idempotency-Key: entrada-001' \
  -d '{"delta":12}' http://127.0.0.1:8000/products/BOX-01/movements
curl -sS -H 'Content-Type: application/json' -H 'Idempotency-Key: salida-001' \
  -d '{"delta":-2}' http://127.0.0.1:8000/products/BOX-01/movements
curl -sS 'http://127.0.0.1:8000/products/BOX-01/movements?limit=10'
curl -sS 'http://127.0.0.1:8000/products?q=cajas&max_quantity=10'
```

El saldo esperado es **10**. Un movimiento nuevo devuelve `201`. Repetir una solicitud con la misma clave y el mismo `delta` devuelve el movimiento original con `200`. Cada clave es única dentro de su SKU. Reutilizar una clave con otro `delta` o intentar dejar el saldo por debajo de cero devuelve `409`.

## Consultas y datos

- Busca por subcadena literal mediante `q`. La comparación ignora mayúsculas ASCII.
- Usa `max_quantity` para incluir productos con un saldo igual o inferior al valor indicado.
- Activa la paginación con `limit` (1–200) u `offset` en ambas colecciones. Si envías solo `offset`, el límite es 50. Usa `pagination.next_offset` para continuar hasta que devuelva `null`.
- Las consultas sin paginación devuelven la colección completa. Si la colección cambia entre páginas, vuelve a empezar desde el primer resultado.
- El saldo y el historial se escriben en una transacción de SQLite. La migración conserva los productos y movimientos de la versión inicial.

El servidor escucha en `127.0.0.1` y está pensado para ejecución local. Si necesitas servirlo fuera de tu equipo, el servidor de desarrollo y la configuración actual requieren una capa de despliegue con autenticación.

## Pruebas

```sh
python3 -m unittest -v
```

Las pruebas cubren retiros concurrentes, reintentos, filtros, paginación y migración de una base anterior.

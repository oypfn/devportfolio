# Stockroom API

API REST para registrar productos y movimientos de almacén. Cada movimiento guarda la variación de existencias, el saldo resultante y la fecha UTC.

## Ejecutar

Requiere Python 3.11 o posterior. Usa SQLite y la biblioteca estándar.

```sh
python3 app.py --db stockroom.sqlite3 --port 8000
```

| Método | Ruta | Operación |
| --- | --- | --- |
| GET | `/products` | Listar productos y existencias |
| POST | `/products` | Crear un producto con saldo cero |
| GET | `/products/{sku}/movements` | Consultar el historial |
| POST | `/products/{sku}/movements` | Registrar una entrada o salida |

## Ejemplo

```sh
curl -H 'Content-Type: application/json' -d '{"sku":"BOX-01","name":"Cajas medianas"}' http://127.0.0.1:8000/products
curl -H 'Content-Type: application/json' -d '{"delta":12}' http://127.0.0.1:8000/products/BOX-01/movements
curl http://127.0.0.1:8000/products/BOX-01/movements
```

Un `delta` negativo representa una salida. Las operaciones que dejarían un saldo negativo devuelven `409 Conflict`. La actualización de existencias y el registro del movimiento comparten una transacción.

El servidor de desarrollo escucha en la interfaz local. La API está pensada para uso local y no incorpora autenticación.

## Pruebas

```sh
python3 -m unittest -v
```

# Recepción Delta

![Comparación de un pedido JSON y un recuento CSV mostrando cuatro estados por SKU](media/demo.jpg)

Conciliación de inventario entre el pedido esperado y el recuento recibido. Ambos documentos pueden tener formatos distintos. La app muestra qué referencias cambiaron, cuáles faltan, cuáles son nuevas y cuáles coinciden. No guarda documentos ni modifica inventario.

## Inicio rápido

Requiere Python 3.10+ y un navegador moderno. Sin dependencias externas.

```sh
python3 server.py
```

Abre <http://127.0.0.1:4175/>. La app carga un ejemplo sintético automáticamente; **Cargar ejemplo** lo restablece si editas los datos. Para comparar tus propios datos de ejemplo, selecciona el formato de cada documento, pega el texto y pulsa **Comparar inventario**. Usa `python3 server.py --port 8080` si 4175 está ocupado.

El ejemplo compara un pedido JSON con un recuento CSV:

| SKU | Pedido | Recibido | Δ | Estado |
| --- | ---: | ---: | ---: | --- |
| BOX-01 | 12 | 10 | -2 | Con cambio |
| LABEL-03 | 20 | — | — | No recibido |
| WRAP-04 | — | 5 | — | Nuevo |
| TAPE-02 | 6 | 6 | 0 | Sin cambio |

Una ausencia significa que el documento no incluye el SKU; no se confunde con una cantidad de cero. No se calcula un delta numérico cuando el SKU solo aparece en un documento. Si quieres reproducir un rechazo, añade una línea `box-01,3` al CSV del ejemplo y compara. El aviso apunta a la línea y no muestra un resultado parcial.

## Formatos

- **CSV**: cabecera exacta `sku,qty`; coma como delimitador.
- **JSON**: lista de objetos con campos exactos `sku` y `qty`, por ejemplo `[{"sku":"BOX-01","qty":12}]`.
- **XML**: raíz `<snapshot>` y elementos `<item sku="BOX-01" qty="12"/>`; sin DTD, comentarios ni CDATA.

Se recortan espacios externos y se normaliza el SKU a mayúsculas. Se aceptan de 1 a 32 caracteres: el primero es alfanumérico ASCII; después se admiten también guion y guion bajo. Los duplicados tras normalizar se rechazan. La cantidad es un entero entre 0 y 999 999; en JSON debe ser un número, no una cadena. Cada documento admite hasta 500 referencias y 32 000 caracteres. Una lista JSON vacía, un CSV solo con cabecera o un `<snapshot/>` representan un documento vacío válido.

## Arquitectura y pruebas

El navegador llama a un servidor HTTP en loopback. `GET /api/demo` devuelve dos documentos de muestra. `POST /api/compare` acepta `{"esperado":{"format":"json","text":"[...]"},"recibido":{"format":"csv","text":"..."}}`; devuelve el resumen y las filas, o HTTP 422 con errores por documento. No hay red externa, conexión a una base de datos ni escritura de existencias.

```sh
python3 -m unittest discover -s tests -v
```

Las pruebas cubren equivalencia entre formatos, ceros frente a ausencias, cantidades no válidas, duplicados, límites, archivos mal formados y el paso por los puntos de entrada HTTP. La app es una demo local de lectura, no una herramienta de producción o de auditoría.

# Ejemplos bajo contrato

Un ejemplo de documentación puede mostrar `"cantidad": "2"` cuando el contrato promete un número entero. Este pequeño CLI revisa **los ejemplos con nombre de una respuesta JSON concreta** y apunta a la propiedad que no cuadra. No levanta un servidor ni hace peticiones de red.

![Salida comprobada: antes, dos ejemplos compatibles y uno incompatible; después, tres compatibles.](media/demo.jpg)

## Prueba rápida

Con Node.js 24, sin instalar dependencias, desde este directorio:

```bash
node revisar.mjs demo/con-error.json GET /lotes 200
node revisar.mjs demo/corregido.json GET /lotes 200
node --test revisar.test.mjs
```

La primera ejecución señala `/lineas/1/cantidad` y termina con **1**: dos ejemplos encajan y uno no. La segunda cambia solo `"2"` por `2` y termina con **0**: los tres encajan. Un archivo ilegible, una selección no disponible o una regla no implementada devuelve **2**, no un falso resultado verde. Añade `--json` antes del nombre del archivo para obtener el informe estructurado con el mismo código de salida.

## Alcance del comprobador

- Lee un documento JSON OpenAPI 3.1.x; selecciona una ruta exacta, un método, un código HTTP concreto y el contenido `application/json` del objeto de respuesta.
- Lee ejemplos con nombre en `examples.*.value`, incrustados en ese contenido. No recorre el resto de la API. El informe ordena por nombre de ejemplo y usa JSON Pointer (índices empezando en cero, `~1` para barra y `~0` para tilde). La cadena vacía indica la raíz.
- Admite esquema en línea con un único tipo por nodo: objetos con `properties`, `required` y `additionalProperties` booleano; listas con `items`; texto, booleano, número finito, entero seguro de JavaScript o null. La profundidad del esquema se limita a 24; el documento debe poder representarse en JSON de JavaScript.
- No admite YAML, referencias, ejemplos remotos, validación de formatos, uniones ni otros tipos de medio. No es un validador completo de OpenAPI/JSON Schema, ni prueba la respuesta de una API en ejecución.

**Por qué Node.js:** lee JSON de forma nativa y permite probar tanto la lógica como el código de salida con su propio ejecutor, sin añadir dependencias.

Referencias: [OpenAPI 3.1.1: objeto Media Type](https://spec.openapis.org/oas/v3.1.1.html#media-type-object), [JSON Pointer, RFC 6901](https://www.rfc-editor.org/rfc/rfc6901.html#section-3).

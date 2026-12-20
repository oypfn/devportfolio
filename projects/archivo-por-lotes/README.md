# Archivo por lotes

Una lista paginada de inventario para practicar un problema concreto: archivar las filas marcadas sin olvidar las que ya no se ven al cambiar el filtro o la página. Incluye siete artículos ficticios y no usa navegador de automatización, biblioteca externa, base de datos ni servicio remoto.

![Demostración medida: una fila a la vista, dos fuera y una revisión antigua rechazada sin archivar](media/demo.jpg)

## Probarlo

Requiere Node.js 22 o superior. Las pruebas se ejecutaron con Node.js 24.

```sh
node servidor.mjs
# Abre http://127.0.0.1:8000/
```

1. Pulsa **Marcar esta página**: quedan tres artículos marcados.
2. Aplica **Etiquetado**. Queda una marca en pantalla y dos fuera de la página.
3. Pulsa **Revisar selección**: la lista muestra los tres artículos, incluidos los dos que el filtro ocultó.
4. Archiva el lote o vuelve sin cambios. Tras archivar puedes deshacer el último lote.

Para comprobar una revisión desactualizada, abre la revisión en una pestaña aparte, agrega otra marca desde el inventario y confirma en la primera pestaña. La petición antigua recibe **409**, sin archivar. Después de cada modificación aceptada, el servidor redirige con **303** a una lectura nueva en vez de devolver el resultado directamente al formulario POST.

```sh
node --test servidor.test.mjs
node demo.mjs
```

`demo.mjs` ejecuta la misma secuencia contra un servidor local temporal y devuelve el resumen JSON a partir del HTML de las respuestas. El resultado exacto del ejemplo está en `demo-esperado.json`.

## Alcance

Es una práctica de interfaz y servidor, no un sistema de almacén. El estado vive en memoria, las pestañas de la misma instancia lo comparten y un reinicio lo borra. La selección por página no selecciona el filtro completo. Se puede deshacer únicamente el último lote. No hay cuentas ni aislamiento multiusuario; el servidor escucha solo en 127.0.0.1. Los formularios y los botones funcionan sin JavaScript en el navegador; no se presenta una auditoría de accesibilidad ni de seguridad.

Referencias: [form submission en HTML](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#constructing-the-entry-list) y [303 See Other en RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html#name-303-see-other).

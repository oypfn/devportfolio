# Páginas sin perder el filtro

Un catálogo local de nueve artículos sintéticos que usa su URL como estado de navegación: un enlace devuelve la categoría y la página aunque se abra de nuevo. Cambiar de categoría vuelve a la primera página; Atrás y Adelante restauran la vista sin insertar entradas nuevas.

![Resultado de las pruebas: tecnología en página 2, libros en página 1 y restauración al volver atrás; una sola llamada pushState](media/demo.jpg)

La imagen representa resultados del controlador real ejecutado con una simulación mínima de DOM e historial. No es una captura del navegador.

## Uso

Desde esta carpeta, arranca un servidor estático local (solo escucha en la interfaz local):

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Abre [el catálogo de demostración](http://127.0.0.1:8000/?ref=mail&categoria=tecnologia&pagina=2#lista).

1. El enlace muestra Monitor y Cable USB, página 2 de 2.
2. Cambia a Libros: ahora muestra Atlas y Guía de SQL en la página 1 de 2.
3. Pulsa Atrás del navegador; comprueba la categoría, las filas y el enlace anterior.
4. Pulsa Adelante; comprueba que vuelve a Libros.
5. Recarga: se reconstruye la vista a partir del enlace.

## Contrato de la URL

- Solo se gestionan `categoria` y `pagina`. Categorías desconocidas y páginas inválidas se convierten en sus valores predeterminados.
- Una página válida fuera del rango se limita a la última; se exige un entero positivo y seguro en base diez, sin ceros iniciales.
- Si una clave propia está repetida, se toma la primera aparición y se eliminan las repeticiones cuando se escribe la URL.
- Los valores predeterminados no se escriben. Otros parámetros, incluidos repetidos, y el fragmento se conservan; su representación porcentual puede normalizarse por URLSearchParams. No es una herramienta para enlaces firmados ni para preservar bytes exactos.
- El inicio normaliza mediante replaceState si hace falta. Los cambios reales usan pushState. Repetir un estado no crea una entrada. Popstate restaura desde location y no escribe el historial. No se usa un enrutador ni almacenamiento externo.
- Dataset fijo, dos resultados por página. No hay servidor de búsqueda ni cambios concurrentes, ni carga de información personal.

## Pruebas

Node.js (sin dependencias):

```bash
node --test estado.test.cjs interfaz.test.cjs
DEMO_URL=1 node --test interfaz.test.cjs
```

12 pruebas del modelo y 7 pruebas de interacción. El segundo archivo lee el HTML y ejecuta los scripts declarados mediante Node VM y una simulación mínima de DOM/historial. Comprueba carga directa, cambio de filtro, límites, Atrás/Adelante, ausencia de entradas duplicadas y restauración sin escrituras. No simula el motor de renderizado, foco real, compatibilidad del navegador o tecnología de asistencia.

La URL almacena un filtro y un número de página; no resuelve el desplazamiento de registros de una paginación con datos cambiantes.

## Fundamento técnico

- [WHATWG URL, URLSearchParams](https://url.spec.whatwg.org/#interface-urlsearchparams)
- [WHATWG HTML, History](https://html.spec.whatwg.org/multipage/nav-history-apis.html#the-history-interface)

JavaScript ofrece ambas APIs nativas. La lógica de estado es independiente de los elementos de la página, lo que permite probar la serialización sin instalar un framework.

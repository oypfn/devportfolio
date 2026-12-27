# Borrador sin perder cambios

Pequeño editor local de registros ficticios. El estado pendiente se deriva de la comparación del borrador con los valores guardados, no del número de eventos de edición.

![Resultado de una prueba de navegación con DOM simulado: al intentar abrir el registro B se conserva Mesa XL como borrador frente a Mesa de trabajo; cancelar cierra el aviso, guardar cambia la referencia a Mesa XL y volver al registro A conserva Mesa XL en memoria.](media/demo.jpg)

## Probar

Abre `index.html` en un navegador moderno o ejecuta `python -m http.server 8000` en esta carpeta y abre http://localhost:8000. No hay dependencias externas.

1. Cambia el título de A a Mesa XL.
2. Pulsa Registro B. La referencia guardada permanece Mesa de trabajo; el formulario se bloquea y muestra dos opciones explícitas.
3. Pulsa Seguir editando. El título del borrador permanece Mesa XL.
4. Guarda en memoria. La referencia ahora coincide con el borrador.
5. Abre B y vuelve a A. El título guardado permanece Mesa XL.
6. Cambia la nota, intenta abrir B y esta vez pulsa Descartar y abrir. Al volver a A, la nota recupera su referencia.

El programa no confirma el cierre de pestaña, no sincroniza pestañas ni guarda datos tras recargar; la referencia vive solo en la memoria del documento. Los títulos en blanco y los valores fuera de los límites se rechazan. El cálculo usa comparación exacta de cadenas y límites en unidades UTF-16 (40/120).

## Pruebas

Con Node.js 24:

```sh
node --test estado.test.cjs interfaz.test.cjs
DEMO=1 node --test interfaz.test.cjs
```

13 pruebas de estado y 5 de interfaz, ejecutando los scripts declarados en HTML mediante una VM y un DOM mínimo simulado. La imagen es un gráfico a partir de los datos devueltos en la prueba de interacción; no es una captura de navegador. No se verificaron renderizado, foco real, teclado ni tecnología de asistencia.

Archivos: `estado.js` contiene las transiciones; `interfaz.js` registra los controladores y actualiza la vista; `index.html` y `estilo.css` son la interfaz.

Referencia de eventos de entrada: [HTML Standard — Common event behaviors](https://html.spec.whatwg.org/multipage/input.html#common-input-element-events). La elección de comparar una copia guardada con un borrador es propia de esta demostración.

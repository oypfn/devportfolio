# Responsive Overflow QA

Una página que se desplaza entera hacia el lado y una tabla que se desplaza dentro de sí misma no son el mismo fallo. Este laboratorio mide las dos cosas por separado en un ejemplo de inventario.

## Probarlo

Sirve esta carpeta por HTTP, sin instalar dependencias del proyecto:

```sh
python3 -m http.server 8000
```

Abre <http://localhost:8000>. Compara las versiones **Antes** y **Corregido** a **320, 390 y 768 px**. Pulsa una anchura para inspeccionarla y usa los botones de versión para ver la barra de filtros. Con **Descargar informe** puedes guardar las mediciones en JSON.

## Qué mide

La aplicación abre seis iframes del mismo origen con las dos versiones del inventario y los tres anchos. Comprueba que cada iframe tenga el ancho nominal solicitado. Calcula el desborde de página a partir del ancho desplazable del documento y su ancho visible; si la barra vertical resta espacio, se mide el espacio que queda. Mide el scroll local por separado, con el ancho desplazable y visible del contenedor de su tabla. Para la demo, inspecciona el borde derecho/izquierdo de una barra de filtros marcada como candidata.

En la versión inicial la barra tiene un ancho mínimo fijo. En la corrección, puede envolver sus controles y no exige ese ancho. La tabla conserva el scroll local cuando no cabe. La escala de la vista previa no cambia el ancho con el que se hicieron las mediciones.


## Resultado del inventario de muestra

| Vista | Desborde de página (antes) | Desborde de página (corregido) | Scroll interno de tabla (ambos) |
| --- | ---: | ---: | ---: |
| 320 px | 252 px | 0 px | 346 px |
| 390 px | 182 px | 0 px | 276 px |
| 768 px | 0 px | 0 px | 0 px |

Mediciones observadas en Chromium. Las capturas son de la propia aplicación.

[Versión inicial a 390 px](./media/antes-390.jpg) · [Versión corregida a 390 px](./media/corregido-390.jpg)

![Captura de la versión inicial: la barra de filtros cruza el borde a 390 px y la tabla conserva su propio desplazamiento.](./media/antes-390.jpg)

## Pruebas y alcance

```sh
node --test
```

Las pruebas cubren cálculos, validación de dimensiones, separación del scroll local y la estructura de la maqueta. Con el servidor encendido, abre también [la prueba de navegador](./browser-check/): vuelve a medir las seis vistas con CSS real, desplaza la tabla para comprobar que la página no se mueve y prueba los controles del comparador. Los datos del inventario son sintéticos. La herramienta no carga otras páginas, no intenta localizar cualquier posible causa ni sustituye una revisión de diseño responsive o accesibilidad.

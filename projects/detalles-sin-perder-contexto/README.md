# Detalles sin perder contexto

Una tabla de pedidos ficticios con controles nativos para mostrar u ocultar sus detalles. El filtro oculta tanto la fila como su detalle asociado. Cada pedido conserva su propia intención de apertura en memoria, pero solo se muestra expandido cuando es visible; volver a «Todos» restaura los detalles elegidos. La interfaz actualiza `aria-expanded` y la propiedad `hidden` conjuntamente sin reemplazar los botones.

![Resultado de abrir P-101, filtrarlo y recuperar su detalle](media/demo.jpg)

## Probarlo

Abre `index.html` directamente en un navegador moderno o sirve esta carpeta localmente con `python3 -m http.server 8000` y visita http://localhost:8000.

1. Abre «Detalles P-101»: aparece su información sin abrir otros pedidos.
2. Cambia el filtro a «Enviados»: desaparecen P-101 y su detalle. La única fila visible es P-102.
3. Vuelve a «Todos»: P-101 recupera el detalle abierto.
4. Activa de nuevo el botón para cerrarlo.

Cada botón es un `button` nativo, con nombre contextual, referencia `aria-controls` y atributo `aria-expanded` según visibilidad efectiva. Cuando un pedido está oculto por el filtro, su botón queda oculto y no se conserva un estado expandido visible. No se vuelve a crear la tabla al actualizarla.

## Tests

Con Node.js 20+ (sin dependencias):

```sh
node --test estado.test.cjs interfaz.test.cjs
DEMO=1 node --test interfaz.test.cjs
```

11 pruebas para el modelo y 7 para el controlador. Las segundas ejecutan los scripts declarados en el HTML en un DOM mínimo simulado; verifican propiedades, eventos y nombres de controles, no comportamiento completo del navegador. La imagen visualiza los estados medidos en esa ejecución. No se verificaron teclado real, lector de pantalla, diseño en navegador ni cumplimiento WCAG. No hay servidor de pedidos, persistencia tras recargar ni datos reales.

## Referencia técnica

[W3C APG — Disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/), patrón para revelar contenido con un botón y su estado `aria-expanded`. El estado por identificador permite separar la intención de apertura del filtro visible sin introducir dependencias.

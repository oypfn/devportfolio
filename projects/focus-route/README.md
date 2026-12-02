# Focus Route

Un laboratorio interactivo para ver una diferencia que normalmente queda oculta: dos formularios pueden tener el mismo aspecto y recorrer sus controles en un orden distinto con el teclado.

![Diagrama del caso: dos formularios en paralelo muestran que Tab lleva a Revisar antes que a Envío en el formulario de la izquierda.](./screenshots/focus-route-diagram.png)

![Captura del navegador: el paso dos marca Revisar pedido antes de Envío; el formulario corregido mantiene el orden visual.](./screenshots/focus-route.jpg)

## Probarlo

Requiere un navegador actual y Python 3 (o cualquier servidor de archivos estáticos). No requiere instalar dependencias del proyecto.

```sh
python3 -m http.server 8000
```

Abre <http://localhost:8000>. Compara las secuencias **Antes** y **Después**. Puedes avanzar paso a paso, reproducir la ruta sin mover el foco real o entrar en la maqueta con **Probar con Tab** y navegar con `Tab` y `Mayús + Tab`. La reproducción se puede detener con `Esc`. **Copiar informe** copia la observación y su solución; si el navegador no concede acceso al portapapeles, muestra el texto para copiarlo manualmente.

## El caso

- El orden visual siempre es Contacto → Envío → Revisar pedido → Confirmar.
- En la primera maqueta, CSS Grid muestra Envío antes de Revisar pedido, aunque la fuente HTML los coloca en orden inverso.
- La segunda maqueta corrige la fuente en lugar de añadir valores positivos de `tabindex`.
- El resaltado de la reproducción no atrapa el foco. La navegación real usa los botones nativos del navegador.

Referencia: [W3C: Understanding Success Criterion 2.4.3: Focus Order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html).

## Pruebas

Con Node.js 20 o posterior:

```sh
node --test
```

Las pruebas cubren la comparación, los límites del recorrido, el informe y el orden real de los controles en las maquetas. El laboratorio explica un único caso controlado: no ejecuta HTML externo, analiza otras páginas ni certifica conformidad con WCAG. El formulario es una maqueta; no se transfieren datos y no efectúa compras.

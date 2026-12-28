# Orden sin arrastrar

Una lista local de prioridades que se puede reordenar con controles de un solo clic, sin gestos de arrastre. Las tres tareas son ficticias.

![Resultado de las pruebas: Resolver incidencia pasa de la tercera a la primera posición; Subir se desactiva y el controlador solicita el foco en Bajar. Gráfico de datos del DOM simulado.](media/demo.jpg)

## Ejecutar

No requiere dependencias. Desde esta carpeta:

```sh
python3 -m http.server 8000
```

Abre `http://localhost:8000`. Pulsa **Subir** dos veces junto a «Resolver incidencia». El orden pasa de catálogo → pedidos → incidencia a incidencia → catálogo → pedidos. Subir queda deshabilitado para esa tarea; la lógica solicita el foco en su botón Bajar y muestra el mensaje de posición. «Restaurar orden inicial» recupera las tres prioridades.

## Comprobar

Con Node.js 20 o posterior:

```sh
node --test orden.test.cjs interfaz.test.cjs
DEMO=1 node --test interfaz.test.cjs
```

- El modelo intercambia posiciones vecinas por identificador estable, preserva los objetos y no muta la lista original. Rechaza pasos inválidos; los límites y los identificadores ausentes no cambian el orden.
- La interfaz utiliza botones HTML nativos, etiquetas contextualizadas, límites deshabilitados y una región `role="status"`. Al reconstruir la lista solicita el foco en el mismo control de la tarea, o en el control contrario si llega al límite.
- Las siete pruebas de interfaz ejecutan los scripts declarados en el HTML en un contexto VM con un DOM mínimo que registra orden, estado, etiquetas y llamadas a foco; no emula todo un navegador. Las once pruebas del modelo son independientes. El gráfico se generó a partir de los estados obtenidos de esa ejecución.

## Alcance

Lista fija en memoria; no hay servidor de datos, persistencia, arrastrar y soltar ni conformidad WCAG certificada. No se verificó la disposición visual, teclado ni lectores de pantalla en navegador real. El comportamiento del foco se comprueba en el DOM simulado, no con tecnología asistiva.

Motivación: W3C explica alternativas de puntero a [movimientos de arrastre (2.5.7)](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) y el papel de los [mensajes de estado (4.1.3)](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).

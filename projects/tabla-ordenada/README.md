# Tabla ordenada

Una pequeña tabla de inventario muestra por qué ordenar números como texto produce un orden engañoso. Es una demostración local, con cinco filas ficticias, sin dependencias de ejecución ni almacenamiento externo.

![Resultado de prueba de interfaz: ordenación de unidades ascendente](media/demo.jpg)

## Ejecutar

Abre `index.html` en un navegador; no se necesita servidor. Pulsa **Unidades** dos veces para alternar ascendente/descendente. Pulsa **Producto** o **Código** para cambiar la columna; la primera pulsación de una nueva columna ordena de forma ascendente.

## Qué comprueba

- Comparar texto: 10, 100, 2, 2, 20.
- Comparar números: 2, 2, 10, 20, 100.
- Mantener la posición relativa de los dos registros de 2 unidades, incluso al invertir el sentido.
- Actualizar las filas, los iconos, el mensaje de estado y el atributo `aria-sort` solo en la columna activa.
- Rechazar cantidades negativas, fraccionarias, no numéricas o fuera del rango de enteros seguros de JavaScript. Validar la columna y el sentido.

El criterio secundario es el índice de la fila en el conjunto original: no se invierte con el sentido de ordenación. Para texto y códigos se usa `Intl.Collator('es', {sensitivity:'base', numeric:true})`. El orden inicial no modifica el conjunto de partida.

## Pruebas

Con Node.js 24 (sin instalar módulos):

```sh
node --test orden.test.cjs interfaz.test.cjs
TABLA_DEMO=1 node --test interfaz.test.cjs
```

Diez pruebas del modelo y cinco de la interfaz, ejecutando los scripts declarados en HTML mediante una representación mínima del DOM. El gráfico se compone a partir de la salida real de la prueba de interfaz; no es una captura del navegador. Se usan botones nativos, tabla semántica y un indicador de estado, siguiendo el patrón de [W3C APG para tablas ordenables](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/). La interacción en navegador con teclado, tecnología de asistencia y compatibilidad cruzada no se ha verificado. Esto no es una auditoría de accesibilidad ni un sistema de inventario real.

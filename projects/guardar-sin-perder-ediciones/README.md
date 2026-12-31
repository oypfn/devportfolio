# Guardar sin perder ediciones

Un laboratorio frontend sobre guardar mientras el usuario sigue editando. La respuesta a una petición anterior confirma exactamente el valor enviado, no el valor que casualmente tiene el formulario al llegar la respuesta. A diferencia de un borrador al cambiar de registro o de descartar resultados de búsqueda, aquí no se descarta una respuesta válida: se actualiza únicamente la referencia confirmada.

![Resultados medidos de una secuencia de guardado](media/demo.jpg)

## Arranque
Abre `index.html` en un navegador moderno. No necesita instalación ni dependencias. El ejemplo funciona en memoria; los botones de respuesta simulan un contrato local, sin peticiones HTTP ni escritura a disco.

1. Edita «Mesa» a «Mesa XL» y pulsa Enviar guardado.
2. Antes de confirmar, cambia a «Mesa XXL».
3. Confirma la petición. El valor confirmado es «Mesa XL», pero «Mesa XXL» sigue en el formulario y queda marcado como sin guardar.
4. Envía y confirma de nuevo. Ahora ambos valores coinciden y no hay cambios pendientes.
5. Prueba también Fallar petición: el valor confirmado conserva su referencia y el dato actual queda disponible para un nuevo intento si difiere.

## Modelo
- `actual` y `guardado` son textos; el indicador compara ambos valores.
- Una petición captura una copia del valor y un ID monotónico. Solo se permite una petición en curso; la entrada permanece editable.
- Una respuesta de éxito para ese ID actualiza `guardado` a la copia enviada y no altera `actual`. Un fallo no cambia la referencia. IDs desconocidos, duplicados o respuestas con resultado no booleano se ignoran.
- El indicador puede estar limpio durante una petición pendiente si se vuelve al valor anteriormente confirmado. Al terminar la petición, se recalcula a partir del valor que realmente confirma el contrato de esta demo.
- La simulación supone que una respuesta positiva confirma la persistencia exacta del valor enviado; un resultado negativo no la confirma. No implementa cancelaciones, concurrencia de clientes, recuperación de resultados inciertos, IDs persistentes, validación de servidor ni reintentos automáticos. Una API real debe definir su contrato (por ejemplo, qué se pudo haber aplicado ante un fallo de transporte); no basta con cualquier respuesta HTTP 2xx.

## Pruebas y demo
```sh
node --test estado.test.cjs interfaz.test.cjs
DEMO=1 node --test estado.test.cjs interfaz.test.cjs
```

23 pruebas: 17 de modelo y 6 del controlador. El segundo comando imprime la secuencia medida al ejercitar los scripts referenciados por el HTML en un DOM mínimo simulado; la imagen representa esa salida real, no una captura del navegador. Se comprueba captura del valor, edición durante el guardado, fallo, reintento, respuestas antiguas, duplicadas y limpieza tras la confirmación posterior. No es una comprobación de accesibilidad en navegador, rendimiento o integración HTTP.

Referencia conceptual: [Fetch Standard: statuses](https://fetch.spec.whatwg.org/#statuses). Una integración HTTP debe distinguir el rango de estado de éxito del resultado confirmado por el contrato de aplicación.

Pregunta de entrevista: ¿qué referencia usarías para calcular los cambios pendientes cuando llega una respuesta de guardado después de otra edición?

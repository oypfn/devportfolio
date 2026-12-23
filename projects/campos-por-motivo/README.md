# Campos por motivo

Vista previa de una solicitud de soporte que cambia según el motivo. Pedir una copia requiere un correo; corregir la referencia necesita una referencia nueva. El número de pedido es común a ambos.

## Probar la demo

Abre `index.html` en un navegador de escritorio o móvil. No requiere instalar nada.

1. Deja **Pedir una copia** y pulsa **Ver datos de la solicitud**. El JSON contiene `pedido`, `motivo` y `correo`.
2. Elige **Corregir una referencia**. El correo se borra, se desactiva y ya no aparece; el pedido `P-1042` permanece. La vista previa anterior se invalida.
3. Pulsa el botón sin escribir la referencia: no se genera JSON y el foco va al campo pendiente.
4. Escribe `REF-B17` y vuelve a pulsar. El JSON contiene `referencia` en lugar de `correo`. Si vuelves al motivo inicial, el correo no reaparece.

![Comparación de las dos vistas previas medidas, con el mismo pedido y campos específicos distintos.](media/demo.jpg)

## Decisión técnica

La interfaz desactiva el campo inactivo, además de ocultarlo y borrarlo. `FormData` excluye controles desactivados, según el estándar [HTML: constructing the entry list](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#constructing-the-entry-list). Aun así, el modelo construye cada objeto con propiedades explícitas en lugar de copiar todo lo recibido. La prueba le entrega un correo residual y comprueba que no llega al JSON de corrección.

Es una demo local; no hay envío, persistencia, comprobación de cuenta, validación completa de correo ni garantías de servidor. Si se quisiera enviar la solicitud, el servidor tendría que validar el mismo contrato independientemente.

## Pruebas

Con Node.js 24:

```sh
node --test campos.test.cjs interfaz.test.cjs
CAMPOS_DEMO=1 node --test interfaz.test.cjs
```

Las pruebas de interfaz ejecutan los scripts reales declarados en HTML mediante un DOM mínimo: comprueban cambios de motivo, borrado del dato anterior, constructor de la vista previa y foco de error. No son pruebas en el motor del navegador ni con lector de pantalla. El gráfico compara los JSON devueltos en la prueba de interfaz, no es una captura de la página.

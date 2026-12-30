# Deshacer sin borrar cambios posteriores

Una interfaz pequeña para explorar un error habitual: si se recupera una copia de toda la lista al deshacer el archivo de una sola tarea, también pueden desaparecer otras acciones posteriores.

![Resultado de las pruebas: T-01 vuelve a activa, T-02 conserva su archivo y T-03 sigue activa](media/demo.jpg)

## Probar

Abre `index.html` en un navegador moderno o sirve esta carpeta mediante `python -m http.server 8000` y visita `http://localhost:8000`. No requiere dependencias de JavaScript, conexión a servicios ni cuentas.

1. Archiva T-01.
2. Archiva T-02.
3. Pulsa **Deshacer T-01**.

T-01 vuelve a activa, pero T-02 sigue archivada y conserva su propio botón de deshacer. T-03 no cambia. Ahora restaura T-02 manualmente y archívala de nuevo: su nueva revisión reemplaza el token anterior.

## Decisión de diseño

`estado.js` contiene una transición pura por ID y revisión. Archivar asigna la revisión de esa tarea como token. Deshacer solo acepta el par de ID y revisión vigente del archivo actual. No recupera una instantánea completa ni recorre un historial global. Una restauración explícita o un deshacer exitoso invalidan el token, y un nuevo archivo genera una revisión distinta. Los números de revisión son locales a cada tarea: el token por sí solo no identifica globalmente una acción. Las operaciones sin efecto no incrementan la revisión.

`interfaz.js` conserva los nodos de botón, actualiza sus etiquetas y disponibilidad, y muestra un mensaje del resultado. El ejemplo utiliza botones HTML nativos y un estado textual identificado mediante `role="status"`, inspirado en la [explicación W3C de los mensajes de estado](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html). No se ha certificado su accesibilidad.

## Pruebas

Con Node.js 24:

```sh
node --test estado.test.cjs interfaz.test.cjs
DEMO=1 node --test estado.test.cjs interfaz.test.cjs
```

19 pruebas automatizadas: 12 del modelo y 7 del controlador usando un DOM mínimo simulado. Las pruebas ejecutan los scripts declarados en el HTML y comprueban archivo selectivo, operaciones independientes, tokens caducados, doble operación, recuento y mensajes. La imagen representa tres estados obtenidos de la ejecución, no una captura del navegador.

## Límites

Datos ficticios, tres tareas fijas y una sola revisión de archivo vigente por tarea. Todo vive en memoria y se reinicia al recargar. No se simulan red, usuarios concurrentes, restauración de borrados reales ni persistencia. El modelo ilustra revisiones locales, no una garantía de control de concurrencia o autorización de servidor. No se han verificado el renderizado real ni el comportamiento de teclado o lector de pantalla.

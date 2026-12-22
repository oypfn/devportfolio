# Cupos sin pasarse

Un simulador local para repartir el stock de un artículo entre web y tienda sin
usar unidades de una reserva fija. No necesita cuenta, dependencias externas
ni servidor de inventario.

## Abrir la demo

Abre **index.html** en un navegador de escritorio o móvil. La demo empieza con
24 unidades físicas; 4 se guardan en reserva, 8 se asignan a web, 6 a tienda
y quedan 6 sin asignar.

1. Pulsa **Cargar propuesta 14 + 8**, luego **Aplicar reparto**. Cada cupo por
   separado cabría en las 20 unidades repartibles, pero juntos piden 22.
   El aviso muestra el exceso de 2 y los cupos confirmados siguen en 8 y 6.
2. Cambia el cupo web a **12** y aplica de nuevo. El reparto 12 + 8 se acepta;
   quedan 0 sin asignar y la reserva sigue en 4.
3. Introduce 0 y 20. Aunque el saldo anterior sea cero, se acepta: se
   sustituyen ambos cupos en un solo cambio, no se suman nuevas unidades.

Solo se aceptan cantidades enteras no negativas de hasta cinco dígitos. Los
intentos inválidos no alteran lo confirmado. El resumen de estado utiliza
role="status" y el foco solo pasa a un campo si su cantidad no es válida.
La barra es un apoyo visual: los valores también aparecen como texto.

## Pruebas

Con Node.js 20 o posterior:

    node --test reparto.test.cjs interfaz.test.cjs

Las pruebas cubren rechazo conjunto, saldo cero, reasignación con saldo cero,
reenvíos, entradas inválidas y estados iniciales imposibles. Las pruebas de
interfaz ejecutan los scripts de la página contra una maqueta mínima del DOM;
no sustituyen pruebas en un navegador o con tecnología de asistencia.

## Alcance

Un SKU de ejemplo, dos cupos y una reserva fija. No guarda datos al cerrar ni
coordina usuarios, almacenes o sesiones. Un sistema real tendría que validar
los cambios en su propia fuente de datos.

Referencia de interfaz: [WCAG 2.2, mensajes de estado](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
Se usa como guía del aviso; no equivale a una auditoría de conformidad ni a una
prueba con lector de pantalla.

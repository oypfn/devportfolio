# Corte de expedición

![Simulador con expedición el viernes a las 15:59 y el martes en el corte de las 16:00](media/demo.jpg)

Calculadora local para decidir qué fecha de **salida**, no de entrega, corresponde a un pedido con una regla de almacén. Compara un minuto antes del límite y el minuto exacto del corte, y explica qué días salta el pedido simulado.

## Probarlo

    python3 -m http.server 4174 --bind 127.0.0.1

Abre http://localhost:4174 desde la carpeta del proyecto. No se necesitan credenciales, paquetes ni servicios externos. La demo y los resultados se calculan en el navegador; los datos no se envían a ningún servicio.

**Ejemplo inicial:** viernes 10 de abril de 2026, corte a las 16:00, cierre ficticio el lunes 13.

| Hora del pedido | Fecha de salida | Motivo |
| --- | --- | --- |
| 15:59 | Viernes 10 de abril | Antes del corte en un día hábil |
| 16:00 | Martes 14 de abril | Corte alcanzado, fin de semana y cierre del lunes |

Cambia la hora del pedido a 15:59 y pulsa **Calcular salida**: el calendario pasa a tener solo un día de expedición. Quita el cierre de ejemplo y prueba de nuevo a 16:00: la salida pasa al lunes 13. Una fecha inexistente como 2026-04-31 en la lista de cierres genera un error, no una previsión.

## Regla y alcance

- Lunes a viernes son hábiles salvo que estén añadidos como cierres. Un pedido solo sale el mismo día si llega **antes** del corte y el almacén está abierto. Al alcanzarlo, busca el siguiente hábil.
- Las horas de entrada ya son locales de **Europe/Madrid** y se comparan como minutos del reloj. UTC solo sirve como base estable del cálculo de fechas civiles: no convierte la hora del pedido ni resuelve un instante ambiguo. Los días naturales no son intervalos de 24 horas transcurridas en el reloj local.
- Acepta fechas de entrada entre 2000 y 2099, horas HH:MM y hasta 30 cierres únicos, un día por línea. Un fin de semana incluido además como cierre se cuenta una sola vez. No incluye festivos oficiales ni datos de transportistas.
- dispatch.mjs concentra las reglas; app.mjs conecta el formulario con el motor, la comparación y el calendario.

## Pruebas

Con Node.js 20 o posterior:

    node --test tests/dispatch.test.mjs

Casos: corte exacto y personalizado, fin de semana, cierres consecutivos, fin de año, bisiesto, fin de semana de cambio horario, corte a medianoche, entradas inválidas y límites de la lista.

# Cita con margen

Una cita de 30 minutos no siempre ocupa 30 minutos. Este ejemplo de taller busca la primera hora a la que pueden coincidir un técnico y una cabina. El técnico solo está ocupado durante la cita; la cabina también queda reservada mientras se prepara y se limpia.

![La cita aparente de las 10:05 no deja sitio para limpiar. La primera que sí encaja es a las 11:00, con la cabina reservada de 10:50 a 11:40.](media/demo.jpg)

## Pruébalo en local

Python 3.10 o posterior; no hay paquetes externos.

```sh
python3 citas.py agenda.json --sin-margen
python3 citas.py agenda.json
python3 citas.py agenda.json --json
python3 -m unittest discover -s tests -v
```

| Caso | Primera cita | Ocupación de cabina |
| --- | --- | --- |
| Sin preparar ni limpiar | 10:05–10:35 | 10:05–10:35 |
| Con 10 min antes y 10 min después | 11:00–11:30 | 10:50–11:40 |

El técnico no está disponible hasta las 10:05. La cabina está ocupada de 10:35 a 10:50; la cita de las 10:05 acaba justo al empezar ese bloqueo. Cabe por sí sola, pero la limpieza que la sigue no cabe.

## Formato y límites

Edita `agenda.json`. `apertura` es la franja común del taller. `tecnico` y `cabina` son listas de tramos ocupados, como `[["10:35","10:50"]]`; pueden estar vacías o solaparse. `duracion`, `preparacion`, `limpieza` y `paso` son minutos enteros. Los inicios se prueban por orden en una rejilla de `paso` minutos a partir de las 00:00. Se acepta `24:00` como final del día. Los intervalos no incluyen su hora final: una reserva puede comenzar cuando acaba otra. Toda la ocupación de la cabina, incluidos ambos márgenes, tiene que caber dentro de la apertura.

Devuelve JSON `null` con código 0 si ningún hueco encaja. Un archivo no válido devuelve código 2 y el diagnóstico en stderr. No reserva nada, no enlaza con calendarios reales y no calcula tramos entre días ni zonas horarias. Los datos del ejemplo son ficticios.

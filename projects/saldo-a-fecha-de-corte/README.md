# Saldo a fecha de corte

Validador e informe local de movimientos ficticios con Python y SQLite. Separa dos preguntas: ¿qué movimientos pertenecen al período? ¿qué registros estaban disponibles cuando se generó el informe?

![Dos consultas con corte efectivo el 31/12/2026: 1.100,00 € conocidos el 31/12 y 920,00 € conocidos el 05/01/2027. M04, de −180,00 €, se hizo efectivo el 29/12 y se registró el 04/01; M05 tiene fecha efectiva de enero y queda fuera de ambas consultas.](media/demo.jpg)

La imagen representa las dos salidas reales del CLI con datos sintéticos, no una captura de un sistema contable real.

## Ejecutar

Requiere Python 3.10+ con el módulo estándar `sqlite3`. Sin servicios, instalaciones adicionales ni base de datos persistente.

```bash
python saldo.py demo/movimientos.json --corte 2026-12-31 --conocido 2026-12-31
python saldo.py demo/movimientos.json --corte 2026-12-31 --conocido 2027-01-05
python -B -m unittest -v
```

| Corte efectivo | Registros disponibles hasta | Movimientos | Saldo en céntimos |
|---|---|---|---:|
| 2026-12-31 | 2026-12-31 | M01, M02, M03 | 110000 |
| 2026-12-31 | 2027-01-05 | M01, M02, M03, M04 | 92000 |

La corrección tardía M04, −18000 céntimos, pertenece a diciembre pero solo entra en el informe después de su registro. M05 ya se conocía el 31/12, pero no se incluye: tiene fecha efectiva de enero.

## Entrada y consulta

Cada movimiento del JSON tiene `id` único, `fecha_efectiva` (día al que pertenece), `fecha_registro` (día en que se incorpora al registro) y `centimos` (entero con signo). Las fechas se validan como cadenas ISO de longitud fija AAAA-MM-DD; los dos cortes son inclusivos y pueden ser distintos. Se admiten importes negativos, cero y registro previo a la fecha efectiva. El saldo es la suma de los movimientos incluidos.

```sql
SELECT COALESCE(SUM(centimos), 0), COUNT(*)
FROM movimiento
WHERE efectiva <= ? AND registro <= ?
```

Parámetros enlazados, orden estable de identificadores y aritmética entera. Se validan todas las filas antes de consultar: claves JSON e identificadores duplicados, fechas incorrectas o importes no enteros se rechazan con salida 2 y sin informe parcial. El límite de 100.000 filas de ±10^12 céntimos mantiene las sumas dentro del entero de 64 bits de SQLite. Un conjunto vacío vale cero.

## Límites

Un ejemplo didáctico de consulta temporal sobre movimientos inmutables de una sola moneda, con fechas de día, no marcas de tiempo. No incorpora versiones de un mismo movimiento, borrados, husos horarios, saldos bancarios reales, cierre fiscal ni auditoría legal. No demuestra qué se sabía realmente si el historial de origen fue editado: depende del registro suministrado. La fecha de registro no es la fecha efectiva ni la fecha en que una persona consultó el informe.

Referencias: [SQLite SELECT](https://www.sqlite.org/lang_select.html), [SQLite SUM](https://www.sqlite.org/lang_aggfunc.html).

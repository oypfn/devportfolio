# Índice a la vista

Un laboratorio de SQLite para comparar el plan de una consulta antes y después de añadir un índice compuesto. La consulta recupera las últimas incidencias de un área y comprueba que las filas y su orden coinciden en ambas ejecuciones.

![Comparación real de los dos planes y los cinco identificadores devueltos](media/demo.jpg)

## Probarlo

Requiere Python 3.10+ con el módulo estándar `sqlite3`. No instala bibliotecas, no abre archivos de base de datos y no usa red.

```sh
python3 indice.py
python3 indice.py --area inventario --desde 2026-12-18 --limite 5 --json
python3 -m unittest -v
```

El laboratorio genera 240 incidencias ficticias en memoria. Primero ejecuta la consulta y `EXPLAIN QUERY PLAN` sin un índice para el área. Después crea el índice `(area, fecha DESC, id DESC)` y repite ambos pasos con los mismos parámetros.

- El filtro de área es una igualdad y permite acotar qué parte del índice recorrer.
- El rango de fechas es inclusivo. Se emplean fechas ISO de ancho fijo y se ordena de la más reciente a la más antigua.
- El identificador rompe empates de fecha. Eso importa con `LIMIT`: sin desempate explícito, dos planes podrían devolver selecciones legítimamente distintas.
- El informe compara filas completas y su orden, no solo el total. La CLI devuelve 1 si difieren, 2 si los argumentos no son válidos y 0 si coinciden.

## Qué se observó

En SQLite 3.55.0, la consulta del ejemplo pasó de un escaneo con un árbol temporal para ordenar a una búsqueda por el índice sin ese paso de ordenación. En ambos casos devolvió, en este orden, los ID 239, 236, 233, 230 y 227. La [salida del ejemplo](salida-ejemplo.txt) conserva el texto exacto.

Esto comprueba un plan de ejecución observado, no una mejora de latencia. SQLite puede elegir otro plan o cambiar el texto de diagnóstico según su versión, la consulta, las estadísticas y los datos. En una aplicación real también cuentan el espacio del índice y su coste de escritura.

**Para explicarlo en una entrevista:** ¿por qué filtrar por área primero, pero desempatar por ID al final?

Referencias: [SQLite, planificación de consultas](https://www.sqlite.org/queryplanner.html#searching_and_sorting_with_a_multi_column_index) y [SQLite, EXPLAIN QUERY PLAN](https://www.sqlite.org/eqp.html).

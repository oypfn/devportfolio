# Una activa, historial intacto

Una regla de negocio: cada recurso puede tener **como máximo una asignación activa**, pero conservar todas las asignaciones anteriores. ¿Cómo impedir dos activas incluso si alguien escribe fuera de la interfaz?

![Demo medida: R-01 empieza con A03 activa y dos históricas. Se rechazan dos intentos; tras el reemplazo válido y la reapertura queda A04 activa y tres históricas.](media/demo.jpg)

## Ejecutar

Se necesita Python 3.11 o posterior con SQLite (sin paquetes externos).

```bash
python asignaciones.py
python asignaciones.py --json
python -B -m unittest -v
```

La demo crea una base SQLite temporal con datos ficticios; no modifica otra base de datos. El modo JSON muestra las comprobaciones y las filas que se releen desde disco.

## La regla en la base de datos

```sql
CREATE UNIQUE INDEX una_activa_por_recurso
    ON asignaciones(recurso) WHERE activa = 1;
```

Un índice único completo sobre `recurso` también impediría guardar el historial. Con el índice parcial entran únicamente las filas activas. Distintos recursos pueden tener una asignación activa cada uno. El identificador de cada asignación es una clave primaria independiente; `activa` no permite NULL ni valores distintos de 0 y 1.

## Resultado de la demo

| Operación | Activa R-01 | Históricas R-01 | Resultado |
| --- | --- | ---: | --- |
| Estado inicial | A03 | 2 | — |
| Insertar A04 activa | A03 | 2 | SQLite rechaza el índice único |
| Reemplazar con id A01 existente | A03 | 2 | SQLite rechaza la clave; ROLLBACK |
| Reemplazar por A04 nueva | A04 | 3 | COMMIT |
| Reabrir el archivo | A04 | 3 | Datos persistidos |

R-02 mantiene B01 activa en todos los pasos. La prueba de duplicado y la de reemplazo fallido comparan todas las filas, no solo el resumen.

El reemplazo usa una transacción explícita en una conexión con `isolation_level=None`: primero desactiva la fila activa; después inserta una nueva; si falla, revierte ambas operaciones. Es importante no confundir dos sentencias independientes con una actualización atómica. La función espera una conexión sin una transacción previa.

## Qué comprueban las pruebas

19 pruebas incluyen inserción y actualización que violan el índice, una segunda conexión, varios recursos, NULL y valores inválidos, ausencia de activa, rollback con un identificador repetido, historial y persistencia, y ambas salidas CLI.

## Alcance

Es un laboratorio local, secuencial, de SQLite. La regla es «como máximo una activa», no «siempre una activa»: se admite un recurso con solo registros históricos. No implementa usuarios, auditoría inmutable, permisos, fechas, normalización de identificadores, migración de datos existentes ni concurrencia simultánea. No mide rendimiento.

## Referencia

[SQLite: índices parciales únicos](https://www.sqlite.org/partialindex.html#unique_partial_indexes)

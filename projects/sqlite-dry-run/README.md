# Migración en seco
Ensayo de una migración SQLite: se añade una columna de referencia normalizada y un índice único. El navegador permite comparar un lote válido con otro que colisiona al quitar espacios y convertir a mayúsculas. Se ve el esquema antes, durante y después.

![Tres estados del esquema cuando se ejecuta ROLLBACK](media/demo.jpg)

[Ver la captura del escenario bloqueado por un duplicado](media/conflicto.jpg)

## Arranque
Ejecuta `python3 server.py` desde esta carpeta y abre http://127.0.0.1:8000. Python 3.10+ y biblioteca estándar; no se necesita instalar dependencias. Cada petición crea una base de ejemplo en memoria y ejecuta la migración en modo de ensayo, sin confirmar los cambios ni acceder a bases externas.

## Diseño
`BEGIN IMMEDIATE` mantiene la comprobación y el cambio en una transacción. Si hay un duplicado o una referencia vacía, se detiene antes del DDL. En el caso válido se comprueban la columna y el índice dentro de la transacción y se ejecuta `ROLLBACK`. Las pruebas ejercitan un `COMMIT` sobre otra base efímera y comprueban que la restricción rechaza duplicados. Este ejemplo es una migración de un lote ya existente, no un sistema de inventario: las futuras escrituras de una aplicación real tendrían que mantener la columna normalizada. No lo ejecutes sobre producción sin adaptar y verificar esa política, permisos y recuperación.

## Pruebas
`PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -v`. Incluye comportamiento SQLite real y pruebas HTTP de los dos resultados, entrada y escenario inválido.

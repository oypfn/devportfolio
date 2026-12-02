# Join Lens

Laboratorio visual para ver qué filas conserva un JOIN de SQL, de dónde viene cada resultado y por qué las filas pueden multiplicarse. Todo se ejecuta en el navegador; los dos conjuntos de datos son ficticios.

![Join Lens en modo FULL OUTER JOIN: tres parejas, tres filas solo de clientes y dos filas solo de pedidos](captures/join-lens-full.jpg)

## En treinta segundos

1. Empieza por **Clientes y pedidos** y alterna **INNER**, **LEFT**, **RIGHT** y **FULL**. Las líneas muestran las parejas. Las filas sin pareja indican si se conservan o se excluyen.
2. Pulsa **Ana Ríos**. La clave C01 da dos filas porque tiene dos pedidos, no porque el JOIN duplique datos por error.
3. Cambia a **Inscripciones y sesiones**. Las dos inscripciones y las dos sesiones con T01 producen cuatro parejas. En cambio, dos claves `NULL` no se emparejan con `=`.
4. Usa **Copiar SQL** y ejecuta la consulta en una base de pruebas que ya contenga los datos de [fixtures.sql](fixtures.sql).

## Ejecutar y probar

No hay dependencias de ejecución, gestor de paquetes, API ni cuenta. Usa un servidor estático porque la aplicación carga módulos JavaScript:

```bash
python3 -m http.server 8000
# Abrir http://localhost:8000/
```

Con Node.js 24, ejecuta:

```bash
node --test engine.test.mjs
```

Los casos de prueba comparan los cuatro tipos de unión de ambos ejemplos con SQLite en memoria e inspeccionan los duplicados, los `NULL` y la selección por fila. El botón de copia usa el portapapeles en HTTPS o localhost; fuera de un contexto compatible selecciona el texto para copiarlo manualmente.

## Alcance

Una igualdad entre dos claves de texto, sin coerción, colaciones personalizadas, filtros SQL, importaciones ni ejecución de consultas arbitrarias. El orden de la interfaz es ilustrativo: sin `ORDER BY`, SQL no garantiza el orden de las filas. Los ejemplos `RIGHT JOIN` y `FULL OUTER JOIN` requieren un motor que los admita (p. ej., SQLite 3.39 o posterior). El contenido de la interfaz y del portapapeles no se envía a ningún servidor.

[Captura del caso 2 × 2](captures/join-lens-pairs.jpg)

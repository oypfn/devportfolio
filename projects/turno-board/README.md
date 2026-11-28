# Turno Board

Planificador semanal de turnos para equipos pequeños. La interfaz está en español y se adapta a móviles y escritorio.

## Ejecutar

Desde la raíz del repositorio, inicia un servidor local con Python 3:

```sh
python3 -m http.server 8080
```

Abre <http://localhost:8080>. Añade un turno para ver el calendario y el resumen semanal.

## Funciones

- Navegación por semanas y resumen de personas, turnos y horas.
- Detección de turnos solapados para una misma persona.
- Exportación de la semana visible a CSV.
- Persistencia en el navegador mediante `localStorage`.

Los datos se guardan en el navegador utilizado. Cada turno comienza y termina en la misma fecha.

## Pruebas

```sh
node --test
```

La aplicación utiliza HTML, CSS y módulos de JavaScript, sin dependencias de ejecución.

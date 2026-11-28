# Turno Board

Planificador semanal para organizar equipos pequeños desde el navegador. Permite añadir, editar y eliminar turnos, ver los totales y exportar el calendario.

![Calendario con siete turnos de ejemplo, un turno nocturno y totales semanales](docs/turno-board.webp)

## Inicio rápido

Desde esta carpeta, inicia un servidor local con Python 3.

```sh
python3 -m http.server 8080
```

Abre <http://localhost:8080> y pulsa **Cargar semana de ejemplo**. Puedes modificar cualquier turno y filtrar por nombre para ver el efecto en los totales. La aplicación utiliza HTML, CSS y módulos de JavaScript sin dependencias de ejecución.

## Reglas del calendario

- Las semanas comienzan el lunes. Usa las flechas para navegar y **Esta semana** para volver a la fecha actual.
- Un turno de 22:00 a 06:00 dura ocho horas y se muestra en su fecha de inicio. Las horas se calculan según el horario introducido, incluso si hay un cambio de hora oficial esa noche.
- Un turno nocturno ocupa también las horas del día siguiente. Por ejemplo, otro turno de la misma persona a las 05:00 se rechaza y uno que empieza a las 06:00 se permite.
- El CSV incluye solo los turnos visibles y marca los que terminan al día siguiente. Los datos se guardan en el navegador y el mismo origen.

## Pruebas

```sh
node --test
```

Las pruebas cubren fechas inválidas, cambios de año, turnos nocturnos, solapamientos y escape de CSV.

Para comprobar el formulario, la navegación, la persistencia y la descarga real del CSV en Chromium, puedes ejecutar la prueba de navegador opcional. Instala Playwright en un entorno virtual si tu sistema lo requiere.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/browser_smoke.py
```

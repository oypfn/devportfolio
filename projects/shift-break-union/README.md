# Horas sin duplicar

Calculadora para un solo turno y hasta ocho pausas no trabajadas. Representa las pausas en una línea de tiempo y cuenta una sola vez cada minuto compartido.

![Turno de 8 horas, 40 minutos de pausas y 7 horas y 20 minutos de trabajo](media/demo.jpg)

## Probarlo

```bash
python3 -m http.server 8000
# Abre http://localhost:8000/
```

El ejemplo va de **22:00 a 06:00** del día siguiente. Las pausas 01:50–02:15 y 02:05–02:30 se pisan durante 10 minutos. En conjunto son 40 minutos de pausa y quedan **7 h 20 min** de trabajo. Quita una pausa o añade otra y vuelve a calcular.

## Cómo funciona

Las horas se convierten en minutos desde el inicio del día. Una salida anterior a la entrada se sitúa al día siguiente. El motor ordena las pausas, fusiona los intervalos contiguos o solapados y resta la suma de esos intervalos ya unificados. Si una pausa está vacía, invertida o fuera del turno, indica el problema y no muestra un resultado antiguo.

La demo maneja turnos de menos de 24 horas sin fechas, zonas horarias ni cambios de hora. No aplica reglas de nómina o convenio, no envía datos ni los conserva.

```bash
node --test tests/shift.test.mjs
```

Las pruebas cubren medianoche, entradas incompletas, pausas fuera del turno, contigüidad, duplicados y un turno sin pausas. No se necesitan dependencias.

# Lotes por caducidad

El lote que lleva más días en el almacén no siempre es el que caduca antes. Esta herramienta compara dos planes de preparación para un mismo pedido: **FIFO** (primera entrada) y **FEFO** (primera caducidad). Ambos ejecutan las mismas comprobaciones de elegibilidad. No cambia existencias ni reserva stock.

![Comparación de dos planes de preparación de siete unidades](media/demo.jpg)

## Probarlo en dos minutos

Requiere Python 3.10 o posterior, sin dependencias adicionales.

```sh
python3 lotes.py ejemplo.json
python3 lotes.py ejemplo.json --json
python3 -m unittest discover -s tests -v
```

En el ejemplo ficticio, **FIFO** selecciona A17 × 6 + B29 × 1 y deja tres unidades del lote B29, con caducidad el **14/12**. **FEFO** selecciona B29 × 4 + C31 × 3: el siguiente lote del stock elegible que permanece es A17, con caducidad el **26/12**. Ningún plan usa D40 (solo dos días de margen en la salida) ni E42 (cuarentena).

## Qué significa «elegible»

El archivo JSON contiene un pedido de una referencia y un listado de lotes con identificador único, referencia, fecha de entrada, fecha de caducidad, unidades enteras no negativas y estado. Las fechas tienen formato `AAAA-MM-DD`. Por convención de esta demo, el lote tiene que haber entrado como muy tarde en la fecha de salida, no puede estar en cuarentena, tiene que tener stock y debe caducar **después** del día de salida. El margen mínimo en días naturales es inclusivo: si se piden 3 días, exactamente 3 bastan. Las otras referencias no cuentan. FIFO desempata por identificador; FEFO desempata por entrada y luego por identificador.

El JSON muestra todas las causas de exclusión por lote, las unidades seleccionadas y el sobrante elegible de cada plan. Si se piden más unidades de las elegibles, se informa del faltante **sin generar un plan parcial**. Códigos de salida: 0, pedido completo; 1, faltante; 2, entrada no válida o no legible. Todo se ejecuta localmente.

No estima la temperatura, la vida útil real ni el consumo. Una caducidad posterior del stock restante solo es un indicador de este ejemplo, no una garantía de que se reduzcan las mermas.

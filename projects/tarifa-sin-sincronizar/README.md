# Tarifa sin sincronizar

Dos importes distintos no siempre indican el mismo problema. Este diagnóstico compara una tarifa de origen con la publicada usando **hotel + canal + habitación + fecha**. Si la publicación conserva una revisión anterior, la marca como atrasada. Si la revisión coincide pero cambia el importe, marca una diferencia de importe. También distingue filas sin publicar y publicaciones sin origen.

![Resultado de la demo: revisión atrasada, importe distinto y tarifa sin publicar](media/demo.jpg)

## Probarlo

Python 3.10+; no requiere instalar dependencias.

```sh
python3 tarifa.py demo.json
python3 -m unittest discover -s tests -v
```

La demo usa datos ficticios. La tarifa web de la habitación doble para el 16 de enero se espera a 120,00 € (r7), pero aparece a 110,00 € (r6). La suite, en cambio, tiene la misma revisión en ambos lados y un importe distinto. La tarifa de agencia no tiene fila publicada; la tarifa web del día siguiente sí coincide. El programa solo lee el archivo; no modifica tarifas ni llama a un canal.

## Contrato de datos

El JSON tiene listas `origen` y `publicado`. Cada fila contiene `hotel`, `canal`, `habitacion`, `fecha` ISO `AAAA-MM-DD`, `moneda` igual a `EUR`, `centimos` enteros y `revision` entera positiva. Las revisiones son comparables dentro de la misma clave. El informe devuelve `origen` y `publicado` como pares `[céntimos, revisión]` o `null`. La revisión diagnostica el estado observado, no prueba la causa de la incidencia. Las claves duplicadas invalidan la entrada.

Salida: **0** sin discrepancias; **1** informe con discrepancias (esperado en la demo); **2** entrada inválida. El informe se escribe en la salida estándar y los errores de entrada en la salida de errores.

# Subtítulos a tiempo

Un control de QA local para exportaciones WebVTT de vídeo web. Señala bloques que se pisan en una pista editorial de una sola línea temporal y bloques que se salen de la duración indicada. También informa del tiempo con subtítulos sin contar dos veces los solapamientos.

![Cronología de la demo con un solapamiento de 400 ms y 600 ms fuera del vídeo.](media/demo.jpg)

## Pruébalo en 30 segundos

Requiere Python 3.9 o posterior. No descarga dependencias ni envía archivos.

```bash
python3 subtitulos.py demo/exportado.vtt --duracion-ms 7000
python3 subtitulos.py demo/corregido.vtt --duracion-ms 7000 --json
python3 -m unittest -v
```

La primera orden devuelve **1** a propósito: el bloque de la línea 9 se solapa 400 ms con el de la línea 6 y el de la línea 12 rebasa el vídeo 600 ms. La versión corregida devuelve **0** y mantiene 4700 ms de cobertura. Para integrar en CI: **0** sin incidencias, **1** con incidencias, **2** si no se puede revisar la entrada. `--json` conserva tiempos enteros y números de línea. La duración debe venir de los metadatos de tu vídeo, no se deduce del fichero.

## Qué comprueba y qué no

- Lee el subconjunto de WebVTT necesario para revisar tiempos de subtítulos: cabecera, identificador opcional, formatos de tiempo con o sin horas (de 2 a 9 dígitos en horas), texto multilínea y bloques separados por líneas en blanco. Ignora comentarios, regiones, estilos y opciones visuales. Los bloques con tiempos inválidos o sin texto quedan fuera del cálculo.
- Ordena los bloques por inicio y conserva el bloque previo de mayor fin para identificar **un** cruce por bloque posterior; no enumera todos los pares. Suma la unión de intervalos recortados al vídeo. Dos bloques contiguos no se pisan. Una pausa sin subtítulos puede ser intencionada.
- El solapamiento es una **regla editorial de esta pista**, no un error de WebVTT. No analiza sincronía con el audio, ortografía, posición, contraste, marcas del texto, opciones visuales ni conformidad completa con WebVTT o WCAG.

Referencia: [W3C: WebVTT, borrador de recomendación candidata, mayo de 2026](https://www.w3.org/TR/2026/CRD-webvtt1-20260520/#syntax).

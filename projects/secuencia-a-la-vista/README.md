# Secuencia a la vista

Un lote exportado puede tener el número de filas esperado aunque le falten registros: una posición repetida no compensa una ausente. Este CLI separa huecos y repeticiones por partición en dos TSV locales. Solo es válido cuando el productor promete una secuencia **entera y consecutiva** dentro de los límites declarados.

![La prueba de entrada detecta 102 a 103 y 106 ausentes, y 105 repetida dos veces. La salida está completa y no tiene repeticiones.](media/demo.jpg)

## Pruébalo

Necesitas Python 3.9 o posterior. No hay dependencias externas.

```sh
python3 auditar.py limites.tsv registros.tsv
python3 auditar.py limites.tsv registros.tsv --json
python3 -m unittest -v
```

En la demo, `entrada` espera 100–107. Los registros llegan desordenados: faltan `102–103` y `106`, y `105` aparece dos veces. En `salida`, con su propia ventana 20–24, no hay incidencias. Las ventanas son inclusivas.

## Formato y resultados

- `limites.tsv`: cabecera `particion<TAB>desde<TAB>hasta`, una fila por partición.
- `registros.tsv`: cabecera `particion<TAB>posicion`, una fila por aparición; se permiten filas desordenadas.
- Codificación UTF-8 (con o sin BOM), separador tabulador, enteros de 0 a 2⁶³−1 sin signo, y nombres de partición de 1–48 caracteres ASCII alfanuméricos, puntos, guiones o guiones bajos. No se admiten campos entrecomillados ni líneas en blanco.
- Código **0** si se generó el informe. Con `--estricto`, **3** indica incidencias tras emitir el informe, apto para un control de calidad en CI. Código **2** para entrada inválida, sin informe parcial: por ejemplo, partición desconocida o posición fuera de la ventana.
- El informe JSON devuelve rangos `[desde, hasta]` y el número total de apariciones de cada posición repetida. Una partición declarada sin registros devuelve toda su ventana como un solo hueco.

## Decisión técnica

Python permite validar y contar las posiciones con su biblioteca estándar. Se ordenan exclusivamente las posiciones observadas; cada salto genera un rango, sin recorrer posiciones ausentes. Para M filas, P particiones y U posiciones únicas, el tiempo es O(M + U log U + P log P) y la memoria es O(U + P). No se abren conexiones externas ni se modifican los ficheros.

Esto no consulta brokers, compara contenidos ni prueba que haya pérdida de datos: un hueco significa ausencia en **esta exportación** con respecto al contrato de secuencia. No apliques el criterio directamente a los offsets de Kafka: [su documentación](https://downloads.apache.org/kafka/4.2.2/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html) advierte que no tienen por qué ser consecutivos.

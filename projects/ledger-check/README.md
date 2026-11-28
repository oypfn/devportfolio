# Ledger Check

Herramienta de línea de comandos para conciliar dos CSV de transacciones. Compara importes por referencia y detecta registros que faltan, sobran o tienen un importe distinto.

## Ejecutar

Requiere Python 3.10 o posterior y no necesita dependencias externas.

```sh
python3 ledger_check.py examples/expected.csv examples/actual.csv
python3 ledger_check.py examples/expected.csv examples/actual.csv --json
```

Los archivos deben estar en UTF-8, usar coma como separador e incluir las columnas `reference` y `amount`. Las referencias deben ser únicas dentro de cada archivo. Usa una sola divisa por comparación y un punto para los decimales. Un importe negativo representa un reembolso o ajuste.

El informe JSON expresa los importes en céntimos enteros. La diferencia neta resta el total esperado del total real.

| Código de salida | Resultado |
| --- | --- |
| 0 | Los archivos coinciden |
| 1 | Se detectaron diferencias |
| 2 | No se pudo leer o validar la entrada |

## Pruebas

```sh
python3 -m unittest -v
```

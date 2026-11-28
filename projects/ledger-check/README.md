# Ledger Check

Herramienta de terminal para conciliar dos CSV de transacciones. Compara por referencia y señala las entradas que faltan, las inesperadas y las diferencias de importe, incluso si el total de ambos archivos coincide.

## Inicio rápido

Requiere Python 3.10 o posterior y utiliza la biblioteca estándar.

```sh
python3 ledger_check.py examples/expected.csv examples/actual.csv
python3 ledger_check.py examples/expected.csv examples/actual.csv --json
python3 ledger_check.py examples/expected.csv examples/actual.csv --differences-csv > diferencias.csv
```

La muestra contiene una coincidencia, una referencia ausente, una inesperada y una diferencia de importe. La diferencia neta es **10.80** y el proceso devuelve **1**.

## Formato de entrada

Los archivos deben estar en UTF-8 e incluir las columnas `reference` y `amount`. Se admite BOM, cualquier orden de columnas y encabezados adicionales. Se eliminan espacios al principio y al final de la referencia. Las referencias son únicas y distinguen mayúsculas de minúsculas.

Usa una sola divisa por comparación, hasta dos decimales y ningún separador de miles. El valor `-5.25` sirve para representar un reembolso o un ajuste. Los cálculos se realizan en céntimos enteros.

Para CSV de hoja de cálculo con punto y coma y coma decimal, usa las opciones de formato para ambos archivos.

```sh
python3 ledger_check.py esperado.csv real.csv --delimiter semicolon --decimal-separator ,
```

Usa `-` para leer uno de los dos archivos desde la entrada estándar.

```sh
cat examples/actual.csv | python3 ledger_check.py examples/expected.csv - --json
```

## Opciones y salida

| Opción | Efecto |
| --- | --- |
| `--json` | Informe estructurado con importes en céntimos |
| `--differences-csv` | Una fila por diferencia con la referencia y los importes de ambos archivos |
| `--delimiter comma\|semicolon\|tab` | Separador aplicado a los dos CSV de entrada |
| `--decimal-separator .\|,` | Separador decimal aplicado a los dos CSV de entrada |
| `--tolerance-cents N` | Considera coincidencia una diferencia de hasta N céntimos por referencia |

La tolerancia solo se aplica a referencias presentes en ambos archivos. El neto siempre resta el importe total esperado del real y conserva las diferencias dentro de la tolerancia. Para facilitar el uso en hojas de cálculo, el CSV de salida antepone un apóstrofo a referencias que empiezan por `=`, `+`, `-` o `@`. El informe JSON conserva sus valores.

| Código de salida | Resultado |
| --- | --- |
| 0 | Los archivos coinciden con la tolerancia elegida |
| 1 | Quedan diferencias |
| 2 | La entrada es inválida o no se pudo leer |

## Pruebas

```sh
python3 -m unittest -v
```

Las pruebas cubren tolerancias, importes negativos, referencias duplicadas, archivos con coma decimal, entrada estándar y los códigos de salida.

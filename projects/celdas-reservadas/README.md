# Celdas reservadas

Un exportador local para preparar tablas de recuentos sin publicar el valor de los grupos más pequeños. Agrupa registros por centro y categoría. Si un grupo no llega al mínimo indicado, deja su recuento en blanco y lo marca como `reservado`; un grupo justo en el mínimo sí se publica.

![Resultado de ejemplo: Norte–Consultas muestra 5, Sur–Incidencias muestra 8 y otros dos recuentos quedan reservados.](media/demo.jpg)

## Pruébalo en un minuto

Desde la carpeta del proyecto, con Python 3.9 o posterior y sin instalar dependencias:

```sh
python3 reservar.py ejemplo.csv --umbral 5
```

El ejemplo es sintético. Con ese umbral aparecen los recuentos 5 y 8; los otros dos grupos aparecen sin cifra. El proceso lee el archivo de entrada y entrega el CSV resultante por la salida estándar.

```csv
centro,categoria,recuento,estado
Norte,Consultas,5,publicado
Norte,Incidencias,,reservado
Sur,Consultas,,reservado
Sur,Incidencias,8,publicado
```

## Entrada y reglas

- CSV UTF-8 con comas, cabecera `centro,categoria` en cualquier orden, sin otras columnas. Se admite BOM y finales LF o CRLF.
- Cada fila válida representa un evento; las filas idénticas cuentan como eventos distintos. Las líneas vacías se omiten.
- Las etiquetas deben comenzar por letra o número y pueden contener espacios, puntos, guiones, guiones bajos y paréntesis. Se recortan los espacios exteriores y se normalizan los caracteres Unicode a NFC. Las mayúsculas se conservan y distinguen.
- El umbral es un entero entre 2 y 100000; por defecto, 5. La salida se ordena por centro y categoría y no añade subtotales ni total.
- Un CSV inválido devuelve código 2, describe el error por stderr y no emite una tabla parcial.

## Antes de usarlo con datos reales

El programa solo oculta cifras; deja visibles las etiquetas de los grupos observados y no anonimiza el archivo de origen. Si el mismo recuento se puede deducir de un subtotal independiente, una publicación anterior u otro conjunto de datos, el umbral por sí solo no basta. Usa únicamente etiquetas autorizadas para el destino y revisa el conjunto de publicaciones, no solo este CSV.

## Pruebas

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -v
```

La suite cubre el umbral inclusivo, el recuento reservado sin total, etiquetas normalizadas, cabeceras inesperadas, errores por línea, UTF-8 con BOM y la ejecución del comando con el ejemplo real. La imagen se generó a partir del CSV exportado por el comando mostrado arriba.

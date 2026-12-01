# JSON Fixture Diff

Compara dos respuestas JSON sintéticas para pruebas de API. Solo lee archivos
UTF-8 locales. Informa de las rutas que cambian, sin mostrar los valores.

```bash
python3 compare.py baseline.json candidate.json
python3 compare.py baseline.json candidate.json --json
python3 -m unittest -v
```

La demo devuelve un cambio de tipo, un alta, un cambio de valor y una baja.
Las rutas usan JSON Pointer. Las claves de los objetos se recorren en orden
estable y los elementos de listas se comparan por posición. Insertar en mitad
de una lista puede producir varios avisos: no se emparejan elementos por ID.
Las entradas malformadas o ambiguas, incluidas las claves duplicadas, se rechazan.

| Código de salida | Resultado |
| --- | --- |
| 0 | Los archivos son equivalentes |
| 1 | Se ha detectado al menos una diferencia |
| 2 | Entrada no válida o error de lectura |

No requiere instalar paquetes. Usa `--json` para consumir el resultado desde
un script local o una comprobación de integración continua.

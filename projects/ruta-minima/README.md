# Ruta Mínima

Planificador de rutas por terminal para una red de conexiones con duración. Usa el algoritmo de Dijkstra con una cola de prioridades. Entre rutas de igual duración, prefiere la de menos tramos.

## Probar

Requiere Go 1.22 o posterior y usa solo la biblioteca estándar.

```sh
go run . Puerto Museo
go run . -json Puerto Museo
go test ./...
```

Con la red ficticia incluida, el resultado para Puerto → Museo es **15 minutos** vía Mercado y Estación Central.

## Usar otra red

```sh
go build -o ruta .
./ruta -red conexiones.csv 'Parada norte' 'Parada sur'
```

El archivo debe usar CSV UTF-8 con el encabezado `from,to,minutes`. Cada fila representa una conexión en un único sentido. Añade una fila inversa si se puede viajar en ambas direcciones. Los nombres distinguen mayúsculas y minúsculas. Las duraciones deben ser enteros entre 1 y 1440.

| Código de salida del binario | Resultado |
| --- | --- |
| 0 | Ruta encontrada |
| 1 | Las paradas existen pero no están conectadas |
| 2 | Argumentos, paradas o archivo inválidos |

El cálculo usa las duraciones indicadas en el archivo. La red de ejemplo es ficticia.

# Tarifa de aquel día

Audita qué tarifa correspondía a un pedido histórico sin sustituirla por la tarifa actual. Cada intervalo incluye su inicio y excluye su fecha de fin; un fin nulo queda abierto.

```sh
python3 historico.py demo.json
python3 -m unittest -v
```

El [LEFT JOIN de SQLite](https://www.sqlite.org/lang_select.html) conserva los pedidos sin coincidencia. El recuento de coincidencias distingue tres casos: una tarifa, ninguna o varias. Solo se muestra el importe para una única tarifa. Que un tramo termine el día 10 significa que se usa hasta el día 9; una tarifa nueva que empieza el día 10 ya se aplica ese día.

Datos ficticios, una sola tarifa a la vez como regla, céntimos enteros y SQLite en memoria. No modifica pedidos, factura ni valida días sin pedidos en toda la historia.

![Cinco resultados de la auditoría](media/demo.jpg)

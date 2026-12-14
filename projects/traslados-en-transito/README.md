# Traslados en tránsito

Un traslado entre dos almacenes separa las unidades en origen, en camino y recibidas. Si salen 8 y llegan 5, el destino solo suma 5: todavía quedan 3 pendientes.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
# Abre http://127.0.0.1:8000
node --test traslado.test.mjs
```

Registra una salida de 8, escribe 5 y registra la recepción. Intenta recibir 4 más: se rechaza sin cambiar saldos. Recibir las 3 restantes completa el traslado. La demo simula un único traslado en memoria; no persiste, no genera movimientos reales y reinicia al recargar la página.

![Recepción parcial con tres unidades en tránsito](media/demo.jpg)

# Céntimo a céntimo

Demo de e-commerce: reparte un cupón fijo entre productos manteniendo el total exacto, incluso cuando las fracciones de céntimo no cuadran al redondearse por separado.

![Ejemplo: tres productos de 3,99 €, un descuento de 1 €, y un reparto de 34, 33 y 33 céntimos.](media/demo.jpg)

## Ejecutar

1. Requiere un navegador actual y Python 3 para servir el directorio.
2. En esta carpeta, ejecuta `python3 -m http.server 8000` y abre `http://localhost:8000`.
3. Cambia las líneas o el descuento y pulsa **Repartir descuento**. **Restaurar ejemplo** recupera los datos de demostración.

Con Node.js 20 o posterior: `node --test tests/reparto.test.mjs`.

## Regla de reparto

Los importes se convierten en céntimos enteros con `BigInt`. El valor ideal por línea es `importe × descuento / subtotal`. Se asigna primero la parte entera de cada cuota; los céntimos faltantes van a los mayores restos, en orden de entrada si dos restos son iguales. La salida conserva el orden de las líneas y nunca supera su precio. Con tres líneas de 3,99 € y 1 € de cupón, el redondeo independiente da 0,99 €; el reparto exacto da 0,34 + 0,33 + 0,33 = 1,00 €.

La demo maneja importes EUR con hasta dos decimales y hasta 30 líneas. No calcula IVA, no combina cupones, no cobra y no envía datos.

# Bultos sin exceso

Compara dos planes para repartir artículos enteros entre cajas iguales sin superar su peso bruto. El límite cuenta también el peso de la caja vacía. Los pesos viajan en gramos enteros, así que las comparaciones de capacidad no necesitan redondeo.

![Con el lote ficticio, el orden original usa cuatro bultos y el orden por peso usa tres de 10 kg cada uno.](media/demo.jpg)

## Arranque rápido

Con Node.js 20 o posterior, sin dependencias, desde este directorio:

```sh
node plan.mjs lote.json
node --test tests/plan.test.mjs
```

El lote ficticio contiene tres unidades de 3800 g y tres de 5800 g. El límite bruto por caja es 10000 g y la caja vacía pesa 400 g. Por lo tanto, quedan 9600 g de capacidad para el contenido. En el orden del archivo salen cuatro cajas; si entran primero los artículos pesados, caben en tres. Los pesos brutos son 8,00 / 10,00 / 6,20 / 6,20 kg frente a 10,00 / 10,00 / 10,00 kg.

## Qué hace

- Coloca cada unidad en la primera caja con hueco y, si ninguna tiene espacio, añade una nueva. Repite el cálculo tras ordenar las unidades de mayor a menor peso.
- Devuelve ambos planes en JSON con el número de caja, el peso bruto, los gramos libres y las unidades por código. Propone el plan que usa menos cajas; en empate, el orden descendente.
- Rechaza códigos duplicados, cantidades no enteras, entradas con campos inesperados y unidades que exceden la capacidad útil. Devuelve código 2 y un mensaje por stderr sin emitir un plan parcial.
- Los códigos aceptan de 1 a 32 caracteres: mayúsculas ASCII, cifras, guion y guion bajo, comenzando con una letra o cifra. El máximo total por lote es 3000 unidades.

## Alcance

Es una comparación de dos estrategias, no un optimizador exacto. No mide volumen, dimensiones, resistencia del embalaje, compatibilidad de mercancía ni límites del transportista. A igualdad de peso, Node conserva el orden original. La imagen se construyó con la salida real del ejemplo.

# Precio por unidad

Compara dos formatos por kilo o litro. El precio que se ve en grande en el supermercado no siempre es el más bajo por la misma cantidad.

![Comparación de dos formatos: 5,53 frente a 4,70 euros por kilo](media/demo.jpg)

## Probarlo

```bash
python3 -m http.server 8000
# Abre http://localhost:8000/
```

- El ejemplo enfrenta **2,49 € por 450 g** a **3,29 € por dos envases de 350 g**. La opción de menor precio total sale a 5,53 €/kg; la otra, a 4,70 €/kg.
- Escribe el precio de todo el lote y la cantidad por envase. Elige g, kg, mL o L. Acepta coma o punto decimal, no separadores de miles.
- Prueba cambiando solo una opción a litros: se rechaza la comparación en lugar de mezclar dimensiones.

## Cómo funciona

El precio se convierte a céntimos enteros y la cantidad a milésimas de gramo o mililitro. El código compara las dos fracciones con productos cruzados usando BigInt; redondea únicamente lo que se muestra. El porcentaje usa como referencia el precio unitario más alto. No incluye desperdicio, desplazamientos ni gastos de envío. No registra precios ni transmite datos.

```bash
node --test tests/compare.test.mjs
```

Las pruebas cubren equivalencias de unidades, empates, cocientes distintos que se muestran igual, artículos gratuitos y entradas inválidas. No se necesitan dependencias.

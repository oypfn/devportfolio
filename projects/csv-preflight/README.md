# CSV Preflight

Validador de inventario en el navegador. Señala errores antes de importar el CSV en otra aplicación. No sube archivos ni modifica los datos.

## Arranque

Con Python 3, desde este directorio:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Abre http://localhost:8000/ y pulsa **Cargar ejemplo**, o selecciona un CSV UTF-8 de hasta 2 MB. El ejemplo usa datos sintéticos: seis filas y tres incidencias (SKU repetido, cantidad negativa y nombre vacío).

## Qué comprueba

- Detecta coma, punto y coma y tabulación a partir de la cabecera; admite BOM, CRLF, comillas dobles escapadas y saltos de línea dentro de campos entrecomillados.
- Requiere las columnas `sku`, `name` y `quantity`, en cualquier orden. Permite columnas extra con nombre único.
- Exige SKU y nombre no vacíos, y cantidad entera no negativa dentro del rango entero seguro de JavaScript.
- Señala los SKU que repiten una aparición previa (omite espacios exteriores e ignora mayúsculas) y los registros con un número de columnas distinto al de la cabecera.
- Indica la línea física en la que comienza cada registro; los errores de sintaxis indican dónde se detectaron. Las líneas en blanco se omiten. Solo se muestran las primeras 200 incidencias en pantalla.
- «Listo para importar» significa que pasa estas reglas; no certifica la compatibilidad con otro sistema.

## Pruebas

```sh
node --test *.test.cjs
```

Sin dependencias; requiere Node.js 20 o posterior para las pruebas. `fixture.csv` reproduce el ejemplo de la web.

Las pruebas cubren el parser y los manejadores de la página de entrada con un DOM simulado.

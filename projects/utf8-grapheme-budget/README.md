# Corte UTF-8

Una utilidad local para preparar etiquetas o textos de importación con un máximo de bytes UTF-8. Respeta las letras con acentos combinados, banderas y secuencias de emoji.

![Demo con 34 bytes de entrada y un prefijo de 13 bytes](media/demo.jpg)

## Uso

Desde este directorio, ejecuta `python3 -m http.server 8000` y abre <http://localhost:8000>. Pega texto y pon el límite que exige el destino. «Texto que cabe» conserva el prefijo contiguo más largo que no separa un grafema. El ejemplo de 24 B deja 11 B libres porque la siguiente unidad (👩🏽‍💻) requiere 15 B; no se salta para rellenar huecos. Para trabajar con un acento compuesto y probar NFC, pulsa «Acento combinado». NFC es opcional: modifica la representación del texto antes de calcular y copiar.

El navegador procesa todo localmente, sin enviar a servidor, guardar datos ni dependencias. Requiere un navegador actual con `Intl.Segmenter`, y admite hasta 4.000 unidades UTF-16 en la entrada. El desglose visual muestra hasta 60 grafemas; las cifras cubren toda la entrada. Esta herramienta no valida límites de caracteres, formatos de SMS ni codificaciones que no sean UTF-8. Un límite del servicio que normaliza el texto por su cuenta debe verificarse allí.

## Pruebas

```sh
node --test tests/*.test.mjs
node --check app.mjs
```

El cálculo usa [TextEncoder](https://encoding.spec.whatwg.org/#interface-textencoder) para contar bytes y [Intl.Segmenter](https://tc39.es/ecma402/#sec-intl.segmenter) para marcar los límites de grafema antes de cortar.

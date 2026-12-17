# Texto bajo la página

¿Un PDF se ve bien en pantalla pero el importador devuelve vacío? Esta herramienta local comprueba, página por página y en orden, si **pypdf ha extraído texto utilizable**. Devuelve un informe JSON con números de página y estados, no el texto del PDF.

![Tres páginas sintéticas: una con texto seleccionable, otra con la misma frase rasterizada y una en blanco; solo la primera devuelve texto](media/demo.jpg)

## Probarlo

Python 3.10+ y un PDF local de confianza:

```bash
python -m pip install -r requirements.txt
python preflight.py demo.pdf
```

El PDF sintético incluye la frase «Pedido 042» de dos maneras distintas. A simple vista se lee en las dos primeras páginas. La tercera está realmente en blanco:

| Página | Lo que vemos en la demo | Lo que devuelve el informe |
| --- | --- | --- |
| 1 | Texto PDF | `texto_extraible` |
| 2 | Una imagen con la frase | `sin_texto_extraible` |
| 3 | Una página en blanco | `sin_texto_extraible` |

La herramienta **no** decide si una página es imagen o está en blanco; aquí lo sabemos porque generamos el PDF. Un carácter imprimible que no sea espacio ni el carácter de sustitución basta para marcar una página como extraíble. Este estado no certifica que la transcripción esté completa, en orden o libre de caracteres incorrectos. Un fallo del extractor en una página se informa aparte como `error_de_extraccion`, si es posible recorrer el documento.

## Códigos de salida

- **0:** informe completo; es posible que haya páginas sin texto.
- **2:** entrada inválida, archivo ilegible o PDF cifrado; no hay informe JSON.
- **3:** informe parcial; al menos una página contiene un error de extracción.

No usa OCR, no sube ni modifica archivos. No es un analizador de seguridad ni aplica límites al coste de analizar el PDF; úsalo solo con archivos de confianza. [Documentación de extracción de pypdf 6.21.4](https://pypdf.readthedocs.io/en/6.21.4/user/extract-text.html).

## Regenerar la demo y probar

```bash
python -m pip install -r requirements-demo.txt
python generar_demo.py
python -m unittest -v
```

Python y pypdf encajan porque permiten recorrer el PDF por páginas con una dependencia de ejecución y separar el resultado del extractor de lo que se ve en un visor. La generación de ejemplos usa dependencias aparte.

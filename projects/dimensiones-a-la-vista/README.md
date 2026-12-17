# Dimensiones a la vista

Un chequeo local de HTML para encontrar imágenes cuyos atributos `width` y `height` merecen revisión antes de publicar. Devuelve línea y columna. Si encuentra `srcset` o un `picture`, pide revisar también cada variante sin dar por incorrectos los atributos del `img`.

![Resultado real del ejemplo: cuatro imágenes, dos con atributos por revisar y una con fuentes responsivas.](media/demo.jpg)

## Prueba rápida

Python 3.9 o posterior, sin dependencias.

```bash
python3 auditar.py demo.html
python3 auditar.py demo.html --json
python3 -m unittest -v
```

La primera orden imprime:

```text
4 imágenes · 2 por revisar · 1 con fuentes responsivas
L6:1  width: falta, height: falta
L7:1  width: correcto, height: inválido
L8:1  width: correcto, height: correcto
L11:3  width: correcto, height: correcto · comprobar cada variante
```

`demo.html` es HTML de muestra. Las rutas de imagen son ficticias: la herramienta solo lee el archivo de entrada; no abre imágenes ni hace peticiones de red. `--estricto` devuelve 1 si hay atributos por revisar; sin ese indicador imprime el diagnóstico y devuelve 0. Un fichero ilegible devuelve 2. Un aviso sobre fuentes responsivas por sí solo no hace fallar el chequeo.

## Qué comprueba y qué no

- Comprueba que cada atributo aparezca una vez y contenga un entero positivo. Ignora comentarios, textos de script y contenido de plantillas; presupone un documento con JavaScript habilitado para `noscript`.
- **Atributos correctos** describe la sintaxis de esos dos campos, no el espacio efectivamente reservado. No se leen CSS, dimensiones intrínsecas ni variantes de un `picture`; una regla CSS puede reservar espacio sin atributos o cambiar el efecto de atributos correctos. Tampoco se reproduce la reparación de HTML mal formado que hace el navegador.
- Para un informe de rendimiento hay que reproducir en navegador la carga tardía y comprobar el diseño real, especialmente si el recorte cambia por viewport. Esta herramienta no mide CLS.

Referencia: [Google web.dev: imágenes sin dimensiones](https://web.dev/articles/optimize-cls/#images-without-dimensions).

**Para explicar el proyecto:** el analizador de la biblioteca estándar da posiciones sin buscar etiquetas con una expresión regular. La comprobación estática acelera la revisión, pero no sustituye al navegador.

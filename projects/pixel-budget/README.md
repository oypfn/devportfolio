# Píxel a presupuesto
Una herramienta local para comprobar si una imagen cabe en un presupuesto de bytes. Cambia el lado máximo y la calidad WebP, compara dimensiones y tamaños antes/después, y descarga el resultado si te sirve. El ejemplo es un paisaje sintético incluido en el repositorio.

![El ejemplo comparado con su versión WebP](media/demo.jpg)

## Arranque
Desde esta carpeta, ejecuta `python3 -m http.server 8000 --bind 127.0.0.1` y abre http://127.0.0.1:8000. El ejemplo se carga automáticamente; después puedes ajustar el límite o abrir tu propia imagen. Usa un navegador compatible con `createImageBitmap` y la exportación WebP de Canvas. Los archivos que selecciones se procesan en memoria y no se envían a ningún servidor.

## Pruebas y decisiones
`node --test tests/budget.test.mjs` comprueba proporciones, archivos admitidos y el límite inclusivo de bytes. 1 KiB = 1024 bytes. El lado máximo no amplía imágenes. El presupuesto mide el blob codificado, por lo que un archivo pequeño puede crecer al convertirlo; el resultado tampoco demuestra calidad perceptual. Se admite una imagen por vez, hasta 20 MiB y 36 megapíxeles. La exportación es una imagen estática y no conserva metadatos ni animación.

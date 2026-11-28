# Contrast Lab

Herramienta de navegador para comprobar el contraste entre texto y fondo. Admite colores hexadecimales sRGB, muestra una vista previa y genera las declaraciones CSS correspondientes.

## Ejecutar

Desde esta carpeta, inicia un servidor local con Python 3.

```sh
python3 -m http.server 8080
```

Abre <http://localhost:8080>. Prueba `#767676` sobre `#FFFFFF` y cambia el texto a `#777777` para ver un caso justo por debajo del nivel AA para texto normal.

## Qué comprueba

- Calcula la relación de contraste de dos colores opacos con la luminancia relativa sRGB. Evalúa los umbrales AA y AAA antes de truncar a dos decimales para la pantalla.
- Permite invertir los colores, comparar texto negro o blanco sobre el fondo elegido y copiar el CSS.
- Evalúa este par de colores según [WCAG 2.2 para contraste de texto](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Una página completa requiere además evaluar tipografía, estilos, estados interactivos y otros criterios de accesibilidad.

## Pruebas

```sh
node --test
```

La aplicación no requiere bibliotecas de ejecución. Los colores se procesan en el navegador.

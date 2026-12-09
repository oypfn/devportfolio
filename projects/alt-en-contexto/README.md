# Alt en contexto

Un laboratorio de texto alternativo con cinco maquetas pequeñas y editables. Permite distinguir entre atributo ausente, atributo vacío y un texto que no aporta un nombre útil al enlace. Cada ejemplo incorpora una intención explícita: la herramienta no intenta adivinarla.

![La maqueta «Icono que abre la reserva» aparece marcada con error porque el icono es el único contenido y tiene alt vacío. El resumen cuenta dos errores, dos avisos y un caso sin hallazgos.](media/demo.jpg)

## Probarlo en dos minutos

Desde esta carpeta, con Python 3:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Abre <http://127.0.0.1:8000>. Se abre **Icono que abre la reserva**: el enlace contiene solo la imagen y su `alt=""` no le da nombre. Escribe **Abrir la reserva** en el campo de texto alternativo. Cambian el resultado, el nombre estimado y el HTML. Ahora selecciona **Icono al lado de «Ver programa»**: el atributo vacío se conserva porque el enlace ya tiene texto.

La comparación de nombres se limita a estas maquetas de `<a><img></a>`, con texto visible y un `aria-label` opcionales. No analiza una URL ni asegura conformidad con WCAG. Tampoco resuelve `aria-labelledby`, referencias externas, contenido generado con CSS u otros estados del DOM. Un caso sin hallazgos significa solo que pasó estas reglas; todavía hay que valorar si el texto explica bien el contenido o la acción. Los ejemplos son ficticios y no se guardan ni se transmiten.

## Pruebas

Con Node.js 20 o posterior:

```sh
node --test tests/audit.test.mjs
```

El módulo `audit.mjs` no depende del navegador. La interfaz actualiza la maqueta, su ejemplo de HTML y el resumen sin recargar la página. Los estados de las tarjetas se distinguen con texto, no solo por color.

# Resultados con contexto

Un catálogo vacío, una búsqueda sin coincidencias y un fallo de carga no significan lo mismo. Esta demo local en JavaScript muestra el estado, el recuento y una acción concreta para recuperarse. Si falla una actualización, conserva la última copia correcta y avisa explícitamente de que podría estar desactualizada.

## Ejecutar

Abre `index.html` directamente en el navegador (sin dependencias) o sirve la carpeta con `python3 -m http.server 8000` y abre `http://localhost:8000`.

### Prueba rápida

1. Carga correcta con tres productos y busca «mesa»: 1 de 3.
2. Busca «bicicleta»: 0 de 3, sin coincidencias. Pulsa **Borrar búsqueda** para recuperar las tres filas.
3. Selecciona la carga correcta con catálogo vacío: 0 de 0, carga correcta. **Cargar datos de ejemplo** restaura el catálogo.
4. Reinicia y simula un fallo: no hay datos cargados. **Reintentar carga** carga el catálogo ficticio.
5. Con tres productos cargados, aplica un fallo: quedan 3 de 3 con la etiqueta **Datos anteriores**. Busca «mesa»: 1 de 3 de la misma copia anterior. Al reintentar, desaparece la advertencia y se conserva la búsqueda.

| Estado | Qué sabemos | Acción contextual |
| --- | --- | --- |
| Catálogo vacío | Se recibió una lista vacía correctamente | Cargar datos de ejemplo |
| Sin coincidencias | Hay productos, pero no responden a la consulta local | Borrar búsqueda |
| Error inicial | No existe copia anterior | Reintentar carga |
| Error de actualización | Hay una copia anterior, incluso si estaba vacía | Reintentar carga |

La consulta se aplica a código, nombre y zona con comparación local insensible a mayúsculas y marcas diacríticas. El modelo no sustituye los datos anteriores ante un fallo simulado.

## Pruebas

```bash
node --test estados.test.cjs interfaz.test.cjs
```

Las pruebas del controlador ejecutan los scripts declarados en el HTML y simulan los eventos de los controles mediante un DOM mínimo. El `role="status"` persistente con `aria-atomic="true"` contiene mensaje, recuento y contexto, sin forzar el foco a otro elemento. Inspirado en la [explicación de W3C sobre mensajes de estado](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html). Se comprueba estructura y contenido del DOM simulado, no anuncios reales de lector de pantalla ni conformidad WCAG completa.

La imagen `media/demo.jpg` resume resultados reales de las pruebas de interacción; no es una captura del navegador. Los datos son sintéticos: no se realizan peticiones, no hay almacenamiento, latencia ni concurrencia. El reintento representa una respuesta correcta simulada.

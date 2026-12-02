# HTTP Status Desk

Un panel estático para resumir registros HTTP pequeños durante el desarrollo. Valida el texto pegado y ayuda a ver dónde se concentran los errores de servidor o la latencia. El ejemplo es sintético; no es una captura de producción.

## Ejecutar

Abre `index.html` directamente en un navegador moderno o sirve esta carpeta en local:

```bash
python3 -m http.server 8000
```

Entra en `http://localhost:8000`. La demo aparece al abrir; escribe `pedidos` en «Filtrar ruta» para aislar las dos respuestas 5xx.

## Entrada

Un evento por línea, con método, ruta, código HTTP y latencia entera en milisegundos:

```text
GET /api/pedidos 200 160
GET /api/pedidos 500 781
POST /api/login 401 103
```

Acepta GET, HEAD, POST, PUT, PATCH, DELETE y OPTIONS; códigos de 100 a 599; rutas desde `/` con caracteres ASCII o codificadas. Ignora líneas vacías y comentarios que empiezan por `#`. No incluye parámetros de consulta en el resumen. El límite es de 150.000 caracteres.

## Decisiones

- Separa validación, agregación y presentación. Agrupa por método y ruta.
- Calcula el p95 mediante rango más próximo y ordena las rutas por fallos 5xx, después por p95. Con muestras pequeñas puede coincidir con el máximo: no es un objetivo de rendimiento.
- Usa DOM seguro por construcción (`textContent`) y no manda ni almacena el registro. Los tres archivos de la interfaz se cargan localmente, sin CDN ni peticiones de análisis.
- No admite directamente formatos de servidor como Apache Combined o JSON de Nginx: primero transforma el registro al formato de cuatro campos. Usa solo registros ficticios o debidamente anonimizados.

## Pruebas

Node.js 18 o posterior, sin dependencias.

```bash
node --test metrics.test.js
```

Incluye pruebas de agregación, límites y eventos de la interfaz, utilizando los scripts declarados en la página real sobre un DOM simulado.

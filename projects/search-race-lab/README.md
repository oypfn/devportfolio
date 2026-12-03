# Search Race Lab

Una demostración interactiva, en español, de un fallo frecuente en buscadores: la respuesta antigua llega la última y sobrescribe el resultado de la consulta más reciente. Los dos paneles reciben exactamente los mismos eventos. El primero aplica todas las respuestas; el segundo aplica solo la asociada a la petición actual.

![Search Race Lab: el panel A aplica la respuesta antigua de «ca» y el panel B conserva la respuesta de «café»](media/search-race-lab.png)

## Reproducir

En esta carpeta, inicia un servidor estático y abre la dirección indicada:

```bash
python3 -m http.server 8000
# http://localhost:8000/
```

Elige un escenario y pulsa **Reproducir**. Se completa en unos 900 ms a velocidad normal. Si reinicias a mitad de la demostración, se cancelan los temporizadores de esa reproducción antes de arrancar la siguiente.

| Escenario | Panel A: sin control | Panel B: con control |
| --- | --- | --- |
| Respuesta fuera de orden | Termina mostrando cinco productos de «ca». | Mantiene los dos resultados de «café». |
| Falla la última búsqueda | Una respuesta anterior oculta el error. | Mantiene el error de «café», la consulta actual. |
| Campo borrado | La respuesta pendiente repuebla el panel. | Permanece vacío. |

En el primer escenario, «ca» sale a **0 ms**; «café» sale a **120 ms** y vuelve a **300 ms**; «ca» vuelve a **900 ms**. Esos son tiempos lógicos del guion, no métricas de rendimiento. La traza indica qué respuesta aplica o ignora cada panel.

## Qué evita el fallo

Cada nueva entrada recibe un ID creciente. El panel protegido condiciona **tanto el éxito como el error** a que el ID de la respuesta siga siendo el actual. Borrar la entrada también actualiza el ID: así se invalida la respuesta pendiente sin confundir «vacío» con «cargando». El control no cancela una petición real ni sustituye la gestión de errores, caché o debounce.

Lectura relacionada: [ignorar resultados que ya no son relevantes, en la documentación de React](https://react.dev/learn/synchronizing-with-effects#fetching-data). Este proyecto usa JavaScript nativo, no React.

## Pruebas y alcance

```bash
node --test race.test.mjs entry.test.mjs
```

Diez pruebas usan un reloj controlado sin demoras reales; una prueba ejecuta la entrada de la app con un DOM simulado. Cubren la secuencia temporal, éxitos y errores obsoletos, el borrado del campo y el reinicio sin eventos residuales.

Los datos son ficticios, las respuestas se simulan con temporizadores y solo hay tres escenarios reproducibles. No existe buscador remoto, no se cargan paquetes ni datos externos, y el laboratorio no envía peticiones con las consultas de la demostración.

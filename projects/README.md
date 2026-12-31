# Proyectos de desarrollo de aplicaciones

Ochenta y nueve proyectos independientes con guía de ejecución, datos de ejemplo y pruebas automatizadas.

| Proyecto | Descripción | Tecnologías |
| --- | --- | --- |
| [Turno Board](turno-board/) | Planifica turnos, incluidos los nocturnos, detecta solapamientos y exporta el calendario filtrado | HTML, CSS, JavaScript |
| [Stockroom API](stockroom-api/) | Gestiona existencias, registra movimientos y permite reintentos sin duplicarlos | Python, SQLite, REST |
| [Ledger Check](ledger-check/) | Concilia transacciones CSV con salidas en texto, JSON o CSV | Python, CSV, JSON |
| [Contrast Lab](contrast-lab/) | Comprueba el contraste de texto y genera CSS para colores de texto y fondo | JavaScript, HTML, CSS |
| [Ruta Mínima](ruta-minima/) | Calcula la ruta más rápida en una red dirigida importada desde CSV | Go, Dijkstra, CSV |
| [CSV Preflight](csv-preflight/) | Valida archivos CSV de inventario y localiza incidencias por línea sin subir archivos | JavaScript, HTML, CSS |
| [JSON Fixture Diff](json-fixture-diff/) | Compara respuestas JSON locales y señala cambios por ruta | Python, JSON |
| [HTTP Status Desk](http-status-desk/) | Analiza registros HTTP locales y compara errores 5xx y latencia p95 por ruta | JavaScript, HTML, CSS |
| [Join Lens](join-lens/) | Visualiza las coincidencias, los NULL y las claves duplicadas de cuatro tipos de JOIN | JavaScript, SQL, SQLite en pruebas |
| [Responsive Overflow QA](responsive-overflow-qa/) | Compara el desborde de documento y el scroll interno de una tabla en tres tamaños | HTML, CSS, JavaScript |
| [Focus Route](focus-route/) | Compara el orden visual y el orden del teclado con una maqueta y su corrección | HTML, CSS Grid, JavaScript |
| [Search Race Lab](search-race-lab/) | Reproduce respuestas de búsqueda fuera de orden y compara el resultado con y sin protección | JavaScript, HTML, CSS |
| [Corte de expedición](dispatch-cutoff-calendar/) | Calcula la fecha de salida según la hora de corte y los cierres de almacén | JavaScript, HTML, CSS |
| [Recepción Delta](receiving-delta/) | Concilia pedidos y recuentos en CSV, JSON o XML sin modificar existencias | Python, HTTP, JavaScript |
| [Píxel a presupuesto](pixel-budget/) | Compara una imagen con una salida WebP y verifica su presupuesto de bytes sin subirla | JavaScript, Canvas, HTML, CSS |
| [Migración en seco](sqlite-dry-run/) | Ensaya una columna y un índice único en SQLite, con detección de colisiones y reversión | Python, SQLite, JavaScript |
| [Precio por unidad](unit-price-check/) | Compara formatos de compra por kilo o litro con aritmética exacta | JavaScript, HTML, CSS |
| [Horas sin duplicar](shift-break-union/) | Calcula la duración de un turno nocturno sin descontar pausas solapadas dos veces | JavaScript, HTML, CSS |
| [Corte UTF-8](utf8-grapheme-budget/) | Ajusta texto a un límite de bytes sin partir grafemas ni emojis | JavaScript, HTML, CSS |
| [Céntimo a céntimo](centimo-a-centimo/) | Reparte un descuento entre líneas sin perder céntimos al redondear | JavaScript, HTML, CSS |
| [Verified Restore](restauracion-verificada/) | Ensaya una restauración SQLite y comprueba el importe y las filas recuperadas | Python, SQLite |
| [Tarifa sin sincronizar](tarifa-sin-sincronizar/) | Distingue discrepancias de importe y revisiones atrasadas al comparar tarifas | Python, JSON |
| [Queue Aging](queue-aging/) | Marca incidencias abiertas al alcanzar el umbral y separa las cerradas y las que esperan al cliente | Node.js, JSON |
| [Release Gates](release-gates/) | Audita una lista de comprobación y señala los requisitos que bloquean la publicación | Python, JSON |
| [Celdas reservadas](celdas-reservadas/) | Exporta recuentos CSV y reserva las celdas que no alcanzan un umbral | Python, CSV |
| [Alt en contexto](alt-en-contexto/) | Compara texto alternativo y nombres de enlace en cinco maquetas editables | JavaScript, HTML, CSS |
| [Pagination Drift Lab](pagination-drift-lab/) | Compara paginación por posición y cursor cuando cambia una lista | Node.js, JavaScript |
| [Bultos sin exceso](bultos-sin-exceso/) | Compara dos repartos de artículos entre cajas sin superar el peso bruto | Node.js, JSON |
| [Timeline UTC](timeline-utc/) | Ordena sucesos de distintas zonas en UTC y detecta horas u offsets incompatibles | Python, JSON Lines, zoneinfo |
| [ETag Replay](etag-replay/) | Mide respuestas HTTP condicionales antes y después de cambiar un catálogo | Node.js, HTTP |
| [Cita con margen](cita-con-margen/) | Busca la primera cita que encaja con el técnico y los márgenes de preparación y limpieza de la cabina | Python, JSON |
| [Lotes por caducidad](lotes-por-caducidad/) | Compara órdenes de preparación por entrada y caducidad excluyendo lotes no aptos | Python, JSON |
| [The Last Seat](the-last-seat/) | Modela una reserva temporal de plaza y prueba dos conexiones a SQLite | Python, SQLite |
| [Butacas sin huecos](butacas-sin-huecos/) | Compara bloques de butacas contiguas y minimiza las nuevas plazas aisladas | JavaScript, HTML, CSS |
| [Form Repair Route](form-repair-route/) | Compara errores genéricos con un resumen enlazado y comprueba el foco del teclado | JavaScript, HTML, CSS |
| [Dependency Waves](dependency-waves/) | Agrupa tareas por dependencias y localiza un ciclo exacto | Python, JSON |
| [Devoluciones por línea](devoluciones-por-linea/) | Valida devoluciones parciales por línea sin tomar unidades de otra línea con el mismo SKU | JavaScript, HTML, CSS |
| [Semana ISO sin saltos](semana-iso-sin-saltos/) | Audita entregas semanales faltantes o duplicadas al cambiar de año ISO | Python, CSV |
| [Config Provenance](config-provenance/) | Rastrea qué capa de configuración fija o restablece cada valor | Python, JSON |
| [Traslados en tránsito](traslados-en-transito/) | Separa existencias en tránsito de recepciones parciales y bloquea excesos | JavaScript, HTML, CSS |
| [Rollout Buckets](rollout-buckets/) | Simula qué grupos estables cambian al mover el umbral de un despliegue | Python, JSON |
| [Trace Window](trace-window/) | Mide tramos solapados de una petición sin contar dos veces el tiempo transcurrido | Rust |
| [Pausa antes de reintentar](pausa-antes-de-reintentar/) | Comprueba si Retry-After cabe en el plazo del cliente | Java |
| [Cambios sin pisarse](cambios-sin-pisarse/) | Combina ediciones independientes sin ocultar conflictos por campo | JavaScript |
| [Bounded Inbox](bounded-inbox/) | Demuestra el comportamiento de un buzón acotado al llenarse o cerrarse | Rust |
| [Tarifa de aquel día](tarifa-de-aquel-dia/) | Audita tarifas por vigencia y señala huecos o solapes | Python, SQLite |
| [Asset Echo](asset-echo/) | Agrupa copias de recursos estáticos por contenido y cuenta bytes repetidos | Node.js, JavaScript |
| [Cache Key Review](cache-key-review/) | Audita claves de caché de CI que comparten entradas de compilación distintas | Rust, TSV |
| [Texto bajo la página](texto-bajo-la-pagina/) | Indica qué páginas de un PDF devuelven texto extraíble, sin OCR | Python, pypdf |
| [Dimensiones a la vista](dimensiones-a-la-vista/) | Localiza atributos de tamaño ausentes o inválidos en imágenes HTML | Python, HTML |
| [Manifest Drift](manifest-drift/) | Compara manifiestos por ruta y señala artefactos añadidos, eliminados o modificados | TypeScript, Node.js |
| [Secuencia a la vista](secuencia-a-la-vista/) | Detecta rangos ausentes y posiciones repetidas por partición en una exportación consecutiva | Python, TSV |
| [Translation Token Check](translation-token-check/) | Comprueba claves y recuentos de variables de interpolación en JSON de idiomas | Node.js, JSON |
| [Threshold Coverage](threshold-coverage/) | Combina recuentos por umbral de latencia entre réplicas sin promediar porcentajes | Rust, TSV |
| [Subtítulos a tiempo](subtitulos-a-tiempo/) | Revisa tiempos y cobertura de subtítulos WebVTT en una pista editorial | Python, WebVTT |
| [Índice a la vista](indice-a-la-vista/) | Compara planes de SQLite y verifica que el orden y las filas no cambian al añadir un índice compuesto | Python, SQLite |
| [Import Replay Ledger](import-replay-ledger/) | Prueba reintentos de recepción en CSV y rechaza lotes en conflicto sin cambiar el total | Python, CSV |
| [Archivo por lotes](archivo-por-lotes/) | Conserva la selección entre filtros y rechaza confirmaciones de archivo desactualizadas | Node.js, HTML, CSS |
| [Redirect Ledger](redirect-ledger/) | Revisa planes de redirección web y detecta cadenas, bucles y destinos finales ausentes | TypeScript, Node.js |
| [Shard Before You Run](shard-before-you-run/) | Compara la carga estimada de los lotes de pruebas antes de ejecutarlos | Python, CSV |
| [Cita a dos horas](cita-a-dos-horas/) | Compara citas entre zonas y señala horas repetidas, inexistentes o con cambio de fecha | Node.js, Intl, HTML, CSS |
| [Ejemplos bajo contrato](ejemplos-bajo-contrato/) | Contrasta ejemplos de una respuesta OpenAPI con un subconjunto del esquema declarado | Node.js, OpenAPI |
| [Outbox Replay Lab](outbox-replay-lab/) | Demuestra escrituras atómicas en la bandeja de salida y un reintento sin duplicar el efecto en SQLite | Python, SQLite |
| [Cupos sin pasarse](cupos-sin-pasarse/) | Reparte existencias entre canales sin tocar la reserva fija | JavaScript, HTML, CSS |
| [Failure Window](failure-window/) | Distingue las comprobaciones ausentes de los fallos consecutivos registrados en series sintéticas | Node.js, JSON |
| [Run Budget](run-budget/) | Compara estimaciones de la siguiente fase sin consumir la reserva de limpieza | Python, JSON |
| [Campos por motivo](campos-por-motivo/) | Conserva los valores comunes del formulario y excluye del JSON los campos del motivo anterior | JavaScript, HTML, CSS |
| [Totales que cuadran](totales-que-cuadran/) | Verifica páginas y subtotales aunque coincida el total general | Node.js, JSON |
| [Route Match](route-match/) | Previsualiza coincidencias exactas y prefijos por segmentos, y rechaza reglas normalizadas duplicadas | Rust, TSV |
| [Tabla ordenada](tabla-ordenada/) | Compara orden numérico y léxico, conserva empates y actualiza el estado de la columna activa | HTML, CSS, JavaScript |
| [Retention Preview](retention-preview/) | Previsualiza la retención de copias por día UTC con reservas manuales y protección ante fallos | Python, JSON |
| [Portable Paths](portable-paths/) | Audita un manifiesto de archivos para detectar colisiones de mayúsculas ASCII y ciertos problemas de nombres en Windows | Rust, text manifests |
| [Resultados con contexto](resultados-con-contexto/) | Distingue catálogos vacíos, búsquedas sin coincidencias y errores de carga, conservando resultados anteriores identificados | HTML, CSS, JavaScript |
| [Páginas sin perder el filtro](paginas-sin-perder-el-filtro/) | Recupera la categoría y página desde la URL, conserva parámetros ajenos y evita entradas de historial duplicadas | HTML, CSS, JavaScript |
| [Bounded Report Reader](bounded-report-reader/) | Lee JSON Lines locales con límite de bytes por registro y emite el resumen solo tras llegar al fin sin errores | Python, JSON Lines |
| [Build Target Matrix](build-target-matrix/) | Concilia combinaciones previstas de CI con resultados observados y distingue ausencias, ambigüedades e imprevistos | Rust, TSV |
| [Borrador sin perder cambios](borrador-sin-perder-cambios/) | Separa borradores y valores guardados y exige una decisión explícita antes de descartar al cambiar de registro | HTML, CSS, JavaScript |
| [Saldo a fecha de corte](saldo-a-fecha-de-corte/) | Reconstruye saldos ficticios con un corte efectivo y otro de fecha de registro | Python, SQLite, JSON |
| [Byte Range Lab](byte-range-lab/) | Modela selecciones de un único rango HTTP de bytes frente a una longitud conocida | Rust, HTTP |
| [Orden sin arrastrar](orden-sin-arrastrar/) | Reordena una cola de tareas con controles explícitos, límites y mensajes de estado | HTML, CSS, JavaScript |
| [SQLite Lock Budget](sqlite-lock-budget/) | Demuestra la contención de escritura en SQLite y un reintento explícito tras liberar la transacción, con resultados persistidos comprobados | Python, SQLite |
| [Version Order Lab](version-order-lab/) | Compara el orden textual y la precedencia de versionado semántico, validando las etiquetas | Rust |
| [Detalles sin perder contexto](detalles-sin-perder-contexto/) | Conserva los detalles abiertos por pedido al filtrar y sincroniza su visibilidad con el estado expandido | HTML, CSS, JavaScript |
| [Una activa, historial intacto](una-activa-historial-intacto/) | Limita cada recurso a una asignación activa, conserva el historial y revierte reemplazos fallidos | Python, SQLite |
| [Retry Eligibility Matrix](retry-eligibility-matrix/) | Clasifica reintentos HTTP hipotéticos según semántica del método, evidencia explícita y posibilidad de reproducir la petición | Rust, HTTP |
| [Deshacer sin borrar cambios posteriores](deshacer-sin-borrar-cambios-posteriores/) | Deshace el archivo de una tarea por ID y revisión sin borrar cambios posteriores independientes | HTML, CSS, JavaScript |
| [Foreign Key Preflight](foreign-key-preflight/) | Detecta infracciones de claves foráneas existentes en SQLite, independientemente de la protección de nuevas escrituras | Python, SQLite |
| [Vary Variant Lab](vary-variant-lab/) | Compara campos HTTP nominados por Vary, distinguiendo coincidencias exactas, ausencia, comodín y revisión semántica | Rust, HTTP |
| [Guardar sin perder ediciones](guardar-sin-perder-ediciones/) | Confirma solo el valor enviado del formulario, conserva ediciones posteriores y recalcula los cambios pendientes | HTML, CSS, JavaScript |

Cada guía incluye instrucciones para ejecutar las pruebas desde la carpeta del proyecto.

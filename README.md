# Developer Portfolio

A responsive portfolio site to present selected software projects, technical interests and contact information.

## Proyectos destacados

- **[StockFlow](https://github.com/oypfn/stockflow-inventory)** · Aplicación de inventario con React y TypeScript.
- **[Stockroom API](projects/stockroom-api/)** · API REST con Python y SQLite para gestionar existencias y registrar movimientos sin duplicarlos al reintentar.
- **[JSON Fixture Diff](projects/json-fixture-diff/)** · Herramienta en Python para comparar respuestas JSON y detectar cambios de tipo antes de integrar una API.

- **[Join Lens](projects/join-lens/)** · Laboratorio visual de SQL para rastrear coincidencias y claves duplicadas.
- **[Focus Route](projects/focus-route/)** · Comparación de navegación con teclado antes y después de corregir el orden del HTML.

## Application projects

| Project | What it does | Stack |
| --- | --- | --- |
| [Turno Board](projects/turno-board/) | Schedules day and overnight shifts, checks conflicts and exports filtered CSVs | JavaScript, HTML, CSS |
| [Stockroom API](projects/stockroom-api/) | Tracks inventory, filters low stock and records retry-safe movements | Python, SQLite, OpenAPI |
| [Ledger Check](projects/ledger-check/) | Reconciles CSV transactions with configurable tolerance and JSON or CSV reports | Python, CSV, JSON |
| [Contrast Lab](projects/contrast-lab/) | Checks text contrast, previews color pairs and generates CSS | JavaScript, HTML, CSS |
| [Ruta Mínima](projects/ruta-minima/) | Finds the fastest route through a directed network from CSV | Go, Dijkstra, CSV |
| [CSV Preflight](projects/csv-preflight/) | Validates local inventory CSVs and pinpoints import errors by line | JavaScript, HTML, CSS |
| [JSON Fixture Diff](projects/json-fixture-diff/) | Compares local JSON fixtures and reports structural changes by path | Python, JSON |
| [HTTP Status Desk](projects/http-status-desk/) | Summarizes local HTTP logs and compares 5xx errors and p95 latency by route | JavaScript, HTML, CSS |
| [Join Lens](projects/join-lens/) | Shows where each SQL JOIN result comes from, including duplicates and NULL keys | JavaScript, SQL, SQLite tests |
| [Focus Route](projects/focus-route/) | Compares actual keyboard focus against visual order in two checkout examples | HTML, CSS Grid, JavaScript |
| [Responsive Overflow QA](projects/responsive-overflow-qa/) | Detects page-level overflow separately from intended table scrolling | HTML, CSS, JavaScript |
| [Search Race Lab](projects/search-race-lab/) | Replays out-of-order search responses and compares two result-handling strategies | JavaScript, HTML, CSS |
| [Corte de expedición](projects/dispatch-cutoff-calendar/) | Calculates the dispatch date from cutoff time and warehouse closures | JavaScript, HTML, CSS |
| [Recepción Delta](projects/receiving-delta/) | Reconciles expected and received inventory from CSV, JSON or XML | Python, HTTP, JavaScript |
| [Píxel a presupuesto](projects/pixel-budget/) | Compares an image with its WebP output against a byte budget without uploading it | JavaScript, Canvas, HTML, CSS |
| [Migración en seco](projects/sqlite-dry-run/) | Tests a new SQLite column and unique index, detects collisions and rolls back | Python, SQLite, JavaScript |
| [Precio por unidad](projects/unit-price-check/) | Compares package prices per kilo or liter using exact arithmetic | JavaScript, HTML, CSS |
| [Horas sin duplicar](projects/shift-break-union/) | Calculates overnight shift duration without subtracting overlapping breaks twice | JavaScript, HTML, CSS |
| [Corte UTF-8](projects/utf8-grapheme-budget/) | Fits text within a byte limit without splitting graphemes or emojis | JavaScript, HTML, CSS |
| [Céntimo a céntimo](projects/centimo-a-centimo/) | Allocates an order discount across items without losing cents to rounding | JavaScript, HTML, CSS |
| [Verified Restore](projects/restauracion-verificada/) | Rehearses a SQLite restore and verifies the recovered rows and order total | Python, SQLite |
| [Tarifa sin sincronizar](projects/tarifa-sin-sincronizar/) | Distinguishes price mismatches from stale revisions when comparing published rates | Python, JSON |
| [Queue Aging](projects/queue-aging/) | Flags open support tickets at an inclusive age threshold and separates closed and waiting tickets | Node.js, JSON |
| [Release Gates](projects/release-gates/) | Audits a release checklist and identifies prerequisites that block publication | Python, JSON |
| [Celdas reservadas](projects/celdas-reservadas/) | Exports grouped CSV counts while suppressing cells below a threshold | Python, CSV |
| [Alt en contexto](projects/alt-en-contexto/) | Reviews image alt text and link names in five editable examples | JavaScript, HTML, CSS |
| [Pagination Drift Lab](projects/pagination-drift-lab/) | Compares offset and cursor pagination after a list changes | Node.js, JavaScript |
| [Bultos sin exceso](projects/bultos-sin-exceso/) | Compares two parcel packing plans under a gross weight limit | Node.js, JSON |
| [Timeline UTC](projects/timeline-utc/) | Orders multi-source incident events in UTC and flags inconsistent local times or offsets | Python, JSON Lines, zoneinfo |
| [ETag Replay](projects/etag-replay/) | Measures conditional HTTP responses before and after a catalog change | Node.js, HTTP |
| [Cita con margen](projects/cita-con-margen/) | Finds the first appointment that fits staff availability and room setup and cleanup | Python, JSON |
| [Lotes por caducidad](projects/lotes-por-caducidad/) | Compares receipt-order and expiry-order picking plans while excluding ineligible lots | Python, JSON |
| [The Last Seat](projects/the-last-seat/) | Models an expiring seat hold and tests claims from two SQLite connections | Python, SQLite |
| [Butacas sin huecos](projects/butacas-sin-huecos/) | Compares contiguous seat blocks and minimizes newly isolated empty seats | JavaScript, HTML, CSS |
| [Form Repair Route](projects/form-repair-route/) | Compares generic form errors with a linked summary and real keyboard focus | JavaScript, HTML, CSS |
| [Dependency Waves](projects/dependency-waves/) | Plans dependency-safe task waves and reports an exact cycle | Python, JSON |
| [Devoluciones por línea](projects/devoluciones-por-linea/) | Validates partial returns by order line without borrowing units from a matching SKU | JavaScript, HTML, CSS |
| [Semana ISO sin saltos](projects/semana-iso-sin-saltos/) | Audits missing and duplicate weekly deliveries across ISO week-year boundaries | Python, CSV |
| [Config Provenance](projects/config-provenance/) | Traces which settings layer sets or resets each value | Python, JSON |
| [Traslados en tránsito](projects/traslados-en-transito/) | Separates stock in transit from partial receipts and blocks over-receipt | JavaScript, HTML, CSS |
| [Rollout Buckets](projects/rollout-buckets/) | Previews which stable feature-flag buckets change when a rollout threshold moves | Python, JSON |
| [Trace Window](projects/trace-window/) | Explains overlapping child spans in one request without double-counting wall time | Rust |
| [Pausa antes de reintentar](projects/pausa-antes-de-reintentar/) | Checks whether a server’s Retry-After fits a client deadline | Java |
| [Cambios sin pisarse](projects/cambios-sin-pisarse/) | Combines independent offline edits while exposing conflicting field changes | JavaScript |
| [Bounded Inbox](projects/bounded-inbox/) | Shows how a bounded inbox responds when full or disconnected | Rust |
| [Tarifa de aquel día](projects/tarifa-de-aquel-dia/) | Audits historical orders against effective date ranges and flags gaps or overlaps | Python, SQLite |
| [Asset Echo](projects/asset-echo/) | Groups repeated static assets by content and counts repeated logical bytes | Node.js, JavaScript |
| [Cache Key Review](projects/cache-key-review/) | Audits proposed CI cache keys for differing build inputs | Rust, TSV |
| [Texto bajo la página](projects/texto-bajo-la-pagina/) | Reports which PDF pages yield usable text without running OCR | Python, pypdf |
| [Dimensiones a la vista](projects/dimensiones-a-la-vista/) | Flags missing or invalid HTML image dimensions by source line | Python, HTML |
| [Manifest Drift](projects/manifest-drift/) | Compares build manifests by path and reports added, removed or changed artifacts | TypeScript, Node.js |
| [Secuencia a la vista](projects/secuencia-a-la-vista/) | Reports missing ranges and repeated positions by partition in a dense export | Python, TSV |
| [Translation Token Check](projects/translation-token-check/) | Checks locale JSON keys and counts of interpolation placeholders | Node.js, JSON |
| [Threshold Coverage](projects/threshold-coverage/) | Combines exact latency-threshold counts across replicas without averaging percentages | Rust, TSV |
| [Subtítulos a tiempo](projects/subtitulos-a-tiempo/) | Checks WebVTT cue timing and coverage for a single editorial track | Python, WebVTT |
| [Índice a la vista](projects/indice-a-la-vista/) | Compares SQLite query plans and verifies identical ordered results after adding a composite index | Python, SQLite |
| [Import Replay Ledger](projects/import-replay-ledger/) | Tests CSV receipt retries and rejects conflicting batches without changing the total | Python, CSV |
| [Archivo por lotes](projects/archivo-por-lotes/) | Preserves bulk selection across filters and rejects stale archive previews | Node.js, HTML, CSS |
| [Redirect Ledger](projects/redirect-ledger/) | Audits website redirect plans for chains, loops and missing final routes | TypeScript, Node.js |
| [Shard Before You Run](projects/shard-before-you-run/) | Compares estimated CI test-shard loads before running suites | Python, CSV |
| [Cita a dos horas](projects/cita-a-dos-horas/) | Compares appointment times across zones and flags repeated, skipped and cross-date times | Node.js, Intl, HTML, CSS |
| [Ejemplos bajo contrato](projects/ejemplos-bajo-contrato/) | Checks inline OpenAPI response examples against the declared schema subset | Node.js, OpenAPI |
| [Outbox Replay Lab](projects/outbox-replay-lab/) | Demonstrates atomic outbox writes and a replay without a duplicate SQLite effect | Python, SQLite |
| [Cupos sin pasarse](projects/cupos-sin-pasarse/) | Allocates inventory across channels without using the fixed reserve | JavaScript, HTML, CSS |
| [Failure Window](projects/failure-window/) | Separates missing job checks from consecutive recorded failures in synthetic timelines | Node.js, JSON |
| [Run Budget](projects/run-budget/) | Compares next-phase estimates while preserving a fixed cleanup reserve | Python, JSON |
| [Campos por motivo](projects/campos-por-motivo/) | Keeps shared form values while excluding fields from the previous reason in a JSON preview | JavaScript, HTML, CSS |
| [Totales que cuadran](projects/totales-que-cuadran/) | Audits report coverage and grouped subtotals even when the grand total matches | Node.js, JSON |
| [Route Match](projects/route-match/) | Previews exact and longest segment-prefix route matches and rejects duplicate normalized rules | Rust, TSV |
| [Tabla ordenada](projects/tabla-ordenada/) | Compares numeric and lexical sorting, preserves ties and updates active column state | HTML, CSS, JavaScript |
| [Retention Preview](projects/retention-preview/) | Previews backup retention decisions by UTC day with manual holds and failure safeguards | Python, JSON |
| [Portable Paths](projects/portable-paths/) | Audits a file manifest for ASCII case collisions and selected Windows naming issues | Rust, text manifests |
| [Resultados con contexto](projects/resultados-con-contexto/) | Distinguishes empty catalogs, no matches and load errors while preserving clearly labelled prior results | HTML, CSS, JavaScript |
| [Páginas sin perder el filtro](projects/paginas-sin-perder-el-filtro/) | Restores category and page from a catalog URL while preserving unrelated parameters and avoiding duplicate history entries | HTML, CSS, JavaScript |
| [Bounded Report Reader](projects/bounded-report-reader/) | Reads local JSON Lines with a per-record byte limit and emits a summary only after clean EOF | Python, JSON Lines |
| [Build Target Matrix](projects/build-target-matrix/) | Reconciles planned CI target tuples with observed results, separating missing, ambiguous and unexpected outcomes | Rust, TSV |
| [Borrador sin perder cambios](projects/borrador-sin-perder-cambios/) | Separates local drafts from saved values and requires an explicit discard decision before switching records | HTML, CSS, JavaScript |
| [Saldo a fecha de corte](projects/saldo-a-fecha-de-corte/) | Reconstructs synthetic balances at an effective cutoff using a separate recording-date cutoff | Python, SQLite, JSON |
| [Byte Range Lab](projects/byte-range-lab/) | Models single HTTP byte-range selections against a known representation length | Rust, HTTP |
| [Orden sin arrastrar](projects/orden-sin-arrastrar/) | Reorders a task queue with explicit move buttons, boundary controls and contextual status | HTML, CSS, JavaScript |
| [SQLite Lock Budget](projects/sqlite-lock-budget/) | Demonstrates SQLite write contention and an explicit post-release retry with measured persisted outcomes | Python, SQLite |
| [Version Order Lab](projects/version-order-lab/) | Compares string order and Semantic Versioning precedence while validating version labels | Rust |
| [Detalles sin perder contexto](projects/detalles-sin-perder-contexto/) | Preserves per-order disclosure intent across filters while keeping visible details and expanded state synchronized | HTML, CSS, JavaScript |
| [Una activa, historial intacto](projects/una-activa-historial-intacto/) | Enforces at most one active assignment per resource while retaining historical rows and rolling back failed replacements | Python, SQLite |
| [Retry Eligibility Matrix](projects/retry-eligibility-matrix/) | Classifies synthetic HTTP retry eligibility by method semantics, explicit evidence, and request replayability | Rust, HTTP |
| [Deshacer sin borrar cambios posteriores](projects/deshacer-sin-borrar-cambios-posteriores/) | Reverses one task archive by ID and revision without discarding later independent changes | HTML, CSS, JavaScript |
| [Foreign Key Preflight](projects/foreign-key-preflight/) | Reports existing SQLite foreign-key violations separately from enforcement of new writes, using a local read-only audit | Python, SQLite |
| [Vary Variant Lab](projects/vary-variant-lab/) | Compares nominated HTTP request fields for a synthetic stored response, separating exact matches, absence mismatches, wildcard and semantic review | Rust, HTTP |
| [Guardar sin perder ediciones](projects/guardar-sin-perder-ediciones/) | Confirms only the submitted form snapshot while preserving later edits and recalculating unsaved changes | HTML, CSS, JavaScript |

Each project has a setup guide, runnable examples and automated tests. See the [project directory](projects/) for details.

## Contact
**Rayane Achou · Bilbao, Spain**

- [Connect on LinkedIn](https://www.linkedin.com/in/rayane-achou-9790b93b9/)
- [GitHub profile](https://github.com/oypfn)

## Run locally
```bash
npm install
npm run dev
npm run build
npm run lint
```

## Features
- Responsive section-based layout
- Selected projects linked to their source files and run guides
- About, skills and contact sections
- No third-party analytics or tracking

## Deployment
Build with `npm run build` and publish `dist` using GitHub Pages, Netlify or Vercel. Configure the Vite base path for repository-subpath deployments.

No license has been selected.

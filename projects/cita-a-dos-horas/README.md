# Cita a dos horas

Una invitación dice «01:30 en Nueva York». El 1 de noviembre de 2026 puede referirse a **dos instantes distintos**: 06:30 o 07:30 en Madrid. En vez de elegir por el usuario, esta herramienta muestra ambas opciones con el desfase UTC. Si la hora no existe, la indica sin moverla automáticamente. Si la fecha cambia en destino, muestra el día local y la diferencia de días.

![Dos opciones: 01:30 de Nueva York equivale a 06:30 o 07:30 de Madrid, según el desfase](media/demo.jpg)

## Probarlo localmente

Requiere Node.js 24 con datos de zonas horarias de ICU. No hay paquetes que instalar.

```sh
node servidor.mjs
```

Abre <http://127.0.0.1:8080/>. La página ya muestra la hora repetida; los enlaces permiten comparar con una hora inexistente y con un cambio de fecha. También puedes cambiar la fecha, la hora y las zonas en el formulario. Puedes elegir otro puerto con `PORT=8081 node servidor.mjs`.

| Caso de ejemplo | Resultado |
| --- | --- |
| 01/11/2026 · 01:30 Nueva York → Madrid | 06:30 y 07:30 el mismo día |
| 08/03/2026 · 02:30 Nueva York → Madrid | No existe |
| 21/12/2026 · 23:30 Madrid → Tokio | 22/12/2026 · 07:30 (+1 día) |

El mismo cálculo sale en JSON en `/comparacion.json`, con parámetros `dia`, `hora`, `origen` y `destino`. La interfaz es HTML renderizado en el servidor; el formulario funciona sin JavaScript en el navegador.

```sh
node --test prueba.test.mjs
```

## Decisión técnica

Convertir un instante a una zona siempre da una hora local, pero recorrer el camino inverso puede dar cero, uno o varios instantes. Para seis zonas de ejemplo y fechas de 2020 a 2035, enumeramos minutos UTC en una ventana de ±24 h y conservamos solamente los que coinciden exactamente con la fecha y hora de origen usando `Intl.DateTimeFormat.formatToParts`. El coste está acotado: una búsqueda de 2881 minutos por consulta. Los casos con desfase de media hora no se redondean. El cambio de día compara fechas civiles, no horas transcurridas.

La respuesta depende de los datos IANA incluidos en el entorno de ejecución; no se congelan reglas futuras. Es una utilidad local con precisión de un minuto, no un motor histórico de calendarios, no guarda citas ni envía invitaciones. No se ha hecho una auditoría de accesibilidad.

Referencias: [ECMA-402: formatToParts](https://tc39.es/ecma402/#sec-intl.datetimeformat.prototype.formattoparts), [IANA: teoría de la base de zonas](https://data.iana.org/time-zones/tzdb/theory.html).

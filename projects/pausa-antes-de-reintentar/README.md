# Pausa antes de reintentar

Simula una decisión de soporte sin enviar solicitudes. Si un servicio responde
429 o 503 con `Retry-After`, calcula la primera hora sugerida y comprueba si
cabe en el plazo del cliente. El ejemplo se limita a GET y HEAD de forma
deliberada; no interpreta un POST como seguro para repetir.

![Ejemplo: un 503 con 30 segundos cabe en el plazo; un 429 con 90 segundos no.](media/demo.jpg)

```sh
java Pausa.java --demo
java Pausa.java --test
java Pausa.java GET 503 2026-12-15T10:00:00Z 2026-12-15T10:01:00Z 'Tue, 15 Dec 2026 10:00:20 GMT'
```

Java 21, sin bibliotecas externas. Lee segundos no negativos o una fecha
HTTP en el formato GMT actual conforme a [RFC 9110 §10.2.3](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3).
No admite los formatos de fecha HTTP obsoletos. Si la fecha ya pasó, la
primera hora posible es la hora de recepción. Una cabecera ausente o inválida
no genera un tiempo inventado. Llegar exactamente al límite se acepta en la
simulación: un cliente real debería reservar tiempo para ejecutar la petición.

Esto no es una política de producción: no envía tráfico, no administra
intentos, concurrencia ni presupuestos compartidos entre clientes.

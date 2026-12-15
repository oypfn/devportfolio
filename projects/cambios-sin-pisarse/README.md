# Cambios sin pisarse

Una persona cambia el nombre de un taller sin conexión. Otra cambia la sala.
Al recuperar la conexión no hay por qué perder ninguno de los cambios.
Pero si ambas cambian la hora a valores distintos, hace falta decidir.

![Título local y sala remota se conservan; 17:00 frente a 18:00 queda pendiente.](media/demo.jpg)

```sh
node fusion.mjs demo.json
node --test fusion.test.mjs
```

JavaScript sin dependencias, Node.js 20+. La versión base debe ser la
copia común de la que partieron ambos cambios. Para cada campo, las
versiones iguales coinciden; si solo cambió una, prevalece esa; si ambas
cambiaron distinto, conserva base, local y remoto sin elegir por el usuario.

Salida 0: propuesta sin conflictos. 1: necesita revisión, aunque incluye
los cambios independientes propuestos. 2: entrada inválida. El programa
no guarda nada. Es una demostración de edición local con un esquema
fijo, no un motor de sincronización, validación de horarios ni CRDT.

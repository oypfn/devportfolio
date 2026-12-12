# Butacas sin huecos

Demo local para comparar dos maneras de sentar a un grupo en una sala ficticia: escoger las primeras butacas contiguas libres o buscar un bloque que deje menos butacas sueltas. No vende, reserva ni guarda butacas.

![Captura de la sala editable en el navegador: para dos personas, A1–A2 deja A3 sola; A5–A6 no crea huecos.](media/demo.jpg)

## Probar la sala

Desde esta carpeta, ejecuta:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Abre [http://127.0.0.1:8000](http://127.0.0.1:8000). Selecciona de 2 a 6 personas y pulsa una butaca para alternar su ocupación. Tab permite recorrer los controles; Espacio o Intro activan una butaca. **Restaurar ejemplo** recupera los datos ficticios iniciales.

Con dos personas el primer bloque es **A1–A2** y deja **A3** sola, entre el nuevo grupo y A4, que ya estaba ocupada. **A5–A6** no deja ningún hueco nuevo. Cambia a seis personas para ver qué ocurre cuando no cabe el grupo.

## Cómo decide

1. Enumera los bloques contiguos libres que caben enteros en una fila.
2. Para cada candidato, simula ocupar el bloque sobre una copia. Cuenta las plazas libres que quedan sin una plaza libre vecina, excluyendo las que ya estaban aisladas. Los dos extremos de una fila actúan como límites.
3. Recomienda el bloque que menos huecos nuevos deja. Si hay empate, prefiere el centro de su fila, luego el orden de las filas y por último la plaza más a la izquierda.

Es una comparación para **una decisión cada vez**. No predice cómo llegarán futuros grupos ni valora la distancia a la pantalla o el precio de los asientos. Los distintos estados se distinguen con texto, bordes y estilo además del color.

## Pruebas

Con Node.js 20 o posterior:

```sh
node --test tests/*.test.mjs
```

Once pruebas cubren grupos sin sitio, bordes, huecos existentes, empates, validación e inmutabilidad. Una de ellas enumera 256 planos de ocho plazas para cada tamaño de grupo de dos a seis.

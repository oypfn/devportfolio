# Semana ISO sin saltos

Una auditoría local para detectar entregas semanales que faltan o están duplicadas. Lee un CSV de recuentos por serie, construye el calendario esperado y compara cada pareja **serie + semana ISO**. Nunca modifica el CSV.

![Demo real de la auditoría: pedidos falta en la semana 53 y envíos tiene cero filas; envíos aparece duplicado en la primera semana del año siguiente.](media/demo.jpg)

## Pruébalo

Necesitas Python 3.10 o posterior. No hay paquetes que instalar.

```bash
python3 semanas.py datos/demo.csv \
  --inicio 2026-W52 --fin 2027-W01 --serie pedidos --serie envios
```

La demo usa datos sintéticos. El resultado tiene **6 entregas esperadas y 4 correctas**:

- En **2026-W53** falta el registro de **pedidos**, pero **envíos** se entregó con **0 filas**. Cero no es lo mismo que una entrega que falta.
- En **2027-W01** aparecen dos registros de **envíos** en las líneas **6 y 7**. El informe no los suma ni elige uno por su cuenta.
- La semana 53 no se añade por defecto todos los años. Los lunes se calculan con el calendario ISO: el 1 de enero de 2027 todavía pertenece a **2026-W53**; **2027-W01** empieza el 4 de enero.

Añade `--json` para leer el informe desde otro programa. Usa `datos/completo.csv` con los mismos argumentos para probar la variante sin incidencias.

## Usa tus propios recuentos

- CSV UTF-8 (admite BOM), separado por comas, con cabecera exacta `serie,semana,filas`. Una fila por entrega, aunque el recuento sea 0.
- Usa `AAAA-Wss`, con dos dígitos en la semana, y recuentos enteros de 0 a 999999999999. Declara previamente todas las series que esperas con `--serie`; la herramienta no intenta deducirlas del fichero. Los identificadores admiten minúsculas ASCII, dígitos, guiones y guiones bajos.
- El intervalo incluye las dos semanas indicadas. Los registros válidos de otras semanas se cuentan aparte; las filas inválidas se señalan por número de línea física (última línea del registro si abarca varias líneas).
- El código de salida es **0** si está completo, **1** si hay faltantes, duplicados o registros rechazados, y **2** si el archivo o la configuración no permiten auditar. El límite es de 520 semanas, 64 series y 100 000 registros CSV.
- No comprueba que las cifras de origen sean correctas, ni decide qué duplicado corresponde a cada entrega. No se conecta a servicios ni procesa datos personales.

## Pruebas

```bash
python3 -m unittest discover -s tests -v
```

Cubren el cambio de año con y sin semana 53, semanas inexistentes, cero frente a falta, duplicados, filas inválidas, intervalo y ejecución por CLI en los tres códigos de salida.

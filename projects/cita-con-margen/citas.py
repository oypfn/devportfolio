"""Busca citas que respeten la agenda del técnico y la ocupación de la cabina."""

import argparse
import json
import re
import sys
from pathlib import Path

RELOJ = re.compile(r"[0-9]{2}:[0-9]{2}")


def minuto(hora):
    if not isinstance(hora, str) or RELOJ.fullmatch(hora) is None:
        raise ValueError("horario no válido: se esperaba HH:MM")
    h, m = map(int, hora.split(":"))
    if m > 59 or h > 24 or (h == 24 and m != 0):
        raise ValueError(f"hora fuera de rango: {hora}")
    return h * 60 + m


def reloj(t):
    return f"{t // 60:02}:{t % 60:02}"


def intervalo(valor):
    if not isinstance(valor, list) or len(valor) != 2:
        raise ValueError("intervalo no válido: se esperaban dos horas")
    a, b = map(minuto, valor)
    if a >= b:
        raise ValueError("cada intervalo debe avanzar dentro del mismo día")
    return a, b


def agenda(valor):
    if not isinstance(valor, list):
        raise ValueError("cada agenda debe ser una lista de intervalos")
    return [intervalo(item) for item in valor]


def entero(valor, minimo, campo):
    if type(valor) is not int or not minimo <= valor <= 1440:
        raise ValueError(f"{campo}: se esperaba un entero entre {minimo} y 1440")
    return valor


def libre(a, b, ocupaciones):
    # Intervalos semiabiertos: terminar a las 10:35 no ocupa el minuto 10:35.
    return not any(a < fin and inicio < b for inicio, fin in ocupaciones)


def buscar(datos, sin_margen=False):
    campos = {"apertura", "tecnico", "cabina", "duracion", "preparacion", "limpieza", "paso"}
    if not isinstance(datos, dict) or datos.keys() != campos:
        raise ValueError("campos requeridos: " + ", ".join(sorted(campos)))
    abre, cierra = intervalo(datos["apertura"])
    tecnico, cabina = agenda(datos["tecnico"]), agenda(datos["cabina"])
    duracion = entero(datos["duracion"], 1, "duracion")
    prep = entero(datos["preparacion"], 0, "preparacion")
    limpieza = entero(datos["limpieza"], 0, "limpieza")
    paso = entero(datos["paso"], 1, "paso")
    if sin_margen:
        prep = limpieza = 0
    primero = ((abre + prep + paso - 1) // paso) * paso
    ultimo = cierra - duracion - limpieza
    for inicio in range(primero, ultimo + 1, paso):
        fin = inicio + duracion
        if libre(inicio, fin, tecnico) and libre(inicio - prep, fin + limpieza, cabina):
            return {"cita": [reloj(inicio), reloj(fin)],
                    "cabina": [reloj(inicio - prep), reloj(fin + limpieza)]}
    return None


def main(argv=None):
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("agenda", type=Path, help="agenda local en formato JSON")
    cli.add_argument("--sin-margen", action="store_true", help="simula ignorar la preparación y limpieza")
    cli.add_argument("--json", action="store_true", help="devuelve JSON para integrar con otros programas")
    args = cli.parse_args(argv)
    try:
        resultado = buscar(json.loads(args.agenda.read_text(encoding="utf-8")), args.sin_margen)
    except (OSError, ValueError, UnicodeError) as exc:
        print(f"Agenda no válida: {exc}", file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps(resultado, ensure_ascii=False))
    elif resultado is None:
        print("No hay una cita que encaje.")
    else:
        print("Primera cita:", "–".join(resultado["cita"]))
        print("Cabina ocupada:", "–".join(resultado["cabina"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())

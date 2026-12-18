"""Comprueba la continuidad de exportaciones de secuencias declaradas."""
import argparse
from collections import Counter
import csv
import json
from pathlib import Path
import re
import sys

MAX_POS = 2**63 - 1
NAME = re.compile(r"[A-Za-z0-9._-]{1,48}")
POS = re.compile(r"(?:0|[1-9][0-9]{0,18})")


def filas(ruta, cabecera):
    with ruta.open(encoding="utf-8-sig", newline="") as fichero:
        lector = csv.reader(fichero, delimiter="\t", quoting=csv.QUOTE_NONE)
        if next(lector, None) != cabecera:
            raise ValueError(f"{ruta.name}:1: cabecera esperada: {', '.join(cabecera)}")
        for campos in lector:
            lugar = f"{ruta.name}:{lector.line_num}"
            if len(campos) != len(cabecera):
                raise ValueError(f"{lugar}: número de columnas incorrecto")
            if not NAME.fullmatch(campos[0]):
                raise ValueError(f"{lugar}: identificador de partición no válido")
            yield lugar, campos


def posicion(valor, lugar):
    if not POS.fullmatch(valor) or int(valor) > MAX_POS:
        raise ValueError(f"{lugar}: posición entera no válida: {valor!r}")
    return int(valor)


def auditar(limites, registros):
    ventanas = {}
    for lugar, (nombre, a, b) in filas(limites, ["particion", "desde", "hasta"]):
        inicio, fin = posicion(a, lugar), posicion(b, lugar)
        if inicio > fin:
            raise ValueError(f"{lugar}: el inicio supera el fin")
        if nombre in ventanas:
            raise ValueError(f"{lugar}: partición repetida en los límites: {nombre}")
        ventanas[nombre] = inicio, fin
    if not ventanas:
        raise ValueError(f"{limites.name}: debe declarar al menos una partición")
    recuentos = {nombre: Counter() for nombre in ventanas}
    for lugar, (nombre, dato) in filas(registros, ["particion", "posicion"]):
        if nombre not in ventanas:
            raise ValueError(f"{lugar}: partición no declarada: {nombre}")
        n = posicion(dato, lugar)
        inicio, fin = ventanas[nombre]
        if not inicio <= n <= fin:
            raise ValueError(f"{lugar}: posición {n} fuera de [{inicio}, {fin}]")
        recuentos[nombre][n] += 1
    resultado = []
    for nombre in sorted(ventanas):
        inicio, fin = ventanas[nombre]
        siguiente = inicio
        huecos, repetidas = [], []
        for n, veces in sorted(recuentos[nombre].items()):
            if siguiente < n:
                huecos.append([siguiente, n - 1])
            if veces > 1:
                repetidas.append({"posicion": n, "apariciones": veces})
            siguiente = n + 1
        if siguiente <= fin:
            huecos.append([siguiente, fin])
        resultado.append({
            "particion": nombre, "desde": inicio, "hasta": fin,
            "faltantes": huecos, "posiciones_repetidas": repetidas,
        })
    return resultado


def resumen(resultado):
    lineas = []
    for r in resultado:
        huecos = ", ".join(str(a) if a == b else f"{a}–{b}"
                           for a, b in r["faltantes"]) or "ninguno"
        repetidas = ", ".join(f"{d['posicion']} ×{d['apariciones']}"
                              for d in r["posiciones_repetidas"]) or "ninguna"
        lineas.extend([f"{r['particion']} · esperado {r['desde']}–{r['hasta']}",
                       f"  Faltan: {huecos}",
                       f"  Repetidas: {repetidas}"])
    return "\n".join(lineas)


def main(argv=None):
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("limites", type=Path, help="TSV con límites esperados inclusivos")
    cli.add_argument("registros", type=Path, help="TSV con posiciones observadas")
    cli.add_argument("--json", action="store_true", help="escribe un informe JSON")
    cli.add_argument("--estricto", action="store_true", help="devuelve 3 si hay incidencias")
    args = cli.parse_args(argv)
    try:
        resultado = auditar(args.limites, args.registros)
    except (OSError, ValueError, csv.Error) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 2
    print(json.dumps(resultado, ensure_ascii=False, indent=2) if args.json else resumen(resultado))
    if args.estricto and any(r["faltantes"] or r["posiciones_repetidas"] for r in resultado):
        return 3
    return 0


if __name__ == "__main__":
    sys.exit(main())

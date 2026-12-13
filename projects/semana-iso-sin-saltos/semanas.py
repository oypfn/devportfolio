"""Audita recuentos semanales de una exportación CSV sin modificarla."""
from __future__ import annotations

import argparse
import csv
from collections import defaultdict
from datetime import date, timedelta
import json
from pathlib import Path
import re
import sys
from typing import TextIO

CABECERA = ("serie", "semana", "filas")
LIMITE_SEMANAS = 520
LIMITE_FILAS_CSV = 100_000


def lunes(etiqueta: str) -> date:
    if re.fullmatch(r"[0-9]{4}-W[0-9]{2}", etiqueta) is None:
        raise ValueError(f"{etiqueta!r}: usa AAAA-Wss, como 2026-W53")
    try:
        return date.fromisocalendar(int(etiqueta[:4]), int(etiqueta[6:]), 1)
    except ValueError as exc:
        raise ValueError(f"{etiqueta!r}: semana ISO inexistente") from exc


def codigo(fecha: date) -> str:
    ISO = fecha.isocalendar()
    return f"{ISO.year:04d}-W{ISO.week:02d}"


def auditar(origen: TextIO, inicio: str, fin: str, series: list[str]) -> dict:
    primera, ultima = lunes(inicio), lunes(fin)
    total_semanas = (ultima - primera).days // 7 + 1
    if not 1 <= total_semanas <= LIMITE_SEMANAS:
        raise ValueError(f"El intervalo debe contener de 1 a {LIMITE_SEMANAS} semanas")
    if len(set(series)) != len(series) or not 1 <= len(series) <= 64 or any(
        re.fullmatch(r"[a-z0-9_-]{1,40}", serie) is None for serie in series
    ):
        raise ValueError("Indica de 1 a 64 series distintas: minúsculas, dígitos, guion o guion bajo")

    lector = csv.reader(origen, strict=True)
    if tuple(next(lector, ())) != CABECERA:
        raise ValueError("Cabecera incorrecta. Se esperaba: serie,semana,filas")

    registros = defaultdict(list)
    descartes = []
    fuera = 0
    for indice, fila in enumerate(lector, start=1):
        if indice > LIMITE_FILAS_CSV:
            raise ValueError(f"El CSV supera {LIMITE_FILAS_CSV} registros")
        linea = lector.line_num
        if len(fila) != 3:
            descartes.append({"linea": linea, "motivo": "Se esperaban 3 columnas"})
            continue
        serie, semana, filas = fila
        try:
            if serie not in series:
                raise ValueError(f"{serie!r}: serie no solicitada")
            fecha = lunes(semana)
            if re.fullmatch(r"[0-9]{1,12}", filas) is None:
                raise ValueError("filas debe ser un entero no negativo de hasta 12 dígitos")
        except ValueError as exc:
            descartes.append({"linea": linea, "motivo": str(exc)})
            continue
        if not primera <= fecha <= ultima:
            fuera += 1
            continue
        registros[(serie, fecha)].append((linea, int(filas)))

    celdas = []
    resumen = {"correctas": 0, "faltantes": 0, "duplicadas": 0, "correctas_con_cero": 0}
    for i in range(total_semanas):
        fecha = primera + timedelta(weeks=i)
        for serie in series:
            pares = registros.get((serie, fecha), [])
            fila = {"semana": codigo(fecha), "serie": serie, "lineas": [p[0] for p in pares]}
            if not pares:
                fila.update(estado="falta", filas=None)
                resumen["faltantes"] += 1
            elif len(pares) > 1:
                fila.update(estado="duplicada", filas=None)
                resumen["duplicadas"] += 1
            else:
                cantidad = pares[0][1]
                fila.update(estado="correcta", filas=cantidad)
                resumen["correctas"] += 1
                resumen["correctas_con_cero"] += cantidad == 0
            celdas.append(fila)

    return {
        "inicio": inicio, "fin": fin, "series": series, "semanas_esperadas": total_semanas,
        "celdas_esperadas": len(celdas), "resumen": resumen, "celdas": celdas,
        "rechazadas": descartes, "fuera_del_intervalo": fuera,
        "completo": not (resumen["faltantes"] or resumen["duplicadas"] or descartes),
    }


def mostrar(resultado: dict) -> str:
    ancho = max(13, *(len(serie) + 2 for serie in resultado["series"]))
    encabezado = ["SEMANA ISO SIN SALTOS", f'{resultado["inicio"]} → {resultado["fin"]}',
                  "", f'{"SEMANA":<11}{"SERIE":<{ancho}}{"ESTADO":<12}FILAS']
    for celda in resultado["celdas"]:
        estado, filas = celda["estado"], celda["filas"]
        encabezado.append(f'{celda["semana"]:<11}{celda["serie"]:<{ancho}}{estado:<12}'
                          + ("—" if filas is None else str(filas)))
        if estado == "duplicada":
            encabezado.append(" " * 11 + "Líneas duplicadas: " + ", ".join(map(str, celda["lineas"])))
    resumen = resultado["resumen"]
    encabezado.extend([
        "",
        f'{resultado["celdas_esperadas"]} entregas esperadas · {resumen["correctas"]} correctas '
        f'({resumen["correctas_con_cero"]} con 0)',
        f'Faltantes: {resumen["faltantes"]} · Duplicadas: {resumen["duplicadas"]}',
        f'{resultado["fuera_del_intervalo"]} registros válidos fuera del intervalo',
    ])
    encabezado.extend(f'Línea {item["linea"]}: {item["motivo"]}' for item in resultado["rechazadas"])
    return "\n".join(encabezado)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archivo", type=Path, help="fichero CSV en UTF-8")
    parser.add_argument("--inicio", required=True, help="primera semana ISO, incluida")
    parser.add_argument("--fin", required=True, help="última semana ISO, incluida")
    parser.add_argument("--serie", action="append", required=True, help="serie esperada (repetible)")
    parser.add_argument("--json", action="store_true", help="escribe un informe JSON en la salida estándar")
    args = parser.parse_args(argv)
    try:
        with args.archivo.open(encoding="utf-8-sig", newline="") as fichero:
            resultado = auditar(fichero, args.inicio, args.fin, args.serie)
    except (OSError, ValueError, csv.Error) as exc:
        print(f"No se pudo auditar: {exc}", file=sys.stderr)
        return 2
    print(json.dumps(resultado, ensure_ascii=False, indent=2) if args.json else mostrar(resultado))
    return 0 if resultado["completo"] else 1


if __name__ == "__main__":
    raise SystemExit(main())

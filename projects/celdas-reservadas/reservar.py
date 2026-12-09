"""Exporta recuentos agrupados y aplica un umbral de publicación."""

import argparse
from collections import Counter
import csv
import io
from pathlib import Path
import sys
import unicodedata


COLUMNAS = frozenset({"centro", "categoria"})


class ErrorDatos(ValueError):
    """El CSV no cumple el formato de entrada."""


def etiqueta(raw: str, linea: int, campo: str) -> str:
    valor = unicodedata.normalize("NFC", raw.strip())
    if not (
        1 <= len(valor) <= 60
        and valor[0].isalnum()
        and all(c.isalnum() or c in " ._-()" for c in valor)
    ):
        raise ErrorDatos(f"Línea {linea}: etiqueta no válida en «{campo}».")
    return valor


def agrupar(origen) -> Counter:
    lector = csv.reader(origen, strict=True)
    grupos = Counter()
    try:
        cabecera = next(lector, [])
        if len(cabecera) != len(COLUMNAS) or set(cabecera) != COLUMNAS:
            raise ErrorDatos("La cabecera debe contener solo «centro» y «categoria».")
        while True:
            linea = lector.line_num + 1
            fila = next(lector, None)
            if fila is None:
                break
            if not fila:
                continue
            if len(fila) != len(cabecera):
                raise ErrorDatos(f"Línea {linea}: se esperaban {len(cabecera)} columnas.")
            valores = dict(zip(cabecera, fila))
            clave = tuple(etiqueta(valores[c], linea, c) for c in ("centro", "categoria"))
            grupos[clave] += 1
    except csv.Error as exc:
        raise ErrorDatos(f"Línea {lector.line_num}: CSV mal formado ({exc}).") from exc
    if not grupos:
        raise ErrorDatos("El CSV no contiene registros.")
    return grupos


def exportar(grupos: Counter, umbral: int) -> str:
    texto = io.StringIO(newline="")
    writer = csv.writer(texto, lineterminator="\n")
    writer.writerow(["centro", "categoria", "recuento", "estado"])
    for (centro, categoria), n in sorted(grupos.items()):
        writer.writerow([centro, categoria, n, "publicado"] if n >= umbral
                        else [centro, categoria, "", "reservado"])
    return texto.getvalue()


def umbral_valido(raw: str) -> int:
    try:
        n = int(raw)
    except ValueError as exc:
        raise argparse.ArgumentTypeError("El umbral debe ser un entero de 2 a 100000.") from exc
    if not 2 <= n <= 100000:
        raise argparse.ArgumentTypeError("El umbral debe ser un entero de 2 a 100000.")
    return n


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archivo", type=Path, help="CSV UTF-8 separado por comas")
    parser.add_argument("--umbral", type=umbral_valido, default=5,
                        help="mínimo de registros por grupo para publicar (por defecto: 5)")
    args = parser.parse_args(argv)
    try:
        with args.archivo.open(encoding="utf-8-sig", newline="") as origen:
            grupos = agrupar(origen)
    except UnicodeError:
        print("Error: el archivo no es UTF-8.", file=sys.stderr)
        return 2
    except (OSError, ErrorDatos) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2
    sys.stdout.buffer.write(exportar(grupos, args.umbral).encode("utf-8"))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

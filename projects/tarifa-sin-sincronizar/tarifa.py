"""Diagnóstico local y de solo lectura de tarifas publicadas."""
import argparse
import json
import re
import sys
from datetime import date
from pathlib import Path

KEY = ("hotel", "canal", "habitacion", "fecha")


def parse_rows(rows, side):
    if not isinstance(rows, list):
        raise ValueError(f"{side}: se esperaba una lista")
    result = {}
    for line, row in enumerate(rows, 1):
        try:
            if not isinstance(row, dict):
                raise ValueError("se esperaba un objeto")
            key = tuple(row[k] for k in KEY)
            if any(not isinstance(s, str) or not re.fullmatch(r"[a-z0-9-]{1,32}", s) for s in key[:3]):
                raise ValueError("identificador no válido")
            if not isinstance(key[3], str) or date.fromisoformat(key[3]).isoformat() != key[3]:
                raise ValueError("fecha no válida")
            cents, rev = row["centimos"], row["revision"]
            if type(cents) is not int or not 0 <= cents <= 10_000_000:
                raise ValueError("importe no válido")
            if type(rev) is not int or rev < 1:
                raise ValueError("revisión no válida")
            if row["moneda"] != "EUR":
                raise ValueError("solo se admite EUR")
            if key in result:
                raise ValueError("clave duplicada")
            result[key] = (cents, rev)
        except (ValueError, KeyError) as error:
            raise ValueError(f"{side}, fila {line}: {error}") from error
    return result


def compare(expected, published):
    a = parse_rows(expected, "origen")
    b = parse_rows(published, "publicación")
    rows = []
    for key in sorted(a.keys() | b.keys()):
        src, dst = a.get(key), b.get(key)
        if src is None:
            status = "publicación extra"
        elif dst is None:
            status = "sin publicación"
        elif src == dst:
            status = "coincide"
        elif src[1] > dst[1]:
            status = "revisión atrasada"
        elif src[1] < dst[1]:
            status = "publicación adelantada"
        else:
            status = "importe distinto"
        rows.append(dict(zip(KEY, key)) | {
            "estado": status, "origen": src, "publicado": dst,
        })
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archivo", type=Path)
    args = parser.parse_args()
    try:
        if args.archivo.stat().st_size > 1_000_000:
            raise ValueError("archivo mayor de 1 MB")
        data = json.loads(args.archivo.read_text(encoding="utf-8"))
        if not isinstance(data, dict):
            raise ValueError("se esperaba un objeto JSON")
        rows = compare(data["origen"], data["publicado"])
    except (OSError, ValueError, KeyError) as error:
        print(f"Entrada no válida: {error}", file=sys.stderr)
        return 2
    print(json.dumps(rows, ensure_ascii=False, indent=2))
    return int(any(row["estado"] != "coincide" for row in rows))


if __name__ == "__main__":
    sys.exit(main())

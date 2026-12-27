"""Informe local de movimientos inmutables con dos fechas (días ISO)."""
import argparse
import datetime as dt
import json
import re
import sqlite3
import sys
from pathlib import Path

MAX_CENTS = 10**12
MAX_ROWS = 100_000
KEYS = {"id", "fecha_efectiva", "fecha_registro", "centimos"}

def fecha(valor):
    if not isinstance(valor, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", valor):
        raise ValueError("fecha inválida; formato AAAA-MM-DD")
    try:
        dt.date.fromisoformat(valor)
    except ValueError:
        raise ValueError("fecha de calendario inválida") from None
    return valor

def objeto(pares):
    resultado = {}
    for clave, valor in pares:
        if clave in resultado:
            raise ValueError("clave JSON duplicada")
        resultado[clave] = valor
    return resultado

def validar(datos):
    if not isinstance(datos, list) or len(datos) > MAX_ROWS:
        raise ValueError(f"se requiere una lista de hasta {MAX_ROWS} movimientos")
    ids = set()
    filas = []
    for i, fila in enumerate(datos, 1):
        try:
            if not isinstance(fila, dict) or set(fila) != KEYS:
                raise ValueError("campos incorrectos")
            ident = fila["id"]
            if not isinstance(ident, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,40}", ident):
                raise ValueError("id inválido")
            if ident in ids:
                raise ValueError("id duplicado")
            efectiva = fecha(fila["fecha_efectiva"])
            registro = fecha(fila["fecha_registro"])
            importe = fila["centimos"]
            if type(importe) is not int or abs(importe) > MAX_CENTS:
                raise ValueError("importe entero fuera de rango")
            filas.append((ident, efectiva, registro, importe))
            ids.add(ident)
        except ValueError as exc:
            raise ValueError(f"movimiento {i}: {exc}") from None
    return filas

def informe(datos, corte, conocido):
    corte, conocido = fecha(corte), fecha(conocido)
    filas = validar(datos)
    cx = sqlite3.connect(":memory:")
    try:
        cx.execute("""CREATE TABLE movimiento (
          id TEXT PRIMARY KEY NOT NULL,
          efectiva TEXT NOT NULL, registro TEXT NOT NULL,
          centimos INTEGER NOT NULL
        )""")
        cx.executemany("INSERT INTO movimiento VALUES (?, ?, ?, ?)", filas)
        total, cantidad = cx.execute(
            """SELECT COALESCE(SUM(centimos), 0), COUNT(*)
               FROM movimiento
               WHERE efectiva <= ? AND registro <= ?""", (corte, conocido)
        ).fetchone()
        incluidos = [row[0] for row in cx.execute(
            """SELECT id FROM movimiento
               WHERE efectiva <= ? AND registro <= ?
               ORDER BY efectiva, id""", (corte, conocido)
        )]
        return {"corte_efectivo": corte, "conocido_hasta": conocido,
                "movimientos": cantidad, "saldo_centimos": total, "ids": incluidos}
    finally:
        cx.close()

def main(argv=None):
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("archivo", type=Path)
    cli.add_argument("--corte", required=True, help="día efectivo máximo incluido")
    cli.add_argument("--conocido", required=True, help="día de registro máximo incluido")
    args = cli.parse_args(argv)
    try:
        datos = json.loads(args.archivo.read_text(encoding="utf-8"), object_pairs_hook=objeto)
        resultado = informe(datos, args.corte, args.conocido)
    except (OSError, UnicodeError, ValueError, RecursionError, sqlite3.Error) as exc:
        print(f"RECHAZADO: {exc}", file=sys.stderr)
        return 2
    print(json.dumps(resultado, ensure_ascii=False))
    return 0

if __name__ == "__main__":
    raise SystemExit(main())

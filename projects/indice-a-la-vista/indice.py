"""Laboratorio reproducible de búsqueda y ordenación en SQLite."""
import argparse
from contextlib import closing
from datetime import date, timedelta
import json
import sqlite3

AREAS = ("recepcion", "inventario", "salidas")
FECHA_INICIAL = date(2026, 12, 1)
NOMBRE_INDICE = "idx_incidencias_area_fecha_id"
CONSULTA = """SELECT id, fecha, referencia FROM incidencias
WHERE area = ? AND fecha >= ?
ORDER BY fecha DESC, id DESC
LIMIT ?"""
CREAR_INDICE = f"""CREATE INDEX {NOMBRE_INDICE}
ON incidencias (area, fecha DESC, id DESC)"""


def cargar(con):
    """Genera 240 incidencias ficticias, con fechas repetidas."""
    con.execute(
        """CREATE TABLE incidencias (
        id INTEGER PRIMARY KEY, area TEXT NOT NULL,
        fecha TEXT NOT NULL, referencia TEXT NOT NULL)"""
    )
    filas = (
        (i, AREAS[(i - 1) % len(AREAS)],
         (FECHA_INICIAL + timedelta(days=(i - 1) // 12)).isoformat(), f"L-{i:04d}")
        for i in range(1, 241)
    )
    con.executemany("INSERT INTO incidencias VALUES (?, ?, ?, ?)", filas)


def consultar(con, parametros):
    """Devuelve el plan tal como SQLite lo presenta y la salida ordenada."""
    plan = [registro[3] for registro in con.execute("EXPLAIN QUERY PLAN " + CONSULTA, parametros)]
    filas = [{"id": id_, "fecha": fecha, "referencia": ref}
             for id_, fecha, ref in con.execute(CONSULTA, parametros)]
    return {"plan": plan, "filas": filas}


def comparar(area, desde, limite):
    parametros = (area, desde.isoformat(), limite)
    with closing(sqlite3.connect(":memory:")) as con:
        cargar(con)
        total = con.execute("SELECT COUNT(*) FROM incidencias").fetchone()[0]
        antes = consultar(con, parametros)
        con.execute(CREAR_INDICE)
        despues = consultar(con, parametros)
    return {
        "sqlite": sqlite3.sqlite_version,
        "registros_fixture": total,
        "filtros": {"area": area, "desde": desde.isoformat(), "limite": limite},
        "indice": NOMBRE_INDICE,
        "antes": antes, "despues": despues,
        "salida_identica": antes["filas"] == despues["filas"],
    }


def formato_texto(informe):
    filtros = informe["filtros"]
    lineas = [
        f"SQLite {informe['sqlite']} · {informe['registros_fixture']} registros sintéticos",
        f"Área: {filtros['area']} · desde {filtros['desde']} · máximo {filtros['limite']}",
        "", "SIN ÍNDICE",
        *(f"  {detalle}" for detalle in informe["antes"]["plan"]),
        "", "CON ÍNDICE",
        *(f"  {detalle}" for detalle in informe["despues"]["plan"]),
        "",
        f"Salida idéntica (filas y orden): {'sí' if informe['salida_identica'] else 'no'}",
    ]
    for fila in informe["antes"]["filas"]:
        lineas.append(f"  {fila['fecha']} · {fila['referencia']} · id {fila['id']}")
    return "\n".join(lineas)


def fecha_iso(s):
    try:
        valor = date.fromisoformat(s)
    except ValueError:
        raise argparse.ArgumentTypeError("usa una fecha válida YYYY-MM-DD") from None
    if valor.isoformat() != s:
        raise argparse.ArgumentTypeError("usa el formato YYYY-MM-DD")
    return valor


def limite_valido(s):
    try:
        n = int(s)
    except ValueError:
        raise argparse.ArgumentTypeError("usa un entero de 1 a 100") from None
    if not 1 <= n <= 100:
        raise argparse.ArgumentTypeError("usa un entero de 1 a 100")
    return n


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--area", choices=AREAS, default="inventario")
    parser.add_argument("--desde", type=fecha_iso, default="2026-12-18")
    parser.add_argument("--limite", type=limite_valido, default=5)
    parser.add_argument("--json", action="store_true", help="emite el informe JSON")
    args = parser.parse_args()
    informe = comparar(args.area, args.desde, args.limite)
    print(json.dumps(informe, ensure_ascii=False, indent=2) if args.json else formato_texto(informe))
    return 0 if informe["salida_identica"] else 1


if __name__ == "__main__":
    raise SystemExit(main())

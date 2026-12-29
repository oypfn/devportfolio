"""Laboratorio local: una asignación activa por recurso, con historial."""
import argparse
import json
import sqlite3
import tempfile
from pathlib import Path

SCHEMA = """
CREATE TABLE asignaciones (
    id TEXT NOT NULL PRIMARY KEY CHECK(length(trim(id)) > 0),
    recurso TEXT NOT NULL CHECK(length(trim(recurso)) > 0),
    activa INTEGER NOT NULL CHECK(activa IN (0, 1))
);
CREATE UNIQUE INDEX una_activa_por_recurso
    ON asignaciones(recurso) WHERE activa = 1;
"""


def abrir(ruta):
    """Autocommit de SQLite; el reemplazo controla una transacción explícita."""
    return sqlite3.connect(ruta, isolation_level=None)


def iniciar(db):
    db.executescript(SCHEMA)


def agregar(db, identificador, recurso, activa):
    db.execute(
        "INSERT INTO asignaciones(id, recurso, activa) VALUES (?, ?, ?)",
        (identificador, recurso, activa),
    )


def reemplazar(db, recurso, nuevo_id):
    """Desactivar la fila actual e insertar otra, o deshacer ambos cambios."""
    db.execute("BEGIN IMMEDIATE")
    try:
        actualizadas = db.execute(
            "UPDATE asignaciones SET activa=0 WHERE recurso=? AND activa=1",
            (recurso,),
        ).rowcount
        if actualizadas != 1:
            raise ValueError("No hay asignación activa que reemplazar")
        agregar(db, nuevo_id, recurso, 1)
        db.execute("COMMIT")
    except BaseException:
        if db.in_transaction:
            db.execute("ROLLBACK")
        raise


def estado(db):
    filas = db.execute(
        "SELECT id, recurso, activa FROM asignaciones ORDER BY recurso, id"
    ).fetchall()
    return [
        {"id": ident, "recurso": recurso, "activa": bool(activa)}
        for ident, recurso, activa in filas
    ]


def resumen(db):
    return [
        {"recurso": recurso, "activa": activa, "historicas": historicas}
        for recurso, activa, historicas in db.execute(
            """SELECT recurso,
                      MAX(CASE WHEN activa=1 THEN id END),
                      SUM(CASE WHEN activa=0 THEN 1 ELSE 0 END)
               FROM asignaciones GROUP BY recurso ORDER BY recurso"""
        )
    ]


def demostrar():
    with tempfile.TemporaryDirectory() as carpeta:
        ruta = Path(carpeta) / "asignaciones.db"
        db = abrir(ruta)
        try:
            iniciar(db)
            for fila in [
                ("A01", "R-01", 0), ("A02", "R-01", 0),
                ("A03", "R-01", 1), ("B01", "R-02", 1),
            ]:
                agregar(db, *fila)
            anterior = estado(db)
            pasos = [{"accion": "Inicial", "resumen": resumen(db)}]
            try:
                agregar(db, "A04", "R-01", 1)
            except sqlite3.IntegrityError as exc:
                pasos.append({"accion": "Duplicada", "error": exc.sqlite_errorname,
                              "sin_cambios": estado(db) == anterior,
                              "resumen": resumen(db)})
            else:
                raise RuntimeError("La segunda activa no fue rechazada")
            try:
                reemplazar(db, "R-01", "A01")
            except sqlite3.IntegrityError as exc:
                pasos.append({"accion": "Reemplazo fallido", "error": exc.sqlite_errorname,
                              "sin_cambios": estado(db) == anterior,
                              "resumen": resumen(db)})
            else:
                raise RuntimeError("El reemplazo inválido no fue rechazado")
            reemplazar(db, "R-01", "A04")
            pasos.append({"accion": "Reemplazo válido", "resumen": resumen(db)})
        finally:
            db.close()
        db = abrir(ruta)
        try:
            pasos.append({"accion": "Reapertura", "resumen": resumen(db),
                          "filas": estado(db)})
        finally:
            db.close()
        return pasos


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true", help="Mostrar resultado JSON")
    args = parser.parse_args()
    pasos = demostrar()
    if args.json:
        print(json.dumps(pasos, ensure_ascii=False, indent=2))
    else:
        for paso in pasos:
            print(f"{paso['accion']}:")
            if "error" in paso:
                print(f"  {paso['error']} | sin cambios: "
                      f"{'sí' if paso['sin_cambios'] else 'no'}")
            for r in paso["resumen"]:
                print(f"  {r['recurso']} | activa: {r['activa'] or '-'} | "
                      f"históricas: {r['historicas']}")


if __name__ == "__main__":
    main()

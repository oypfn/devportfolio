"""Read-only SQLite foreign-key reporting, plus an isolated synthetic demo."""
import argparse
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import sys
import tempfile


def connect(path, *, read_only=False, enforce=True):
    path = Path(path).resolve()
    target = path.as_uri() + "?mode=ro" if read_only else str(path)
    conn = sqlite3.connect(target, uri=read_only)
    try:
        conn.execute(f"PRAGMA foreign_keys={'ON' if enforce else 'OFF'}")
        if conn.execute("PRAGMA foreign_keys").fetchone() != (int(enforce),):
            raise RuntimeError("Could not configure foreign-key enforcement")
        return conn
    except Exception:
        conn.close()
        raise


def violations(conn):
    records = [
        {"child_table": child, "rowid": rowid, "parent_table": parent,
         "constraint_id": index}
        for child, rowid, parent, index in conn.execute("PRAGMA foreign_key_check")
    ]
    return sorted(records, key=lambda x: (x["child_table"], x["rowid"] is not None,
                                         x["rowid"] or 0, x["parent_table"], x["constraint_id"]))


def audit(path):
    with closing(connect(path, read_only=True)) as conn:
        return {"violations": violations(conn)}


def create_fixture(path):
    # This unsafe import is intentional and restricted to a new temporary demo.
    with closing(connect(path, enforce=False)) as conn, conn:
        conn.executescript("""
        CREATE TABLE catalog (
            warehouse TEXT NOT NULL, sku TEXT NOT NULL,
            PRIMARY KEY (warehouse, sku)
        );
        CREATE TABLE receiving (
            id INTEGER PRIMARY KEY, warehouse TEXT, sku TEXT,
            FOREIGN KEY (warehouse, sku) REFERENCES catalog(warehouse, sku)
        );
        INSERT INTO catalog VALUES ('NORTH', 'A'), ('SOUTH', 'B');
        INSERT INTO receiving VALUES
            (1, 'NORTH', 'A'),
            (2, 'NORTH', 'B'),
            (3, 'SOUTH', NULL);
        """)


def count_receiving(conn):
    return conn.execute("SELECT COUNT(*) FROM receiving").fetchone()[0]


def run_demo():
    with tempfile.TemporaryDirectory() as directory:
        path = Path(directory) / "legacy.sqlite"
        create_fixture(path)
        # Reopen the legacy file explicitly with enforcement enabled.
        with closing(connect(path)) as conn:
            before = violations(conn)
            enforcement = conn.execute("PRAGMA foreign_keys").fetchone()[0]
            count_before = count_receiving(conn)
            try:
                with conn:
                    conn.execute("INSERT INTO receiving VALUES (4, 'NORTH', 'Z')")
            except sqlite3.IntegrityError as exc:
                rejection = exc.sqlite_errorname
            else:
                raise RuntimeError("Expected foreign-key rejection")
            after = violations(conn)
            count_after = count_receiving(conn)
            # Known fixture-only correction: the intended parent is SOUTH/B.
            with conn:
                conn.execute("UPDATE receiving SET warehouse='SOUTH' WHERE id=2")
            repaired = violations(conn)
        with closing(connect(path, read_only=True)) as conn:
            reopened = violations(conn)
            rows = count_receiving(conn)
            partial_null = conn.execute("SELECT sku IS NULL FROM receiving WHERE id=3").fetchone()[0]
        return {
            "enabled": bool(enforcement), "legacy": before, "new_insert": rejection,
            "rows_before": count_before, "rows_after_rejection": count_after,
            "after_rejection": after, "after_fixture_correction": repaired,
            "after_reopen": reopened, "rows_after_reopen": rows,
            "partial_null_retained": bool(partial_null)
        }


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--demo", action="store_true", help="generate and inspect a temporary synthetic database")
    group.add_argument("--audit", type=Path, help="read-only check of an existing SQLite file")
    args = parser.parse_args(argv)
    try:
        result = run_demo() if args.demo else audit(args.audit)
    except (sqlite3.Error, OSError, RuntimeError) as exc:
        print(f"Preflight error: {exc}", file=sys.stderr)
        return 2
    print(json.dumps(result, indent=2))
    return 1 if not args.demo and result["violations"] else 0


if __name__ == "__main__":
    sys.exit(main())

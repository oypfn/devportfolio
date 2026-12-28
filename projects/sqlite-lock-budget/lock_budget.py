"""A deterministic, local SQLite write-contention lab."""
import argparse
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import tempfile


def inventory(connection):
    return connection.execute(
        "SELECT quantity FROM counter WHERE id = 1"
    ).fetchone()[0]


def try_write(connection, delta):
    """Report only BUSY at transaction entry; never silently swallow other errors."""
    try:
        connection.execute("BEGIN IMMEDIATE")
    except sqlite3.OperationalError as exc:
        if exc.sqlite_errorcode != sqlite3.SQLITE_BUSY:
            raise
        return {"result": exc.sqlite_errorname, "code": exc.sqlite_errorcode,
                "transaction_active": connection.in_transaction,
                "updates": 0}
    try:
        updates = connection.execute(
            "UPDATE counter SET quantity = quantity + ? WHERE id = 1", (delta,)
        ).rowcount
        connection.execute("COMMIT")
    except Exception:
        if connection.in_transaction:
            connection.execute("ROLLBACK")
        raise
    return {"result": "COMMITTED", "code": None,
            "transaction_active": connection.in_transaction, "updates": updates}


def run_lab(release):
    if release not in ("rollback", "commit"):
        raise ValueError("release must be rollback or commit")
    with tempfile.TemporaryDirectory(prefix="lock-budget-") as directory:
        path = Path(directory) / "demo.sqlite"
        with closing(sqlite3.connect(path, isolation_level=None, timeout=0)) as a:
            journal_mode = a.execute("PRAGMA journal_mode=DELETE").fetchone()[0]
            a.execute("CREATE TABLE counter (id INTEGER PRIMARY KEY, quantity INTEGER NOT NULL)")
            a.execute("INSERT INTO counter VALUES (1, 10)")
            with closing(sqlite3.connect(path, isolation_level=None, timeout=0)) as b:
                initial = inventory(b)
                timeout_ms = b.execute("PRAGMA busy_timeout").fetchone()[0]
                a.execute("BEGIN IMMEDIATE")
                a.execute("UPDATE counter SET quantity = quantity + 5 WHERE id = 1")
                uncommitted_a = inventory(a)
                observed_before_attempt = inventory(b)
                first = try_write(b, 1)
                observed_after_attempt = inventory(b)
                a.execute("ROLLBACK" if release == "rollback" else "COMMIT")
                observed_after_release = inventory(b)
                retry = try_write(b, 1)
                final_a, final_b = inventory(a), inventory(b)
            with closing(sqlite3.connect(path, isolation_level=None, timeout=0)) as reopened:
                persisted = inventory(reopened)
    return {
        "journal_mode": journal_mode, "busy_timeout_ms": timeout_ms,
        "release": release, "initial": initial, "uncommitted_a": uncommitted_a,
        "observed_before_attempt": observed_before_attempt,
        "first_attempt": first, "observed_after_attempt": observed_after_attempt,
        "observed_after_release": observed_after_release, "retry": retry,
        "final_a": final_a, "final_b": final_b, "persisted": persisted
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--release", choices=("both", "rollback", "commit"), default="both")
    parser.add_argument("--json", action="store_true", help="print exact observed values")
    args = parser.parse_args()
    releases = ("rollback", "commit") if args.release == "both" else (args.release,)
    results = [run_lab(release) for release in releases]
    if args.json:
        print(json.dumps(results, indent=2))
    else:
        for record in results:
            print(f"{record['release'].upper()} | journal={record['journal_mode']} | busy_timeout={record['busy_timeout_ms']} ms")
            print(f"  Initial: {record['initial']} | A's pending quantity: {record['uncommitted_a']}")
            print(f"  B's attempt: {record['first_attempt']['result']} | updates: {record['first_attempt']['updates']}")
            print(f"  B observes {record['observed_before_attempt']} before and {record['observed_after_attempt']} after attempt")
            print(f"  A releases | B observes: {record['observed_after_release']}")
            print(f"  B's explicit retry: {record['retry']['result']} | updates: {record['retry']['updates']}")
            print(f"  Reopened quantity: {record['persisted']}")


if __name__ == "__main__":
    main()

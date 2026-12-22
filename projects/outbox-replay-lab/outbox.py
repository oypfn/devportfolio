"""Transactional outbox lab. All records and failures are local and synthetic."""
import argparse
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import tempfile

PRODUCER = """
CREATE TABLE IF NOT EXISTS work (id TEXT PRIMARY KEY NOT NULL);
CREATE TABLE IF NOT EXISTS outbox (
  event_id TEXT PRIMARY KEY NOT NULL,
  work_id TEXT NOT NULL UNIQUE REFERENCES work(id),
  delivered INTEGER NOT NULL DEFAULT 0 CHECK(delivered IN (0,1))
);
"""
CONSUMER = """
CREATE TABLE IF NOT EXISTS processed (event_id TEXT PRIMARY KEY NOT NULL);
CREATE TABLE IF NOT EXISTS projection (work_id TEXT PRIMARY KEY NOT NULL);
"""


def connect(path, schema):
    db = sqlite3.connect(path)
    try:
        db.execute("PRAGMA foreign_keys = ON")
        db.executescript(schema)
        return db
    except Exception:
        db.close()
        raise


def create(db, work_id, event_id):
    """Both writes commit, or both roll back when a constraint fails."""
    with db:
        db.execute("INSERT INTO work VALUES (?)", (work_id,))
        db.execute("INSERT INTO outbox(event_id, work_id) VALUES (?, ?)", (event_id, work_id))


def accept(db, event_id, work_id):
    """The deduplication marker and the simulated side effect share a transaction."""
    with db:
        marker = db.execute(
            "INSERT INTO processed VALUES (?) ON CONFLICT(event_id) DO NOTHING", (event_id,)
        )
        if marker.rowcount == 0:
            return False
        db.execute("INSERT INTO projection VALUES (?)", (work_id,))
        return True


def relay_one(producer, consumer, *, lose_ack=False):
    row = producer.execute(
        "SELECT event_id, work_id FROM outbox WHERE delivered=0 ORDER BY rowid LIMIT 1"
    ).fetchone()
    if row is None:
        return "empty"
    event_id, work_id = row
    applied = accept(consumer, event_id, work_id)
    if lose_ack:
        return "ack lost"
    with producer:
        producer.execute("UPDATE outbox SET delivered=1 WHERE event_id=?", (event_id,))
    return "applied" if applied else "duplicate acknowledged"


def counts(producer, consumer):
    return {
        "work": producer.execute("SELECT COUNT(*) FROM work").fetchone()[0],
        "pending": producer.execute("SELECT COUNT(*) FROM outbox WHERE delivered=0").fetchone()[0],
        "effects": consumer.execute("SELECT COUNT(*) FROM projection").fetchone()[0],
    }


def demo(folder):
    source, dest = folder / "producer.sqlite", folder / "consumer.sqlite"
    with closing(connect(source, PRODUCER)) as producer, closing(connect(dest, CONSUMER)) as consumer:
        create(producer, "TASK-101", "EV-101")
        results = [{"step": "Committed", **counts(producer, consumer)}]
        try:
            create(producer, "TASK-102", "EV-101")
        except sqlite3.IntegrityError:
            results.append({"step": "Duplicate event ID rolled back", **counts(producer, consumer)})
        results.append({"step": relay_one(producer, consumer, lose_ack=True), **counts(producer, consumer)})
    # Simulate fresh processes opening the persisted stores after the lost acknowledgement.
    with closing(connect(source, PRODUCER)) as producer, closing(connect(dest, CONSUMER)) as consumer:
        results.append({"step": relay_one(producer, consumer), **counts(producer, consumer)})
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true", help="print the measured demo as JSON")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="outbox-lab-") as directory:
        rows = demo(Path(directory))
    if args.json:
        print(json.dumps(rows, indent=2))
    else:
        print("Step                                Work  Pending  Effects")
        for r in rows:
            print(f"{r['step']:<35} {r['work']:>4} {r['pending']:>8} {r['effects']:>8}")


if __name__ == "__main__":
    main()

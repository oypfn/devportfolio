"""Reproducible SQLite restore rehearsal using only synthetic data."""
from __future__ import annotations

import argparse
from contextlib import closing
from dataclasses import asdict, dataclass
import hashlib
import json
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory

EXPECTED_ORDERS = ((1, 1197), (2, 358), (3, 245))


@dataclass(frozen=True)
class Totals:
    orders: int
    cents: int
    fingerprint: str


@dataclass(frozen=True)
class Report:
    scenario: str
    expected: Totals
    live: Totals
    recovered: Totals | None
    integrity: bool
    foreign_keys: bool
    result: str


def connect(path: Path, read_only=False):
    uri = path.resolve().as_uri() + '?mode=ro'
    con = sqlite3.connect(uri, uri=True) if read_only else sqlite3.connect(path)
    con.execute('PRAGMA foreign_keys=ON')
    return con


def measure(con: sqlite3.Connection) -> Totals:
    rows = con.execute('SELECT id, cents FROM orders ORDER BY id').fetchall()
    digest = hashlib.sha256(json.dumps(rows, separators=(',', ':')).encode()).hexdigest()
    return Totals(len(rows), sum(row[1] for row in rows), digest)


def create_live(path: Path):
    with closing(connect(path)) as con, con:
        con.executescript('''
            CREATE TABLE customers (id INTEGER PRIMARY KEY);
            CREATE TABLE orders (
                id INTEGER PRIMARY KEY,
                customer_id INTEGER NOT NULL REFERENCES customers(id),
                cents INTEGER NOT NULL CHECK(cents>=0)
            );
            INSERT INTO customers VALUES(1);
        ''')
        con.executemany('INSERT INTO orders VALUES(?,1,?)', EXPECTED_ORDERS)


def copy_database(src: Path, dst: Path):
    if dst.exists():
        raise FileExistsError('Refusing to overwrite an existing destination')
    with closing(connect(src, read_only=True)) as original, closing(connect(dst)) as target:
        original.backup(target)


def run(scenario='healthy') -> Report:
    if scenario not in ('healthy', 'mismatch', 'offsetting', 'unreadable', 'foreign-key'):
        raise ValueError('Scenario not supported')
    with TemporaryDirectory(prefix='restore-drill-') as name:
        live, backup, recovered = (Path(name) / f'{part}.sqlite' for part in ('live', 'backup', 'recovered'))
        create_live(live)
        with closing(connect(live, read_only=True)) as source:
            expected = measure(source)
        copy_database(live, backup)
        with closing(connect(live)) as con, con:
            con.execute('DELETE FROM orders WHERE id=1')
        with closing(connect(live, read_only=True)) as con:
            incident = measure(con)
        if scenario in ('mismatch', 'offsetting'):
            with closing(connect(backup)) as con, con:
                con.execute('UPDATE orders SET cents=cents+1 WHERE id=1')
                if scenario == 'offsetting':
                    con.execute('UPDATE orders SET cents=cents-1 WHERE id=2')
        if scenario == 'foreign-key':
            with closing(connect(backup)) as con, con:
                con.execute('PRAGMA foreign_keys=OFF')
                con.execute('UPDATE orders SET customer_id=99 WHERE id=1')
        if scenario == 'unreadable':
            backup.write_bytes(b'Not a SQLite snapshot.')
        try:
            copy_database(backup, recovered)
            with closing(connect(recovered, read_only=True)) as con:
                integrity = con.execute('PRAGMA integrity_check').fetchall() == [('ok',)]
                foreign_keys = not con.execute('PRAGMA foreign_key_check').fetchall()
                actual = measure(con) if integrity else None
        except sqlite3.DatabaseError:
            return Report(scenario, expected, incident, None, False, False, 'unreadable')
        with closing(connect(live, read_only=True)) as con:
            if measure(con) != incident:
                raise RuntimeError('Live source changed during the drill')
        status = 'verified' if integrity and foreign_keys and actual == expected else 'not verified'
        return Report(scenario, expected, incident, actual, integrity, foreign_keys, status)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('scenario', choices=['healthy', 'mismatch', 'offsetting', 'unreadable', 'foreign-key'])
    args = parser.parse_args()
    report = run(args.scenario)
    print(json.dumps(asdict(report), indent=2))
    return {'verified': 0, 'not verified': 1, 'unreadable': 2}[report.result]


if __name__ == '__main__':
    raise SystemExit(main())

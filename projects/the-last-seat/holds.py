"""One SQLite seat, with an exclusive hold and expiry boundary."""
import sqlite3
from contextlib import contextmanager
from uuid import uuid4

MAX_TIME = 2**63 - 1


def timepoint(now):
    if type(now) is not int or not 0 <= now <= MAX_TIME:
        raise ValueError("now must be a non-negative integer second")


class Seat:
    """Pass a trusted clock from the caller, never a customer timestamp."""

    def __init__(self, path):
        self.db = sqlite3.connect(path, isolation_level=None, timeout=5)
        self.db.execute("""
            CREATE TABLE IF NOT EXISTS seat (
                id INTEGER PRIMARY KEY CHECK(id=1),
                token TEXT NOT NULL,
                expires INTEGER NOT NULL,
                sold INTEGER NOT NULL CHECK(sold IN (0,1))
            )
        """)

    def close(self):
        self.db.close()

    @contextmanager
    def write(self):
        self.db.execute("BEGIN IMMEDIATE")
        try:
            yield
        except BaseException:
            self.db.rollback()
            raise
        else:
            self.db.commit()

    def hold(self, now, seconds):
        timepoint(now)
        if type(seconds) is not int or not 1 <= seconds <= MAX_TIME - now:
            raise ValueError("invalid hold duration")
        with self.write():
            row = self.db.execute("SELECT expires, sold FROM seat WHERE id=1").fetchone()
            if row:
                expires, sold = row
                if sold:
                    return {"status": "sold"}
                if now < expires:
                    return {"status": "busy", "expires": expires}
            token = uuid4().hex
            self.db.execute("""
                INSERT INTO seat (id, token, expires, sold) VALUES (1, ?, ?, 0)
                ON CONFLICT(id) DO UPDATE SET token=excluded.token, expires=excluded.expires
            """, (token, now + seconds))
            return {"status": "held", "token": token, "expires": now + seconds}

    def confirm(self, token, now):
        timepoint(now)
        if not isinstance(token, str) or not token:
            raise ValueError("hold token required")
        with self.write():
            row = self.db.execute("SELECT token, expires, sold FROM seat WHERE id=1").fetchone()
            if not row or row[0] != token:
                return "stale"
            _, expires, sold = row
            if sold:
                return "already_confirmed"
            if now >= expires:
                return "expired"
            self.db.execute("UPDATE seat SET sold=1 WHERE id=1")
            return "confirmed"

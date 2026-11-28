"""Local inventory service with an append-only movement history."""

import argparse
import json
import re
import sqlite3
from contextlib import closing
from pathlib import Path
from wsgiref.simple_server import make_server

SKU = re.compile(r"[A-Z0-9][A-Z0-9_-]{0,31}")
MAX_QUANTITY = 1_000_000_000
SCHEMA = """
CREATE TABLE IF NOT EXISTS products (
    sku TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity BETWEEN 0 AND 1000000000)
);
CREATE TABLE IF NOT EXISTS movements (
    id INTEGER PRIMARY KEY,
    sku TEXT NOT NULL REFERENCES products(sku),
    delta INTEGER NOT NULL CHECK (delta <> 0),
    quantity INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS movements_by_sku ON movements(sku, id);
"""


class RequestError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def read_json(environ):
    try:
        length = int(environ.get("CONTENT_LENGTH") or "0")
    except ValueError as error:
        raise RequestError("400 Bad Request", "Invalid content length") from error
    if length > 8192:
        raise RequestError("413 Payload Too Large", "Request body exceeds 8192 bytes")
    if length <= 0:
        raise RequestError("400 Bad Request", "A JSON object is required")
    if environ.get("CONTENT_TYPE", "").split(";")[0].strip().lower() != "application/json":
        raise RequestError("415 Unsupported Media Type", "Use application/json")
    try:
        payload = json.loads(environ["wsgi.input"].read(length))
    except (ValueError, RecursionError) as error:
        raise RequestError("400 Bad Request", "Invalid JSON") from error
    if not isinstance(payload, dict):
        raise RequestError("400 Bad Request", "A JSON object is required")
    return payload


def connect(path):
    connection = sqlite3.connect(path, timeout=5)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def create_product(connection, payload):
    sku = payload.get("sku")
    name = payload.get("name")
    if not isinstance(sku, str) or not SKU.fullmatch(sku):
        raise RequestError("400 Bad Request", "SKU must be 1–32 uppercase letters, digits, underscores or hyphens")
    if not isinstance(name, str) or not 1 <= len(name.strip()) <= 100:
        raise RequestError("400 Bad Request", "Name must be 1–100 characters")
    name = name.strip()
    with connection:
        result = connection.execute(
            "INSERT INTO products (sku, name) VALUES (?, ?) ON CONFLICT(sku) DO NOTHING",
            (sku, name),
        )
        if result.rowcount == 0:
            raise RequestError("409 Conflict", "SKU already exists")
    return {"sku": sku, "name": name, "quantity": 0}


def record_movement(connection, sku, payload):
    delta = payload.get("delta")
    if type(delta) is not int or delta == 0 or abs(delta) > MAX_QUANTITY:
        raise RequestError("400 Bad Request", "Delta must be a nonzero integer within stock limits")
    with connection:
        connection.execute("BEGIN IMMEDIATE")
        row = connection.execute("SELECT quantity FROM products WHERE sku = ?", (sku,)).fetchone()
        if row is None:
            raise RequestError("404 Not Found", "Product not found")
        quantity = row["quantity"] + delta
        if not 0 <= quantity <= MAX_QUANTITY:
            raise RequestError("409 Conflict", "Movement would put stock outside allowed limits")
        connection.execute("UPDATE products SET quantity = ? WHERE sku = ?", (quantity, sku))
        result = connection.execute(
            "INSERT INTO movements (sku, delta, quantity) VALUES (?, ?, ?)",
            (sku, delta, quantity),
        )
        return dict(connection.execute("SELECT * FROM movements WHERE id = ?", (result.lastrowid,)).fetchone())


def route(connection, environ):
    path = environ.get("PATH_INFO", "")
    method = environ["REQUEST_METHOD"]
    if path == "/products":
        if method == "GET":
            products = connection.execute("SELECT * FROM products ORDER BY sku")
            return "200 OK", {"products": [dict(row) for row in products]}
        if method == "POST":
            return "201 Created", create_product(connection, read_json(environ))
        raise RequestError("405 Method Not Allowed", "Use GET or POST")
    movement_path = re.fullmatch(r"/products/([^/]+)/movements", path)
    if movement_path:
        sku = movement_path[1]
        if method == "POST":
            return "201 Created", record_movement(connection, sku, read_json(environ))
        if method == "GET":
            if connection.execute("SELECT 1 FROM products WHERE sku = ?", (sku,)).fetchone() is None:
                raise RequestError("404 Not Found", "Product not found")
            rows = connection.execute("SELECT * FROM movements WHERE sku = ? ORDER BY id", (sku,))
            return "200 OK", {"movements": [dict(row) for row in rows]}
        raise RequestError("405 Method Not Allowed", "Use GET or POST")
    raise RequestError("404 Not Found", "Route not found")


def make_app(path):
    with closing(connect(path)) as connection:
        connection.executescript(SCHEMA)

    def app(environ, start_response):
        headers = [("Content-Type", "application/json; charset=utf-8")]
        try:
            with closing(connect(path)) as connection:
                status, body = route(connection, environ)
        except RequestError as error:
            status, body = error.status, {"error": str(error)}
            if status.startswith("405"):
                headers.append(("Allow", "GET, POST"))
        except sqlite3.OperationalError as error:
            if error.sqlite_errorcode not in (sqlite3.SQLITE_BUSY, sqlite3.SQLITE_LOCKED):
                raise
            status, body = "503 Service Unavailable", {"error": "Database busy; try again"}
            headers.append(("Retry-After", "1"))
        data = json.dumps(body).encode("utf-8")
        start_response(status, [*headers, ("Content-Length", str(len(data)))])
        return [data]

    return app


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", type=Path, default=Path("stockroom.sqlite3"))
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    with make_server("127.0.0.1", args.port, make_app(args.db)) as server:
        print(f"Stockroom API listening on http://127.0.0.1:{server.server_port}", flush=True)
        server.serve_forever()

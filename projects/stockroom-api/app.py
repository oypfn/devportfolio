"""Local inventory service with an append-only movement history."""

import argparse
import json
import re
import sqlite3
from contextlib import closing
from pathlib import Path
from urllib.parse import parse_qs
from wsgiref.simple_server import make_server

SKU = re.compile(r"[A-Z0-9][A-Z0-9_-]{0,31}")
MAX_QUANTITY = 1_000_000_000
DEFAULT_PAGE_SIZE = 50
MAX_PAGE_SIZE = 200
IDEMPOTENCY_KEY = re.compile(r"[A-Za-z0-9._-]{1,128}")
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
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    idempotency_key TEXT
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
        raw = environ["wsgi.input"].read(length)
        if len(raw) != length:
            raise RequestError("400 Bad Request", "Incomplete request body")
        payload = json.loads(raw)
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
    try:
        name.encode("utf-8")
    except UnicodeEncodeError as error:
        raise RequestError("400 Bad Request", "Name contains invalid Unicode") from error
    with connection:
        result = connection.execute(
            "INSERT INTO products (sku, name) VALUES (?, ?) ON CONFLICT(sku) DO NOTHING",
            (sku, name),
        )
        if result.rowcount == 0:
            raise RequestError("409 Conflict", "SKU already exists")
    return {"sku": sku, "name": name, "quantity": 0}


def product_by_sku(connection, sku):
    product = connection.execute("SELECT * FROM products WHERE sku = ?", (sku,)).fetchone()
    if product is None:
        raise RequestError("404 Not Found", "Product not found")
    return product


def record_movement(connection, sku, payload, key):
    if key is not None and not IDEMPOTENCY_KEY.fullmatch(key):
        raise RequestError("400 Bad Request", "Invalid Idempotency-Key")
    delta = payload.get("delta")
    if type(delta) is not int or delta == 0 or abs(delta) > MAX_QUANTITY:
        raise RequestError("400 Bad Request", "Delta must be a nonzero integer within stock limits")
    with connection:
        connection.execute("BEGIN IMMEDIATE")
        product = product_by_sku(connection, sku)
        if key is not None:
            created = connection.execute(
                "SELECT id, sku, delta, quantity, created_at FROM movements WHERE sku = ? AND idempotency_key = ?",
                (sku, key),
            ).fetchone()
            if created is not None:
                if created["delta"] != delta:
                    raise RequestError("409 Conflict", "Idempotency-Key was used for a different delta")
                return "200 OK", dict(created)
        quantity = product["quantity"] + delta
        if not 0 <= quantity <= MAX_QUANTITY:
            raise RequestError("409 Conflict", "Movement would put stock outside allowed limits")
        connection.execute("UPDATE products SET quantity = ? WHERE sku = ?", (quantity, sku))
        result = connection.execute(
            "INSERT INTO movements (sku, delta, quantity, idempotency_key) VALUES (?, ?, ?, ?)",
            (sku, delta, quantity, key),
        )
        movement = connection.execute(
            "SELECT id, sku, delta, quantity, created_at FROM movements WHERE id = ?",
            (result.lastrowid,),
        ).fetchone()
        return "201 Created", dict(movement)


def read_query(environ, allowed):
    try:
        params = parse_qs(environ.get("QUERY_STRING", ""), keep_blank_values=True, max_num_fields=8)
    except ValueError as error:
        raise RequestError("400 Bad Request", "Too many query parameters") from error
    if set(params) - allowed or any(len(values) != 1 for values in params.values()):
        raise RequestError("400 Bad Request", "Unsupported or repeated query parameter")
    return {name: values[0] for name, values in params.items()}


def read_uint(value, name, minimum, maximum):
    if not re.fullmatch(r"[0-9]{1,10}", value) or not minimum <= int(value) <= maximum:
        raise RequestError("400 Bad Request", f"{name} must be an integer from {minimum} to {maximum}")
    return int(value)


def collection(connection, statement, arguments, key, query):
    if "limit" not in query and "offset" not in query:
        rows = connection.execute(statement, arguments)
        return {key: [dict(row) for row in rows]}
    limit = read_uint(query.get("limit", str(DEFAULT_PAGE_SIZE)), "limit", 1, MAX_PAGE_SIZE)
    offset = read_uint(query.get("offset", "0"), "offset", 0, MAX_QUANTITY)
    rows = connection.execute(statement + " LIMIT ? OFFSET ?", (*arguments, limit + 1, offset)).fetchall()
    return {
        key: [dict(row) for row in rows[:limit]],
        "pagination": {"limit": limit, "offset": offset, "next_offset": offset + limit if len(rows) > limit else None},
    }


def products(connection, environ):
    query = read_query(environ, {"q", "max_quantity", "limit", "offset"})
    search = query.get("q", "").strip()
    if len(search) > 100:
        raise RequestError("400 Bad Request", "q cannot exceed 100 characters")
    maximum = read_uint(query.get("max_quantity", str(MAX_QUANTITY)), "max_quantity", 0, MAX_QUANTITY)
    return collection(
        connection,
        "SELECT * FROM products WHERE quantity <= ? AND (instr(lower(sku), lower(?)) > 0"
        " OR instr(lower(name), lower(?)) > 0) ORDER BY sku",
        (maximum, search, search),
        "products",
        query,
    )


def route(connection, environ):
    path = environ.get("PATH_INFO", "")
    method = environ["REQUEST_METHOD"]
    if path == "/health":
        if method != "GET":
            raise RequestError("405 Method Not Allowed", "Use GET")
        connection.execute("SELECT 1 FROM products LIMIT 1")
        return "200 OK", {"status": "ok"}
    if path == "/products":
        if method == "GET":
            return "200 OK", products(connection, environ)
        if method == "POST":
            return "201 Created", create_product(connection, read_json(environ))
        raise RequestError("405 Method Not Allowed", "Use GET, POST")
    product_path = re.fullmatch(r"/products/([^/]+)(/movements)?", path)
    if product_path:
        sku, movements = product_path.groups()
        if not movements:
            if method != "GET":
                raise RequestError("405 Method Not Allowed", "Use GET")
            return "200 OK", dict(product_by_sku(connection, sku))
        if method == "POST":
            return record_movement(connection, sku, read_json(environ), environ.get("HTTP_IDEMPOTENCY_KEY"))
        if method == "GET":
            product_by_sku(connection, sku)
            query = read_query(environ, {"limit", "offset"})
            return "200 OK", collection(
                connection,
                "SELECT id, sku, delta, quantity, created_at FROM movements WHERE sku = ? ORDER BY id",
                (sku,),
                "movements",
                query,
            )
        raise RequestError("405 Method Not Allowed", "Use GET, POST")
    raise RequestError("404 Not Found", "Route not found")


def make_app(path):
    with closing(connect(path)) as connection:
        connection.executescript(SCHEMA)
        with connection:
            connection.execute("BEGIN IMMEDIATE")
            columns = {row["name"] for row in connection.execute("PRAGMA table_info(movements)")}
            if "idempotency_key" not in columns:
                connection.execute("ALTER TABLE movements ADD COLUMN idempotency_key TEXT")
            connection.execute(
                "CREATE UNIQUE INDEX IF NOT EXISTS movements_by_request"
                " ON movements(sku, idempotency_key) WHERE idempotency_key IS NOT NULL"
            )

    def app(environ, start_response):
        headers = [("Content-Type", "application/json; charset=utf-8")]
        try:
            with closing(connect(path)) as connection:
                status, body = route(connection, environ)
        except RequestError as error:
            status, body = error.status, {"error": str(error)}
            if status.startswith("405"):
                headers.append(("Allow", str(error).removeprefix("Use ")))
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

import io
import json
import sqlite3
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from wsgiref.util import setup_testing_defaults

from app import SCHEMA, make_app


class StockroomTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "stockroom.sqlite3"
        self.app = make_app(self.path)

    def request(self, method, path, body=None, *, query="", key=None):
        data = json.dumps(body).encode() if body is not None else b""
        environ = {}
        setup_testing_defaults(environ)
        environ.update(
            REQUEST_METHOD=method, PATH_INFO=path,
            CONTENT_LENGTH=str(len(data)), CONTENT_TYPE="application/json", QUERY_STRING=query,
        )
        if key is not None:
            environ["HTTP_IDEMPOTENCY_KEY"] = key
        environ["wsgi.input"] = io.BytesIO(data)
        response = []
        result = self.app(environ, lambda status, headers: response.append(status))
        return int(response[0].split()[0]), json.loads(b"".join(result))

    def test_movement_history_and_persistence(self):
        self.assertEqual(self.request("POST", "/products", {"sku": "BOX-01", "name": "Boxes"})[0], 201)
        path = "/products/BOX-01/movements"
        self.assertEqual(self.request("POST", path, {"delta": 4})[1]["quantity"], 4)
        self.assertEqual(self.request("POST", path, {"delta": -5})[0], 409)
        self.assertEqual(self.request("POST", path, {"delta": -2})[1]["quantity"], 2)
        self.app = make_app(self.path)
        self.assertEqual(self.request("GET", "/products")[1]["products"][0]["quantity"], 2)
        self.assertEqual([row["delta"] for row in self.request("GET", path)[1]["movements"]], [4, -2])

    def test_validation_and_conflicts(self):
        product = {"sku": "BOX-01", "name": "Boxes"}
        self.assertEqual(self.request("POST", "/products", {**product, "sku": "lower"})[0], 400)
        self.assertEqual(self.request("POST", "/products", {**product, "name": "\ud800"})[0], 400)
        self.assertEqual(self.request("POST", "/products", product)[0], 201)
        self.assertEqual(self.request("POST", "/products", product)[0], 409)
        self.assertEqual(self.request("POST", "/products/BOX-01/movements", {"delta": True})[0], 400)
        self.assertEqual(self.request("GET", "/products/NONE/movements")[0], 404)
        self.assertEqual(self.request("DELETE", "/products")[0], 405)

    def test_concurrent_withdrawals_cannot_oversell(self):
        self.request("POST", "/products", {"sku": "BOX-01", "name": "Boxes"})
        path = "/products/BOX-01/movements"
        self.request("POST", path, {"delta": 1})
        with ThreadPoolExecutor(max_workers=2) as workers:
            statuses = list(workers.map(lambda _: self.request("POST", path, {"delta": -1})[0], range(2)))
        self.assertEqual(sorted(statuses), [201, 409])
        self.assertEqual(len(self.request("GET", path)[1]["movements"]), 2)

    def test_stock_filters_and_pagination(self):
        for sku, name in (("BOX-01", "Cajas"), ("BOX-02", "Cajas grandes"), ("TAPE", "Cinta")):
            self.assertEqual(self.request("POST", "/products", {"sku": sku, "name": name})[0], 201)
        self.request("POST", "/products/BOX-01/movements", {"delta": 9})
        self.assertEqual(self.request("GET", "/products", query="q=CAJAS&max_quantity=5")[1]["products"], [
            {"sku": "BOX-02", "name": "Cajas grandes", "quantity": 0},
        ])
        status, page = self.request("GET", "/products", query="q=box&limit=1")
        self.assertEqual(status, 200)
        self.assertEqual(page["products"][0]["sku"], "BOX-01")
        self.assertEqual(page["pagination"], {"limit": 1, "offset": 0, "next_offset": 1})
        _, page = self.request("GET", "/products", query="q=box&limit=1&offset=1")
        self.assertEqual(page["products"][0]["sku"], "BOX-02")
        self.assertIsNone(page["pagination"]["next_offset"])
        self.assertEqual(self.request("GET", "/products", query="limit=0")[0], 400)
        self.assertEqual(self.request("GET", "/products", query="limit=1&limit=2")[0], 400)
        self.assertEqual(self.request("GET", "/products/BOX-01")[1]["quantity"], 9)
        self.assertEqual(self.request("GET", "/health"), (200, {"status": "ok"}))

    def test_concurrent_retries_replay_the_same_movement(self):
        self.request("POST", "/products", {"sku": "BOX-01", "name": "Boxes"})
        path = "/products/BOX-01/movements"
        with ThreadPoolExecutor(max_workers=2) as workers:
            responses = list(workers.map(
                lambda _: self.request("POST", path, {"delta": 5}, key="shipment-A"),
                range(2),
            ))
        self.assertEqual(sorted(status for status, _ in responses), [200, 201])
        self.assertEqual(responses[0][1], responses[1][1])
        self.assertEqual(self.request("POST", path, {"delta": 6}, key="shipment-A")[0], 409)
        self.assertEqual(self.request("POST", path, {"delta": 5}, key="invalid key")[0], 400)
        _, page = self.request("GET", path, query="limit=1")
        self.assertEqual(page["movements"], [responses[0][1]])
        self.assertIsNone(page["pagination"]["next_offset"])

    def test_existing_database_migrates_with_history_intact(self):
        old_path = self.path.with_name("legacy.sqlite3")
        with closing(sqlite3.connect(old_path)) as connection, connection:
            connection.executescript(SCHEMA.replace(",\n    idempotency_key TEXT", ""))
            connection.execute("INSERT INTO products VALUES ('BOX', 'Boxes', 3)")
            connection.execute("INSERT INTO movements (sku, delta, quantity) VALUES ('BOX', 3, 3)")
        self.app = make_app(old_path)
        path = "/products/BOX/movements"
        self.assertEqual(self.request("POST", path, {"delta": -1}, key="withdrawal")[0], 201)
        self.app = make_app(old_path)
        self.assertEqual(self.request("POST", path, {"delta": -1}, key="withdrawal")[0], 200)
        self.assertEqual([item["quantity"] for item in self.request("GET", path)[1]["movements"]], [3, 2])

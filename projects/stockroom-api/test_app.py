import io
import json
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from wsgiref.util import setup_testing_defaults

from app import make_app


class StockroomTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "stockroom.sqlite3"
        self.app = make_app(self.path)

    def request(self, method, path, body=None):
        data = json.dumps(body).encode() if body is not None else b""
        environ = {}
        setup_testing_defaults(environ)
        environ.update(
            REQUEST_METHOD=method, PATH_INFO=path,
            CONTENT_LENGTH=str(len(data)), CONTENT_TYPE="application/json",
        )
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

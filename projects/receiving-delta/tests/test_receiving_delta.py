import json
from threading import Thread
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from http.server import ThreadingHTTPServer
from reconcile import DEMO, InputError, compare, compare_payload, normalize
from server import Handler


class NormalizeTests(unittest.TestCase):
    def test_equivalent_formats(self):
        csv = '\ufeffsku,qty\r\n" box-01 ",12\r\nTAPE-02,0'
        xml = '<snapshot><item sku=" box-01 " qty="12"/><item sku="TAPE-02" qty="0"/></snapshot>'
        json_text = '[{"sku":" box-01 ","qty":12},{"sku":"TAPE-02","qty":0}]'
        for kind, body in (("xml", xml), ("csv", csv), ("json", json_text)):
            with self.subTest(kind=kind):
                self.assertEqual(normalize(kind, body), {"BOX-01": 12, "TAPE-02": 0})

    def test_empty_snapshot_is_explicit(self):
        for kind, body in (("xml", "<snapshot/>"), ("csv", "sku,qty\n"), ("json", "[]")):
            with self.subTest(kind=kind):
                self.assertEqual(normalize(kind, body), {})
        with self.assertRaisesRegex(InputError, "Pega un documento"):
            normalize("csv", "   ")

    def test_duplicate_after_normalization_has_location(self):
        with self.assertRaisesRegex(InputError, r"Línea 3: SKU duplicado \(BOX-01\)"):
            normalize("csv", "sku,qty\nbox-01,1\nBOX-01,3")

    def test_reject_duplicate_json_field(self):
        with self.assertRaisesRegex(InputError, "campo repetido"):
            normalize("json", '[{"sku":"A","qty":0,"qty":9}]')

    def test_reject_malformed_formats(self):
        for kind, body, message in (
            ("json", "[{", "JSON no válido"),
            ("csv", 'sku,qty\n"unterminated', "CSV no válido"),
            ("xml", "<snapshot><item>", "XML no válido"),
            ("csv", "sku,wrong\nA,0", "cabecera"),
            ("xml", "<snapshot><item sku='A' qty='0'/>text</snapshot>", "Registro 1"),
        ):
            with self.subTest(kind=kind, body=body), self.assertRaisesRegex(InputError, message):
                normalize(kind, body)

    def test_reject_xml_declarations_other_than_header(self):
        with self.assertRaisesRegex(InputError, "no admite declaraciones"):
            normalize("xml", "<!DOCTYPE snapshot><snapshot/>")
        self.assertEqual(normalize("xml", '<?xml version="1.0"?><snapshot/>'), {})

    def test_quantities_must_be_bounded_integers(self):
        for literal in ("true", "1.5", "-1", "1000000", '"1"', "null"):
            with self.subTest(literal=literal), self.assertRaisesRegex(InputError, "qty debe ser"):
                normalize("json", '[{"sku":"A","qty":' + literal + '}]')
        self.assertEqual(normalize("xml", '<snapshot><item sku="A" qty="999999"/></snapshot>'), {"A": 999999})

    def test_character_and_row_budgets(self):
        with self.assertRaisesRegex(InputError, "32 000"):
            normalize("csv", "sku,qty\n" + "A" * 32000)
        with self.assertRaisesRegex(InputError, "500 referencias"):
            normalize("csv", "sku,qty\n" + "\n".join(f"ITEM{i},1" for i in range(501)))

    def test_reject_unknown_skus_and_format(self):
        for sku in ("/.A", "ß"):
            with self.subTest(sku=sku), self.assertRaisesRegex(InputError, "SKU no válido"):
                normalize("csv", "sku,qty\n" + sku + ",1")
        with self.assertRaisesRegex(InputError, "Selecciona"):
            normalize([], "example")


class CompareTests(unittest.TestCase):
    def test_demo_covers_four_statuses(self):
        result, errors = compare_payload(DEMO)
        self.assertIsNone(errors)
        self.assertEqual(result["resumen"], {"cambio": 1, "falta": 1, "nuevo": 1, "igual": 1})
        self.assertEqual(
            [tuple(row[k] for k in ("sku", "esperada", "recibida", "delta", "estado")) for row in result["filas"]],
            [("BOX-01", 12, 10, -2, "cambio"), ("LABEL-03", 20, None, None, "falta"),
             ("WRAP-04", None, 5, None, "nuevo"), ("TAPE-02", 6, 6, 0, "igual")],
        )

    def test_missing_is_not_zero_and_positive_delta(self):
        rows = compare({"A": 0, "B": 0}, {"B": 3, "C": 0})["filas"]
        self.assertEqual(rows[0]["delta"], 3)
        self.assertEqual((rows[1]["recibida"], rows[1]["estado"]), (None, "falta"))
        self.assertEqual((rows[2]["recibida"], rows[2]["estado"]), (0, "nuevo"))

    def test_both_fail_without_partial_reconciliation(self):
        result, errors = compare_payload({"esperado": {"format": "json", "text": "x"}, "recibido": {}})
        self.assertIsNone(result)
        self.assertEqual(set(errors), {"esperado", "recibido"})


class LocalHttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        class QuietHandler(Handler):
            def log_message(self, *_):
                pass
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
        cls.thread = Thread(target=cls.server.serve_forever)
        cls.thread.start()
        cls.base = f"http://127.0.0.1:{cls.server.server_port}"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.thread.join()
        cls.server.server_close()

    def request(self, route, payload=None):
        data = json.dumps(payload).encode() if payload is not None else None
        return urlopen(Request(self.base + route, data, {"Content-Type": "application/json"}), timeout=3)

    def test_page_and_assets_serve(self):
        with self.request("/") as stream:
            self.assertIn(b'id="compare-form"', stream.read())
        with self.request("/app.js") as stream:
            self.assertEqual(stream.headers.get_content_type(), "text/javascript")
        with self.request("/style.css") as stream:
            self.assertEqual(stream.headers.get_content_type(), "text/css")

    def test_demo_through_public_api_routes(self):
        with self.request("/api/demo") as stream:
            payload = json.load(stream)
        with self.request("/api/compare", payload) as stream:
            self.assertEqual(json.load(stream)["filas"][0]["delta"], -2)

    def test_incomplete_documents_return_validation_status(self):
        payload = {**DEMO, "recibido": {"format": "csv", "text": "sku,qty\nA,x"}}
        with self.assertRaises(HTTPError) as error:
            self.request("/api/compare", payload)
        with error.exception as response:
            self.assertEqual(response.code, 422)
            data = json.load(response)
            self.assertIn("qty debe ser", data["errores"]["recibido"])
            self.assertNotIn("filas", data)

    def test_unknown_http_path_does_not_read_disk(self):
        with self.assertRaises(HTTPError) as error:
            self.request("/missing")
        with error.exception as response:
            self.assertEqual(response.code, 404)


if __name__ == "__main__":
    unittest.main()

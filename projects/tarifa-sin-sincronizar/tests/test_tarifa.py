import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from tarifa import compare

ROOT = Path(__file__).resolve().parents[1]
ROW = dict(hotel="bruma", canal="web", habitacion="doble", fecha="2027-01-16", moneda="EUR", centimos=12000, revision=7)

def state(src, dst):
    return [r["estado"] for r in compare(src, dst)]


class CompareTest(unittest.TestCase):
    def test_equal(self):
        self.assertEqual(state([ROW], [ROW]), ["coincide"])

    def test_stale_even_when_amount_matches(self):
        self.assertEqual(state([ROW], [ROW | {"revision": 6}]), ["revisión atrasada"])

    def test_ahead(self):
        self.assertEqual(state([ROW], [ROW | {"revision": 8}]), ["publicación adelantada"])

    def test_same_revision_different_amount(self):
        self.assertEqual(state([ROW], [ROW | {"centimos": 11000}]), ["importe distinto"])

    def test_no_join_across_dimensions(self):
        for k, v in dict(hotel="otro", canal="otro", habitacion="otro", fecha="2027-01-17").items():
            with self.subTest(key=k):
                self.assertCountEqual(state([ROW], [ROW | {k: v}]), ["sin publicación", "publicación extra"])

    def test_duplicate_is_not_overwritten(self):
        with self.assertRaisesRegex(ValueError, "fila 2: clave duplicada"):
            compare([], [ROW, ROW | {"centimos": 100}])

    def test_bad_rows(self):
        for field in ({"centimos": True}, {"revision": 0}, {"moneda": "USD"}, {"fecha": "2027-02-29"}):
            with self.subTest(field=field), self.assertRaisesRegex(ValueError, "fila 1"):
                compare([ROW | field], [])

    def test_demo_exit_and_details(self):
        result = subprocess.run([sys.executable, "tarifa.py", "demo.json"], cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(result.returncode, 1)
        rows = json.loads(result.stdout)
        self.assertCountEqual([row["estado"] for row in rows], ["revisión atrasada", "importe distinto", "sin publicación", "coincide"])
        stale = next(row for row in rows if row["estado"] == "revisión atrasada")
        self.assertEqual((stale["origen"], stale["publicado"]), ([12000, 7], [11000, 6]))

    def test_clean_and_invalid_exit(self):
        with tempfile.TemporaryDirectory() as folder:
            f = Path(folder) / "entrada.json"
            f.write_text(json.dumps({"origen": [ROW], "publicado": [ROW]}))
            run = lambda: subprocess.run([sys.executable, "tarifa.py", str(f)], cwd=ROOT, capture_output=True)
            self.assertEqual(run().returncode, 0)
            f.write_text("{", encoding="utf-8")
            self.assertEqual(run().returncode, 2)

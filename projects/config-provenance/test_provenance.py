import subprocess
import sys
import unittest
from provenance import resolve, unique

class ProvenanceTests(unittest.TestCase):
    def test_inheritance(self):
        self.assertEqual(resolve({"n": 2}, {"site": {}})["n"], (2, "Default", "default"))
    def test_false_is_override(self):
        self.assertEqual(resolve({"show": True}, {"site": {"show": False}})["show"], (False, "site", "override"))
    def test_zero_is_override(self):
        self.assertEqual(resolve({"n": 2}, {"site": {"n": 0}})["n"][0], 0)
    def test_reset_skips_previous_layer(self):
        self.assertEqual(resolve({"n": 2}, {"site": {"n": 4}, "kiosk": {"n": None}})["n"], (2, "kiosk", "reset"))
    def test_later_override_wins_after_reset(self):
        self.assertEqual(resolve({"n": 2}, {"site": {"n": None}, "kiosk": {"n": 3}})["n"][0], 3)
    def test_bool_is_not_int(self):
        with self.assertRaisesRegex(ValueError, "invalid type"):
            resolve({"n": 2}, {"site": {"n": True}})
    def test_unknown_key(self):
        with self.assertRaisesRegex(ValueError, "unknown setting"):
            resolve({"n": 2}, {"site": {"typo": 3}})
    def test_duplicate_keys(self):
        with self.assertRaisesRegex(ValueError, "duplicate key"):
            unique([("n", 2), ("n", 3)])
    def test_invalid_layer(self):
        with self.assertRaisesRegex(ValueError, "expected an object"):
            resolve({"n": 2}, {"site": []})
    def test_cli_valid_and_rejected(self):
        for file, code in [("display.json", 0), ("rejected.json", 2)]:
            run = subprocess.run([sys.executable, "provenance.py", file], capture_output=True, text=True)
            self.assertEqual(run.returncode, code)
            if code:
                self.assertEqual(run.stdout, "")
                self.assertIn("invalid type for page_size", run.stderr)
            else:
                self.assertIn("Kiosk | reset", run.stdout)
                self.assertIn("Store | override", run.stdout)

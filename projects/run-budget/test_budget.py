import copy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from budget import analyze, unique_keys

BASE = Path(__file__).parent
FIXTURE = BASE / "demo/report.json"


class BudgetTests(unittest.TestCase):
    def setUp(self):
        self.data = json.loads(FIXTURE.read_text())

    def test_exact_reserve_passes(self):
        entry = analyze(self.data)["alternatives"][1]
        self.assertEqual((entry["outcome"], entry["after"]), ("FITS", 6))

    def test_total_can_fit_and_cut_reserve(self):
        entry = analyze(self.data)["alternatives"][0]
        self.assertEqual((entry["outcome"], entry["after"]), ("CUTS RESERVE", 3))

    def test_deadline_miss_is_separate(self):
        entry = analyze(self.data)["alternatives"][2]
        self.assertEqual((entry["outcome"], entry["after"]), ("DEADLINE", -1))

    def test_remaining_is_not_spendable(self):
        result = analyze(self.data)
        self.assertEqual((result["spent"], result["remaining"], result["headroom"]), (17, 13, 7))

    def test_no_reserve_equality(self):
        self.data["cleanup_reserve_seconds"] = 0
        self.data["proposals"][0]["seconds"] = 13
        self.assertEqual(analyze(self.data)["alternatives"][0]["outcome"], "FITS")

    def test_spent_beyond_deadline(self):
        self.data["spent"][0]["seconds"] = 32
        result = analyze(self.data)
        self.assertEqual((result["remaining"], result["headroom"], result["reserve_shortfall"]), (-10, 0, 6))

    def test_already_in_reserve(self):
        self.data["spent"][0]["seconds"] = 20
        result = analyze(self.data)
        self.assertEqual((result["remaining"], result["reserve_shortfall"]), (2, 4))

    def test_no_mutating_the_inputs(self):
        baseline = copy.deepcopy(self.data)
        analyze(self.data)
        self.assertEqual(baseline, self.data)

    def test_invalid_integer_types(self):
        for value in (True, 1.0, -1, "7"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                self.data["proposals"][0]["seconds"] = value
                analyze(self.data)

    def test_duplicate_phase_names_rejected(self):
        self.data["proposals"][1]["name"] = " Full verification "
        with self.assertRaisesRegex(ValueError, "duplicate name"):
            analyze(self.data)

    def test_duplicate_json_keys_rejected(self):
        with self.assertRaisesRegex(ValueError, "duplicate JSON key"):
            json.loads('{"seconds":1,"seconds":2}', object_pairs_hook=unique_keys)

    def test_excessive_reserve_rejected(self):
        self.data["cleanup_reserve_seconds"] = 31
        with self.assertRaisesRegex(ValueError, "cleanup reserve"):
            analyze(self.data)

    def test_cli_json(self):
        run = subprocess.run([sys.executable, "-B", "budget.py", str(FIXTURE), "--json"],
                             cwd=BASE, capture_output=True, text=True, check=True)
        self.assertEqual(json.loads(run.stdout), analyze(self.data))

    def test_cli_invalid_file(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "bad.json"
            path.write_text('{"misc": 1}')
            run = subprocess.run([sys.executable, "-B", "budget.py", str(path)],
                                 cwd=BASE, capture_output=True, text=True)
        self.assertEqual(run.returncode, 2)
        self.assertEqual(run.stdout, "")
        self.assertIn("expected exactly these fields", run.stderr)


if __name__ == "__main__":
    unittest.main()

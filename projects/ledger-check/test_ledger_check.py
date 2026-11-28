import csv
import io
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from ledger_check import format_cents, read_ledger, reconcile, write_differences_csv


class LedgerTests(unittest.TestCase):
    def parse(self, content):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.csv"
            path.write_text(content, encoding="utf-8")
            return read_ledger(path)

    def test_parse_utf8_bom_refunds_and_exact_cents(self):
        self.assertEqual(self.parse("\ufeffreference,amount\n A ,-0.01\nB,10.1\n"), {"A": -1, "B": 1010})
        self.assertEqual(format_cents(-1), "-0.01")

    def test_reject_duplicate_references_and_invalid_rows(self):
        for content in (
            "reference,amount\nA,1\nA,2\n",
            "reference,amount\nA,1.234\n",
            "reference,amount\nA\n",
            "reference,amount,amount\nA,1,2\n",
        ):
            with self.subTest(content=content), self.assertRaises(ValueError):
                self.parse(content)

    def test_equal_totals_can_hide_differences(self):
        result = reconcile({"A": 100, "B": 200, "D": 50}, {"B": 150, "C": 150, "D": 50})
        self.assertEqual(result, {
            "matched": 1, "missing": ["A"], "unexpected": ["C"],
            "mismatches": [{"reference": "B", "expected_cents": 200, "actual_cents": 150}],
            "net_difference_cents": 0,
        })

    def test_tolerance_is_inclusive_and_keeps_the_actual_net_difference(self):
        report = reconcile({"A": 10, "B": 10, "C": 10}, {"A": 11, "B": 12, "C": 10}, 1)
        self.assertEqual(report["matched"], 2)
        self.assertEqual(report["within_tolerance"], 1)
        self.assertEqual(report["net_difference_cents"], 3)
        self.assertEqual([item["reference"] for item in report["mismatches"]], ["B"])

    def test_csv_reports_both_sides_and_escapes_formula_references(self):
        expected = {"=2+2": 5, "mismatch": 1}
        actual = {"new": 10, "mismatch": 2}
        output = io.StringIO()
        write_differences_csv(reconcile(expected, actual), expected, actual, output)
        rows = list(csv.reader(io.StringIO(output.getvalue())))
        self.assertEqual(rows[1:], [
            ["missing", "'=2+2", "5", ""],
            ["unexpected", "new", "", "10"],
            ["amount_mismatch", "mismatch", "1", "2"],
        ])

    def test_cli_supports_stdin_and_localized_csv_exports(self):
        script = Path(__file__).with_name("ledger_check.py")
        with tempfile.TemporaryDirectory() as folder:
            expected = Path(folder) / "expected.csv"
            expected.write_text("reference;amount\nA;1,30\n", encoding="utf-8")
            command = [sys.executable, script, expected, "-", "--delimiter", "semicolon",
                       "--decimal-separator", ",", "--json"]
            actual = "\ufeffreference;amount\nA;1,31\n"
            result = subprocess.run(command, input=actual, encoding="utf-8", capture_output=True, check=False)
            self.assertEqual(result.returncode, 1)
            self.assertEqual(json.loads(result.stdout)["net_difference_cents"], 1)
            result = subprocess.run(command + ["--tolerance-cents", "1"], input=actual, encoding="utf-8",
                                    capture_output=True, check=False)
            self.assertEqual(result.returncode, 0)
            self.assertEqual(json.loads(result.stdout)["within_tolerance"], 1)
            result = subprocess.run(command, input="reference;amount\nA;1.30\n", encoding="utf-8",
                                    capture_output=True, check=False)
            self.assertEqual(result.returncode, 2)
            self.assertIn("<stdin>:2:", result.stderr)

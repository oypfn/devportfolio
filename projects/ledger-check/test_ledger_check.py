import tempfile
import unittest
from pathlib import Path

from ledger_check import format_cents, read_ledger, reconcile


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

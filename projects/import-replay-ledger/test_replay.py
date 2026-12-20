import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from replay import Conflict, Ledger, Receipt

ROOT = Path(__file__).parent
FIRST = "first.csv  ACCEPT  +2 new  ·  0 replayed  ·  total 10 units\n"
RETRY = "retry.csv  ACCEPT  +1 new  ·  2 replayed  ·  total 13 units\n"
REJECT = "conflict.csv  REJECT  0 applied  ·  total 13 units\n"
CONFLICT = "line 3: receipt R-102 was NUT-8 × 4, not NUT-8 × 40\n"
HEADER = "receipt_id,sku,units\n"


class CliTest(unittest.TestCase):
    def cli(self, *files):
        return subprocess.run([sys.executable, "replay.py", *files], cwd=ROOT,
                              text=True, capture_output=True, timeout=5)

    def test_usage(self):
        r = self.cli()
        self.assertEqual((r.returncode, r.stdout), (2, ""))
        self.assertIn("Usage:", r.stderr)

    def test_help(self):
        r = self.cli("--help")
        self.assertEqual((r.returncode, r.stderr), (0, ""))
        self.assertIn("Usage:", r.stdout)

    def test_first_batch(self):
        r = self.cli("fixtures/first.csv")
        self.assertEqual((r.returncode, r.stdout, r.stderr), (0, FIRST, ""))

    def test_partial_retry(self):
        r = self.cli("fixtures/first.csv", "fixtures/retry.csv")
        self.assertEqual((r.returncode, r.stdout, r.stderr), (0, FIRST + RETRY, ""))

    def test_repeated_file(self):
        r = self.cli("fixtures/first.csv", "fixtures/first.csv")
        again = "first.csv  ACCEPT  +0 new  ·  2 replayed  ·  total 10 units\n"
        self.assertEqual((r.returncode, r.stdout, r.stderr), (0, FIRST + again, ""))

    def test_conflict_stops_later_files(self):
        r = self.cli("fixtures/first.csv", "fixtures/retry.csv", "fixtures/conflict.csv", "fixtures/first.csv")
        self.assertEqual((r.returncode, r.stdout, r.stderr), (1, FIRST + RETRY + REJECT, CONFLICT))

    def check_file(self, data, status, message):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp, "input.csv")
            path.write_bytes(data.encode("utf-8"))
            r = self.cli(str(path))
        self.assertEqual(r.returncode, status, r)
        self.assertIn(message, r.stdout if status == 0 else r.stderr)
        if status != 0:
            self.assertEqual(r.stdout, "")

    def test_wrong_header(self):
        self.check_file("sku,receipt_id,units\n", 2, "expected header")

    def test_field_count(self):
        self.check_file(HEADER + "R-1,A\n", 2, "line 2: expected three")

    def test_bad_quote(self):
        self.check_file(HEADER + 'R-1,"A,4\n', 2, "unexpected end of data")

    def test_zero_quantity(self):
        self.check_file(HEADER + "R-1,A,0\n", 2, "line 2: units")

    def test_too_many_digits(self):
        self.check_file(HEADER + "R-1,A,1234567890\n", 2, "line 2: units")

    def test_blank_id(self):
        self.check_file(HEADER + ",A,4\n", 2, "line 2: invalid receipt")

    def test_utf8_bom_crlf_and_canonical_number(self):
        d = "\ufeff" + HEADER + '\nR-1,"A",004\nR-1,A,4\n'
        self.check_file(d.replace("\n", "\r\n"), 0, "+1 new  ·  1 replayed  ·  total 4 units")


class LedgerTest(unittest.TestCase):
    def test_same_batch_conflict_rolls_back(self):
        ledger = Ledger()
        with self.assertRaises(Conflict):
            ledger.apply([(2, "R-1", Receipt("A", 4)), (3, "R-1", Receipt("B", 4))])
        self.assertEqual((ledger.receipts, ledger.units), ({}, 0))

    def test_rejected_new_key_does_not_leak_into_retry(self):
        ledger = Ledger()
        ledger.apply([(2, "R-1", Receipt("A", 4))])
        with self.assertRaises(Conflict):
            ledger.apply([(2, "R-2", Receipt("B", 6)), (3, "R-1", Receipt("A", 40))])
        self.assertEqual(ledger.apply([(2, "R-2", Receipt("B", 6))]), (1, 0))
        self.assertEqual(ledger.units, 10)

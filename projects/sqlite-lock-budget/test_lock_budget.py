import json
from pathlib import Path
import sqlite3
import subprocess
import sys
import unittest
from contextlib import closing

from lock_budget import run_lab, try_write


class LockBudgetTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rollback = run_lab("rollback")
        cls.commit = run_lab("commit")
        cls.scenarios = cls.rollback, cls.commit

    def test_journal(self):
        for result in self.scenarios:
            self.assertEqual(result["journal_mode"], "delete")

    def test_timeout(self):
        for result in self.scenarios:
            self.assertEqual(result["busy_timeout_ms"], 0)

    def test_pending_value_seen_only_by_a(self):
        for result in self.scenarios:
            self.assertEqual(result["initial"], 10)
            self.assertEqual(result["uncommitted_a"], 15)
            self.assertEqual(result["observed_before_attempt"], 10)

    def test_busy_exact_error_code(self):
        for result in self.scenarios:
            self.assertEqual(result["first_attempt"]["result"], "SQLITE_BUSY")
            self.assertEqual(result["first_attempt"]["code"], sqlite3.SQLITE_BUSY)

    def test_rejected_attempt_never_starts_transaction(self):
        for result in self.scenarios:
            self.assertIs(result["first_attempt"]["transaction_active"], False)

    def test_rejected_attempt_does_no_update(self):
        for result in self.scenarios:
            self.assertEqual(result["first_attempt"]["updates"], 0)
            self.assertEqual(result["observed_after_attempt"], 10)

    def test_rollback_restores_previous_value(self):
        self.assertEqual(self.rollback["observed_after_release"], 10)

    def test_commit_makes_pending_value_visible(self):
        self.assertEqual(self.commit["observed_after_release"], 15)

    def test_retry_commits_exactly_one_update(self):
        for result in self.scenarios:
            self.assertEqual(result["retry"]["result"], "COMMITTED")
            self.assertEqual(result["retry"]["updates"], 1)
            self.assertIs(result["retry"]["transaction_active"], False)

    def test_final_values_from_both_connections(self):
        for result, expected in ((self.rollback, 11), (self.commit, 16)):
            self.assertEqual(result["final_a"], expected)
            self.assertEqual(result["final_b"], expected)

    def test_fresh_connection_reads_persisted_quantity(self):
        self.assertEqual(self.rollback["persisted"], 11)
        self.assertEqual(self.commit["persisted"], 16)

    def test_independent_repeatable_runs(self):
        self.assertEqual(run_lab("commit"), self.commit)
        self.assertEqual(run_lab("rollback"), self.rollback)

    def test_invalid_release(self):
        with self.assertRaises(ValueError):
            run_lab("discard")

    def test_schema_error_is_not_classified_busy(self):
        with closing(sqlite3.connect(":memory:", isolation_level=None)) as connection:
            with self.assertRaises(sqlite3.OperationalError):
                try_write(connection, 1)
            self.assertFalse(connection.in_transaction)

    def test_entry_error_is_not_classified_busy(self):
        with closing(sqlite3.connect(":memory:", isolation_level=None)) as connection:
            connection.execute("BEGIN")
            with self.assertRaises(sqlite3.OperationalError):
                try_write(connection, 1)
            self.assertTrue(connection.in_transaction)
            connection.rollback()

    def cli(self, *args):
        return subprocess.run([sys.executable, "-B", "lock_budget.py", *args],
                              cwd=Path(__file__).parent, capture_output=True,
                              text=True, timeout=10)

    def test_cli_json_both(self):
        process = self.cli("--json")
        self.assertEqual(process.returncode, 0, process.stderr)
        self.assertEqual(json.loads(process.stdout), list(self.scenarios))

    def test_cli_select_scenario(self):
        for scenario in self.scenarios:
            result = self.cli("--json", "--release", scenario["release"])
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(json.loads(result.stdout), [scenario])

    def test_cli_text(self):
        result = self.cli()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout.count("SQLITE_BUSY | updates: 0"), 2)
        self.assertIn("Reopened quantity: 11", result.stdout)
        self.assertIn("Reopened quantity: 16", result.stdout)

    def test_cli_invalid(self):
        result = self.cli("--release", "discard")
        self.assertEqual(result.returncode, 2)
        self.assertEqual(result.stdout, "")


if __name__ == "__main__":
    unittest.main()

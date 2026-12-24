import copy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from retention import plan

FIXTURE = Path(__file__).parent / "demo/nightly.json"
SCRIPT = Path(__file__).parent / "retention.py"


class RetentionTests(unittest.TestCase):
    def setUp(self):
        self.data = json.loads(FIXTURE.read_text())

    def row(self, key):
        return next(x for x in plan(self.data)["entries"] if x["id"] == key)

    def test_counts(self):
        result = plan(self.data)
        self.assertEqual((3, 4), (result["keep"], result["review"]))
        self.assertEqual(result["first_day_utc"], "2026-12-22")

    def test_failed_latest_does_not_replace_success(self):
        self.assertEqual(plan(self.data)["newest_success"], "B-06")
        self.assertEqual(self.row("B-07")["reasons"], ["failed attempt"])

    def test_same_day_superseded(self):
        self.assertEqual(self.row("B-04")["reasons"], ["superseded on same day"])

    def test_hold_outside_window(self):
        self.assertEqual(self.row("B-02")["disposition"], "KEEP")
        self.assertEqual(self.row("B-01")["disposition"], "REVIEW")

    def test_stale_newest_is_preserved(self):
        self.data["as_of"] = "2026-12-31T21:00:00Z"
        self.assertEqual(self.row("B-06")["reasons"], ["newest reported success"])

    def test_no_success_blocks_review(self):
        for row in self.data["backups"]:
            row["status"] = "failed"
        result = plan(self.data)
        self.assertTrue(result["policy_blocked"])
        self.assertEqual(result["review"], 0)

    def test_order_independent(self):
        result = plan(self.data)
        self.data["backups"].reverse()
        self.assertEqual(plan(self.data), result)

    def test_tied_timestamp_by_id(self):
        row = dict(self.data["backups"][1], id="A-00")
        self.data["backups"].append(row)
        self.assertEqual(plan(self.data)["newest_success"], "A-00")
        self.assertEqual(self.row("B-06")["disposition"], "REVIEW")

    def test_duplicate_id(self):
        self.data["backups"].append(self.data["backups"][0])
        with self.assertRaisesRegex(ValueError, "duplicate backup ID"):
            plan(self.data)

    def test_invalid_days(self):
        for day in (True, 0, 366, 2.5):
            self.data["days"] = day
            with self.assertRaises(ValueError):
                plan(self.data)

    def test_future_timestamp(self):
        self.data["backups"][0]["time"] = "2026-12-25T01:00:00Z"
        with self.assertRaisesRegex(ValueError, "future backup"):
            plan(self.data)

    def test_wrong_boolean(self):
        self.data["backups"][0]["hold"] = "false"
        with self.assertRaises(ValueError):
            plan(self.data)

    def test_read_only(self):
        original = copy.deepcopy(self.data)
        plan(self.data)
        self.assertEqual(self.data, original)
        previous = FIXTURE.read_bytes()
        run = subprocess.run([sys.executable, "-B", str(SCRIPT), str(FIXTURE), "--json"],
                             capture_output=True, text=True)
        self.assertEqual(run.returncode, 0)
        self.assertEqual(json.loads(run.stdout), plan(self.data))
        self.assertEqual(FIXTURE.read_bytes(), previous)

    def test_cli_blocked(self):
        for row in self.data["backups"]:
            row["status"] = "failed"
        with tempfile.TemporaryDirectory() as folder:
            fixture = Path(folder) / "data.json"
            fixture.write_text(json.dumps(self.data))
            run = subprocess.run([sys.executable, "-B", str(SCRIPT), str(fixture), "--json"],
                                 capture_output=True, text=True)
            self.assertEqual(run.returncode, 1)
            self.assertTrue(json.loads(run.stdout)["policy_blocked"])

    def test_cli_duplicate_keys(self):
        with tempfile.TemporaryDirectory() as folder:
            fixture = Path(folder) / "data.json"
            fixture.write_text('{"days": 1, "days": 2}')
            run = subprocess.run([sys.executable, "-B", str(SCRIPT), str(fixture)],
                                 capture_output=True, text=True)
            self.assertEqual(run.returncode, 2)
            self.assertIn("duplicate key", run.stderr)
            self.assertEqual(run.stdout, "")


if __name__ == "__main__":
    unittest.main()

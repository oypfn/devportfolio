import csv
import itertools
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from shard import distribute, load

ROOT = Path(__file__).parent


def cli(file, workers):
    return subprocess.run([sys.executable, str(ROOT / "shard.py"), str(file),
                           "--workers", str(workers)], capture_output=True, text=True)


class PlannerTest(unittest.TestCase):
    def load_text(self, text):
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder) / "timings.csv"
            file.write_text(text, encoding="utf-8")
            return load(file)

    def test_bad_header(self):
        with self.assertRaisesRegex(ValueError, "header"):
            self.load_text("seconds,suite\n5,a\n")

    def test_duplicate(self):
        with self.assertRaisesRegex(ValueError, "Line 3.*duplicate"):
            self.load_text("suite,seconds\na,1\na,2\n")

    def test_invalid_seconds(self):
        for value in ("0", "-1", "1.5", "1000000"):
            with self.subTest(value=value), self.assertRaisesRegex(ValueError, "positive"):
                self.load_text(f"suite,seconds\na,{value}\n")

    def test_empty(self):
        with self.assertRaisesRegex(ValueError, "No suites"):
            self.load_text("suite,seconds\n")

    def test_extra_field(self):
        with self.assertRaisesRegex(ValueError, "two fields"):
            self.load_text("suite,seconds\na,1,extra\n")

    def test_malformed_quote(self):
        with self.assertRaises(csv.Error):
            self.load_text('suite,seconds\n"a,4\n')

    def test_blank_or_missing_name(self):
        for name in ("", " ", "name with spaces"):
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, "name"):
                self.load_text(f"suite,seconds\n{name},1\n")

    def test_order_invariant_even_on_ties(self):
        pairs = [("a", 9), ("b", 9), ("c", 1), ("d", 3)]
        for order in itertools.permutations(pairs):
            self.assertEqual(distribute(dict(pairs), 3, True), distribute(dict(order), 3, True))

    def test_each_suite_once(self):
        values = load(ROOT / "examples/timings.csv")
        for strategy in (False, True):
            plan = distribute(values, 3, strategy)
            flat = [name for worker in plan["workers"] for name in worker["suites"]]
            self.assertCountEqual(flat, values.keys())
            for worker in plan["workers"]:
                self.assertEqual(worker["seconds"], sum(values[n] for n in worker["suites"]))

    def test_does_not_always_beat_round_robin(self):
        values = dict(zip("abcdefg", [5, 20, 17, 6, 4, 9, 15]))
        self.assertGreater(distribute(values, 3, True)["max_seconds"],
                                distribute(values, 3, False)["max_seconds"])

    def test_cli_example(self):
        proc = cli(ROOT / "examples/timings.csv", 3)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        result = json.loads(proc.stdout)
        self.assertEqual(result["lower_bound_seconds"], 185)
        self.assertEqual(result["total_seconds"], 555)
        self.assertEqual(result["round_robin"]["max_seconds"], 280)
        self.assertEqual(result["longest_first"]["max_seconds"], 190)

    def test_cli_invalid_workers_have_no_plan(self):
        for count in (0, 11, 64):
            proc = cli(ROOT / "examples/timings.csv", count)
            self.assertEqual((proc.returncode, proc.stdout), (2, ""))
            self.assertIn("Workers", proc.stderr)

    def test_cli_one_worker(self):
        result = json.loads(cli(ROOT / "examples/timings.csv", 1).stdout)
        self.assertEqual({result[k]["max_seconds"] for k in ("round_robin", "longest_first")}, {555})

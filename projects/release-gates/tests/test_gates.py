import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from gates import audit

ROOT = Path(__file__).resolve().parents[1]


def item(key, state="pending", *deps):
    return {"id": key, "state": state, "requires": list(deps)}


def run(*items):
    return audit({"checks": list(items)})


class GateTests(unittest.TestCase):
    def test_all_passed_is_ready(self):
        self.assertTrue(run(item("a", "passed"), item("b", "passed", "a"))["release_ready"])

    def test_pending_root_is_actionable(self):
        report = run(item("a"), item("b", "pending", "a"))
        self.assertEqual(report["counts"], dict(passed=0, ready=1, blocked=1, failed=0))
        self.assertEqual(report["checks"][1]["blockers"], ["a"])

    def test_false_pass_cannot_unlock_descendants(self):
        report = run(item("a", "failed"), item("b", "passed", "a"), item("c", "pending", "b"))
        self.assertTrue(report["checks"][1]["inconsistent"])
        self.assertEqual(report["checks"][2]["blockers"], ["a"])

    def test_diamond_reports_one_root(self):
        report = run(item("a"), item("b", "pending", "a"), item("c", "pending", "a"),
                     item("d", "pending", "b", "c"))
        self.assertEqual(report["checks"][-1]["blockers"], ["a"])

    def test_independent_roots_are_both_visible(self):
        report = run(item("z"), item("a", "failed"), item("c", "pending", "z", "a"))
        self.assertEqual(report["checks"][-1]["blockers"], ["a", "z"])

    def test_cycle_is_an_input_error(self):
        with self.assertRaisesRegex(ValueError, "cycle"):
            run(item("a", "pending", "b"), item("b", "pending", "a"))

    def test_unknown_reference(self):
        with self.assertRaisesRegex(ValueError, "Unknown prerequisite"):
            run(item("a", "pending", "ghost"))

    def test_duplicate_check_and_prerequisite(self):
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            run(item("a"), item("a"))
        with self.assertRaisesRegex(ValueError, "Repeated"):
            run(item("a"), item("b", "pending", "a", "a"))

    def test_bad_state_and_empty_graph(self):
        for data in ({"checks": []}, {"checks": [item("a", [])]}):
            with self.subTest(data=data), self.assertRaises(ValueError):
                audit(data)

    def test_check_order_is_deterministic(self):
        items = [item("a", "passed"), item("b", "pending", "a"), item("c", "failed")]
        self.assertEqual(run(*items), run(*reversed(items)))

    def test_cli_examples_and_exit_codes(self):
        def cli(path, *args):
            return subprocess.run([sys.executable, "gates.py", str(path), *args],
                                  cwd=ROOT, text=True, capture_output=True)
        demo = cli("checklist.json", "--json")
        self.assertEqual(demo.returncode, 1)
        self.assertEqual(json.loads(demo.stdout)["counts"], dict(passed=1, ready=1, blocked=3, failed=1))
        self.assertIn("recorded as passed too soon", cli("checklist.json").stdout)
        with tempfile.TemporaryDirectory() as folder:
            ready = Path(folder) / "ready.json"
            ready.write_text(json.dumps({"checks": [item("build", "passed")]}))
            self.assertEqual(cli(ready).returncode, 0)
            ready.write_text("{bad")
            self.assertEqual(cli(ready).returncode, 2)

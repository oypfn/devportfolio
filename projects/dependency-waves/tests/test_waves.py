import itertools
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from waves import PlanError, plan

ROOT = Path(__file__).resolve().parents[1]
DEMO = ROOT / "demo.py"


def tasks(*rows):
    return {"tasks": [{"id": name, "after": list(after)} for name, after in rows]}


class PlannerTests(unittest.TestCase):
    def test_merge_waits_for_both_branches(self):
        data = tasks(("box", ("kit", "label")), ("kit", ("parts",)),
                     ("label", ()), ("parts", ()))
        self.assertEqual(plan(data)["waves"], [["label", "parts"], ["kit"], ["box"]])

    def test_order_does_not_change_with_row_input(self):
        rows = (("pack", ("assemble", "print")), ("assemble", ()), ("print", ()))
        for ordering in itertools.permutations(rows):
            self.assertEqual(plan(tasks(*ordering))["waves"], [["assemble", "print"], ["pack"]])

    def test_missing_prerequisite_even_if_other_tasks_ready(self):
        with self.assertRaisesRegex(PlanError, "pack: unknown prerequisite 'print'"):
            plan(tasks(("assemble", ()), ("pack", ("print",))))

    def test_cycle_excludes_blocked_dependants(self):
        with self.assertRaisesRegex(PlanError, "Dependency cycle: a -> b -> a$"):
            plan(tasks(("archive", ("a",)), ("a", ("b",)), ("b", ("a",))))

    def test_self_loop(self):
        with self.assertRaisesRegex(PlanError, "pack -> pack$"):
            plan(tasks(("pack", ("pack",))))

    def test_duplicate_task(self):
        with self.assertRaisesRegex(PlanError, "Duplicate task id: unpack"):
            plan(tasks(("unpack", ()), ("unpack", ())))

    def test_duplicate_prerequisites(self):
        with self.assertRaisesRegex(PlanError, "duplicate prerequisite"):
            plan(tasks(("b", ("a", "a")), ("a", ())))

    def test_invalid_schema_or_id(self):
        for data in ({}, {"tasks": "bad"}, {"tasks": []}, tasks(("A", ())),
                     {"tasks": [{"id": "a", "after": [3]}]}):
            with self.subTest(data=data), self.assertRaises(PlanError):
                plan(data)

    def test_task_limit_and_max_depth(self):
        chain = [(f"a{i}", (f"a{i-1}",) if i else ()) for i in range(200)]
        self.assertEqual(plan(tasks(*chain))["waves"][-1], ["a199"])
        with self.assertRaisesRegex(PlanError, "1 to 200"):
            plan(tasks(*chain, ("extra", ())))

    def test_all_forward_edge_sets_in_five_task_graph(self):
        names = "abcde"
        edges = [(before, after) for before, after in itertools.combinations(names, 2)]
        for mask in range(1 << len(edges)):
            after_map = {name: [] for name in names}
            for offset, (before, after) in enumerate(edges):
                if mask & (1 << offset):
                    after_map[after].append(before)
            # Independent reference ordered by construction of this DAG family.
            levels = {}
            for name in names:
                levels[name] = 1 + max((levels[dep] for dep in after_map[name]), default=0)
            report = plan(tasks(*reversed(list(after_map.items()))))
            observed = {name: wave for wave, ids in enumerate(report["waves"], 1) for name in ids}
            self.assertEqual(observed, levels, f"edge mask: {mask}")

    def test_bundled_cli_demo_json(self):
        run = subprocess.run([sys.executable, str(DEMO), "--json"], cwd="/tmp",
                             capture_output=True, text=True, check=True)
        self.assertEqual(json.loads(run.stdout), {"tasks": 6, "waves": [
            ["count-parts", "design-labels"], ["assemble-kits", "print-labels"],
            ["pack-boxes"], ["dispatch"],
        ]})
        self.assertEqual(run.stderr, "")

    def test_cycle_exits_with_no_partial_stdout(self):
        run = subprocess.run([sys.executable, str(DEMO), "--json", str(ROOT / "cycle.json")],
                             capture_output=True, text=True)
        self.assertEqual(run.returncode, 2)
        self.assertEqual(run.stdout, "")
        self.assertIn("dispatch -> pack-boxes -> dispatch", run.stderr)

    def test_bad_json_exits_cleanly(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "bad.json"
            path.write_text("{", encoding="utf-8")
            run = subprocess.run([sys.executable, str(DEMO), str(path)],
                                 capture_output=True, text=True)
        self.assertEqual(run.returncode, 2)
        self.assertEqual(run.stdout, "")
        self.assertTrue(run.stderr.startswith("No plan: "))
        self.assertNotIn("Traceback", run.stderr)

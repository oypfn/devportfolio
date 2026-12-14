import json
import subprocess
import sys
import unittest
from rollout import cohort_delta, score

subjects = [f"Kiosk-{i:02}" for i in range(1, 11)]

class RolloutTests(unittest.TestCase):
    def test_zero_to_full(self):
        self.assertEqual(cohort_delta("new-list", subjects, 0, 100)["newly_enabled"], subjects)
    def test_full_to_zero(self):
        self.assertEqual(cohort_delta("new-list", subjects, 100, 0)["newly_disabled"], subjects)
    def test_equal_percent(self):
        g = cohort_delta("new-list", subjects, 60, 60)
        self.assertEqual((g["newly_disabled"],g["newly_enabled"]), ([], []))
    def test_order_independent(self):
        self.assertEqual(cohort_delta("x", subjects, 5, 65), cohort_delta("x", subjects[::-1], 5, 65))
    def test_new_ids_do_not_move_old_ids(self):
        g = cohort_delta("x", subjects, 5, 65)
        more = cohort_delta("x", subjects+["Kiosk-99"], 5, 65)
        self.assertEqual(g, {tag:[s for s in ids if s in subjects] for tag,ids in more.items()})
    def test_every_increase_preserves_enabled_subjects(self):
        for p in range(101):
            g = cohort_delta("new-list", subjects, p, 100)
            self.assertFalse(g["newly_disabled"])
            self.assertEqual(sorted(g["stays_enabled"]+g["newly_enabled"]), subjects)
    def test_feature_and_subject_boundaries_are_distinct(self):
        self.assertNotEqual(score("ab","c"), score("a","bc"))
    def test_rejects_bad_percent_and_bool(self):
        for n in (-1, 101, True, 20.5):
            with self.assertRaises(ValueError):
                cohort_delta("x", subjects, n, 20)
    def test_rejects_duplicate_ids(self):
        with self.assertRaisesRegex(ValueError, "duplicate"):
            cohort_delta("x", ["a","a"], 0, 1)
    def test_rejects_empty_inputs(self):
        for key, ids in (("x", []), (" ", subjects), ("ok", [""])):
            with self.assertRaises(ValueError):
                cohort_delta(key, ids, 0, 5)
    def test_json_cli_returns_exact_preview(self):
        run = subprocess.run([sys.executable,"rollout.py","demo.json","--feature","new-list",
            "--before","20","--after","60","--json"], check=True,capture_output=True,text=True)
        self.assertEqual(json.loads(run.stdout), cohort_delta("new-list",subjects,20,60))

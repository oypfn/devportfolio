import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from compare import changes

HERE = Path(__file__).parent

class DiffTests(unittest.TestCase):
    def test_equal_ignores_map_order(self):
        self.assertEqual(list(changes({"b":1,"a":2},{"a":2,"b":1})), [])
    def test_bool_distinct_from_int(self):
        self.assertEqual(list(changes(True, 1)), [("", "type")])
    def test_path_escape(self):
        self.assertEqual(list(changes({"a/b~":1},{"a/b~":2})), [("/a~1b~0","changed")])
    def test_arrays(self):
        self.assertEqual(list(changes([1],[1,2])), [("/1","added")])
        self.assertEqual(list(changes([1,2],[1])), [("/1","removed")])
    def test_nested_order(self):
        self.assertEqual(list(changes({"z":1,"a":{}},{"a":{"k":2}})),
                         [("/a/k","added"),("/z","removed")])

class CLITests(unittest.TestCase):
    def run_cli(self, old, new, *flags):
        return subprocess.run([sys.executable,str(HERE/"compare.py"),str(old),str(new),*flags],
                              capture_output=True,text=True)
    def test_demo_json_report(self):
        proc=self.run_cli(HERE/"baseline.json",HERE/"candidate.json","--json")
        self.assertEqual(proc.returncode,1)
        self.assertEqual([(i["path"],i["kind"]) for i in json.loads(proc.stdout)],
                         [("/items/0/available","type"),("/meta","added"),
                          ("/revision","changed"),("/warehouse","removed")])
    def test_equal_exit_zero(self):
        proc=self.run_cli(HERE/"baseline.json",HERE/"baseline.json")
        self.assertEqual((proc.returncode,proc.stdout.strip()),(0,"No changes."))
    def test_rejects_duplicate_and_invalid_number(self):
        with tempfile.TemporaryDirectory() as work:
            bad=Path(work)/"bad.json"
            for value in ('{"x":1,"x":2}', '{"x":NaN}'):
                bad.write_text(value)
                proc=self.run_cli(HERE/"baseline.json",bad)
                self.assertEqual(proc.returncode,2)
                self.assertIn("Invalid fixture",proc.stderr)
if __name__=="__main__":
    unittest.main()

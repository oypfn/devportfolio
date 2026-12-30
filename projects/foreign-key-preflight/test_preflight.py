import json
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from preflight import audit, connect, create_fixture, run_demo, violations

SCRIPT = Path(__file__).with_name("preflight.py")


class PreflightTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.db = Path(self.tmp.name) / "legacy #?.sqlite"
        create_fixture(self.db)

    def cli(self, *args):
        return subprocess.run([sys.executable, "-B", str(SCRIPT), *map(str,args)],
                              capture_output=True, text=True, timeout=10)

    def test_exact_orphan(self):
        self.assertEqual(audit(self.db), {"violations": [
            {"child_table": "receiving", "rowid": 2, "parent_table":"catalog", "constraint_id":0}
        ]})

    def test_partial_null_not_violation(self):
        self.assertNotIn(3, [v["rowid"] for v in audit(self.db)["violations"]])

    def test_both_columns_required(self):
        with closing(connect(self.db)) as conn:
            with self.assertRaises(sqlite3.IntegrityError):
                conn.execute("INSERT INTO receiving VALUES (4,'SOUTH','A')")

    def test_same_valid_tuple_allowed(self):
        with closing(connect(self.db)) as conn, conn:
            conn.execute("INSERT INTO receiving VALUES (4,'SOUTH','B')")
        self.assertEqual(len(audit(self.db)["violations"]), 1)

    def test_fk_on_does_not_repair(self):
        with closing(connect(self.db)) as conn:
            self.assertEqual(conn.execute("PRAGMA foreign_keys").fetchone(), (1,))
            self.assertEqual(len(violations(conn)), 1)

    def test_connection_local_setting(self):
        with closing(connect(self.db, enforce=False)) as a, closing(connect(self.db)) as b:
            self.assertEqual(a.execute("PRAGMA foreign_keys").fetchone(), (0,))
            self.assertEqual(b.execute("PRAGMA foreign_keys").fetchone(), (1,))

    def test_readonly_connection(self):
        with closing(connect(self.db, read_only=True)) as conn:
            with self.assertRaises(sqlite3.OperationalError):
                conn.execute("DELETE FROM receiving")

    def test_audit_file_unchanged(self):
        before = self.db.read_bytes()
        audit(self.db)
        self.assertEqual(before, self.db.read_bytes())

    def test_zero_violation_after_explicit_correction(self):
        with closing(connect(self.db)) as conn, conn:
            conn.execute("UPDATE receiving SET warehouse='SOUTH' WHERE id=2")
        self.assertEqual(audit(self.db), {"violations":[]})

    def test_multiple_violations_deterministic_order(self):
        with closing(connect(self.db,enforce=False)) as conn, conn:
            conn.execute("INSERT INTO receiving VALUES (5,'X','Y'), (4,'Y','Z')")
        self.assertEqual([x["rowid"] for x in audit(self.db)["violations"]], [2,4,5])

    def test_without_rowid_violations(self):
        with closing(connect(self.db,enforce=False)) as conn, conn:
            conn.execute("CREATE TABLE other (id TEXT PRIMARY KEY, wh TEXT, sku TEXT, FOREIGN KEY (wh,sku) REFERENCES catalog(warehouse,sku)) WITHOUT ROWID")
            conn.execute("INSERT INTO other VALUES ('t','X','Y')")
        self.assertIsNone(audit(self.db)["violations"][0]["rowid"])

    def test_multiple_constraints_in_same_row(self):
        with closing(connect(self.db,enforce=False)) as conn, conn:
            conn.execute("CREATE TABLE multi (id INTEGER PRIMARY KEY, a TEXT,b TEXT,c TEXT,d TEXT, FOREIGN KEY(a,b) REFERENCES catalog(warehouse,sku), FOREIGN KEY(c,d) REFERENCES catalog(warehouse,sku))")
            conn.execute("INSERT INTO multi VALUES (1,'X','Y','Y','Z')")
        self.assertEqual([v["constraint_id"] for v in audit(self.db)["violations"] if v["child_table"]=="multi"], [0,1])

    def test_cli_violation_status(self):
        result = self.cli("--audit", self.db)
        self.assertEqual(result.returncode, 1)
        self.assertEqual(json.loads(result.stdout), audit(self.db))
        self.assertEqual(result.stderr, "")

    def test_cli_clean_status(self):
        with closing(connect(self.db)) as conn, conn:
            conn.execute("UPDATE receiving SET warehouse='SOUTH' WHERE id=2")
        result = self.cli("--audit", self.db)
        self.assertEqual(result.returncode, 0)
        self.assertEqual(json.loads(result.stdout), {"violations":[]})

    def test_cli_missing_does_not_create(self):
        missing = Path(self.tmp.name) / "absent.sqlite"
        result = self.cli("--audit", missing)
        self.assertEqual(result.returncode, 2)
        self.assertFalse(missing.exists())
        self.assertEqual(result.stdout, "")

    def test_cli_non_database(self):
        broken = Path(self.tmp.name) / "broken.sqlite"
        broken.write_text("not a database")
        result = self.cli("--audit", broken)
        self.assertEqual(result.returncode, 2)
        self.assertEqual(result.stdout, "")

    def test_cli_schema_mismatch(self):
        with closing(connect(self.db,enforce=False)) as conn, conn:
            conn.execute("CREATE TABLE parent_bad(x TEXT)")
            conn.execute("CREATE TABLE child_bad(y TEXT REFERENCES parent_bad(x))")
        result = self.cli("--audit", self.db)
        self.assertEqual(result.returncode, 2)
        self.assertEqual(result.stdout, "")

    def test_demo_actual_cli(self):
        result = self.cli("--demo")
        self.assertEqual(result.returncode, 0)
        data = json.loads(result.stdout)
        self.assertEqual(data, run_demo())
        self.assertTrue(data["enabled"])
        self.assertEqual(data["new_insert"], "SQLITE_CONSTRAINT_FOREIGNKEY")
        self.assertEqual(data["legacy"], data["after_rejection"])
        self.assertEqual(data["rows_before"], data["rows_after_rejection"])
        self.assertEqual(data["after_fixture_correction"], [])
        self.assertEqual(data["after_reopen"], [])
        self.assertEqual(data["rows_after_reopen"], 3)
        self.assertTrue(data["partial_null_retained"])


if __name__ == "__main__":
    unittest.main()

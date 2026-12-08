from pathlib import Path
import sqlite3
import tempfile
import unittest

from restore_demo import copy_database, create_live, run


class RehearsalTests(unittest.TestCase):
    def test_healthy(self):
        r = run()
        self.assertEqual(r.result, 'verified')
        self.assertEqual(r.expected, r.recovered)
        self.assertEqual((r.recovered.orders, r.recovered.cents), (3, 1800))
        self.assertTrue(r.integrity and r.foreign_keys)

    def test_live_deletion_not_overwritten(self):
        r = run()
        self.assertEqual((r.live.orders, r.live.cents), (2, 603))

    def test_one_cent_passes_sqlite_but_not_totals(self):
        r = run('mismatch')
        self.assertTrue(r.integrity and r.foreign_keys)
        self.assertEqual((r.recovered.orders, r.recovered.cents), (3, 1801))
        self.assertEqual(r.result, 'not verified')

    def test_offsetting_changes_pass_totals_but_not_rows(self):
        r = run('offsetting')
        self.assertEqual(r.expected.cents, r.recovered.cents)
        self.assertEqual(r.expected.orders, r.recovered.orders)
        self.assertNotEqual(r.expected.fingerprint, r.recovered.fingerprint)
        self.assertEqual(r.result, 'not verified')

    def test_unreadable_snapshot(self):
        r = run('unreadable')
        self.assertEqual(r.result, 'unreadable')
        self.assertFalse(r.integrity)
        self.assertIsNone(r.recovered)

    def test_integrity_does_not_cover_foreign_keys(self):
        r = run('foreign-key')
        self.assertTrue(r.integrity)
        self.assertFalse(r.foreign_keys)
        self.assertEqual(r.result, 'not verified')

    def test_never_overwrites_existing_destination(self):
        with tempfile.TemporaryDirectory() as d:
            src, dst = Path(d) / 'live.sqlite', Path(d) / 'destination.sqlite'
            create_live(src)
            dst.write_text('leave me alone')
            with self.assertRaises(FileExistsError):
                copy_database(src, dst)
            self.assertEqual(dst.read_text(), 'leave me alone')

    def test_missing_source_not_created(self):
        with tempfile.TemporaryDirectory() as d:
            src, dst = Path(d) / 'missing.sqlite', Path(d) / 'destination.sqlite'
            with self.assertRaises(sqlite3.OperationalError):
                copy_database(src, dst)
            self.assertFalse(src.exists())
            self.assertFalse(dst.exists())

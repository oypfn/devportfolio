from contextlib import ExitStack
from pathlib import Path
import json
import sqlite3
import subprocess
import sys
import tempfile
import unittest

from outbox import CONSUMER, PRODUCER, accept, connect, counts, create, relay_one


class OutboxTests(unittest.TestCase):
    def setUp(self):
        stack = ExitStack()
        self.addCleanup(stack.close)
        self.directory = Path(stack.enter_context(tempfile.TemporaryDirectory()))
        for name, schema in (("producer", PRODUCER), ("consumer", CONSUMER)):
            db = connect(self.directory / name, schema)
            setattr(self, name, db)
            stack.callback(db.close)

    def test_create_commits_work_and_pending_together(self):
        create(self.producer, "A", "E")
        self.assertEqual(counts(self.producer, self.consumer), dict(work=1, pending=1, effects=0))

    def test_unique_event_conflict_rolls_back_new_work(self):
        create(self.producer, "A", "E")
        with self.assertRaises(sqlite3.IntegrityError):
            create(self.producer, "B", "E")
        self.assertEqual(self.producer.execute("SELECT id FROM work").fetchall(), [("A",)])
        self.assertEqual(self.producer.execute("SELECT event_id,work_id FROM outbox").fetchall(), [("E", "A")])

    def test_duplicate_work_does_not_create_new_event(self):
        create(self.producer, "A", "E")
        with self.assertRaises(sqlite3.IntegrityError):
            create(self.producer, "A", "F")
        self.assertEqual(self.producer.execute("SELECT event_id FROM outbox").fetchall(), [("E",)])

    def test_empty_relay_has_no_effect(self):
        self.assertEqual(relay_one(self.producer, self.consumer), "empty")

    def test_relay_acknowledges_first_success(self):
        create(self.producer, "A", "E")
        self.assertEqual(relay_one(self.producer, self.consumer), "applied")
        self.assertEqual(relay_one(self.producer, self.consumer), "empty")
        self.assertEqual(counts(self.producer, self.consumer), dict(work=1, pending=0, effects=1))

    def test_lost_ack_leaves_pending_after_effect(self):
        create(self.producer, "A", "E")
        self.assertEqual(relay_one(self.producer, self.consumer, lose_ack=True), "ack lost")
        self.assertEqual(counts(self.producer, self.consumer), dict(work=1, pending=1, effects=1))

    def test_replayed_event_clears_pending_without_extra_effect(self):
        create(self.producer, "A", "E")
        relay_one(self.producer, self.consumer, lose_ack=True)
        self.assertEqual(relay_one(self.producer, self.consumer), "duplicate acknowledged")
        self.assertEqual(counts(self.producer, self.consumer), dict(work=1, pending=0, effects=1))

    def test_projection_failure_rolls_back_marker(self):
        accept(self.consumer, "E", "A")
        with self.assertRaises(sqlite3.IntegrityError):
            accept(self.consumer, "F", "A")
        self.assertEqual(self.consumer.execute("SELECT event_id FROM processed").fetchall(), [("E",)])

    def test_failed_consumer_write_does_not_acknowledge(self):
        create(self.producer, "A", "E")
        accept(self.consumer, "OTHER", "A")
        with self.assertRaises(sqlite3.IntegrityError):
            relay_one(self.producer, self.consumer)
        self.assertEqual(self.producer.execute("SELECT delivered FROM outbox").fetchone(), (0,))

    def test_relay_handles_one_pending_event_per_step(self):
        create(self.producer, "A", "Z")
        create(self.producer, "B", "E")
        relay_one(self.producer, self.consumer)
        self.assertEqual(self.consumer.execute("SELECT work_id FROM projection").fetchall(), [("A",)])
        self.assertEqual(counts(self.producer, self.consumer), dict(work=2, pending=1, effects=1))

    def test_cli_measures_replay_after_database_reopen(self):
        script = Path(__file__).with_name("outbox.py")
        result = subprocess.run([sys.executable, str(script), "--json"], capture_output=True, text=True, check=True)
        rows = json.loads(result.stdout)
        self.assertEqual([(r["work"], r["pending"], r["effects"]) for r in rows],
                         [(1, 1, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)])
        self.assertEqual(rows[-1]["step"], "duplicate acknowledged")


if __name__ == "__main__":
    unittest.main()

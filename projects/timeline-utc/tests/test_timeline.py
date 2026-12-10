import json
import subprocess
import sys
import unittest
from pathlib import Path

from timeline import InputError, event_from, load, utc_label

ROOT = Path(__file__).resolve().parents[1]
BASE = {"source": "store", "event": "query", "zone": "Europe/Madrid",
        "timestamp": "2026-10-25T02:55:00+02:00"}


class TimelineTest(unittest.TestCase):
    def record(self, **overrides):
        return json.dumps(BASE | overrides)

    def cli(self, *args, input=None):
        return subprocess.run(
            [sys.executable, str(ROOT / "timeline.py"), *args], input=input,
            cwd=ROOT, capture_output=True, text=True, check=False,
        )

    def test_orders_repeated_hour_by_instant_not_wall_time(self):
        later_looking = self.record(timestamp="2026-10-25T02:55:00+02:00", event="first")
        earlier_looking = self.record(timestamp="2026-10-25T02:08:00+01:00", event="last")
        self.assertEqual(["first", "last"], [e.event for e in load([earlier_looking, later_looking])])

    def test_stable_equal_instant_order_keeps_source_line(self):
        a = self.record(event="first")
        b = self.record(event="second", zone="UTC", timestamp="2026-10-25T00:55:00Z")
        parsed = load([a, "\n", b])
        self.assertEqual([("first", 1), ("second", 3)], [(e.event, e.line) for e in parsed])

    def test_spring_gap_is_invalid_with_either_neighbouring_offset(self):
        for offset in ["+01:00", "+02:00"]:
            with self.subTest(offset=offset), self.assertRaisesRegex(InputError, "wall time does not match"):
                load([self.record(timestamp=f"2026-03-29T02:15:00{offset}")])

    def test_offset_disagreement_is_not_silently_overridden(self):
        with self.assertRaisesRegex(InputError, "does not match Europe/Madrid"):
            load([self.record(timestamp="2026-10-25T02:08:00+03:00")])

    def test_known_explicit_offset_required(self):
        for stamp in ("2026-10-25T02:55:00", "2026-10-25T02:55Z", "2026-10-25T02:55:00-00:00",
                      "2026-10-25T02:55:00+24:00", "2026-10-25 02:55:00+02:00"):
            with self.subTest(stamp=stamp), self.assertRaisesRegex(InputError, "known explicit offset"):
                load([self.record(timestamp=stamp)])

    def test_bad_date_seconds_and_utc_underflow_are_invalid(self):
        for stamp in ("2026-02-29T00:00:00Z", "2026-10-25T00:00:60Z", "0001-01-01T00:00:00+01:00"):
            with self.subTest(stamp=stamp), self.assertRaisesRegex(InputError, "out-of-range timestamp"):
                load([self.record(timestamp=stamp, zone="UTC")])

    def test_missing_unknown_or_malformed_zone(self):
        for zone, message in [(None, "zone must"), ("Madrid", "unknown IANA"),
                              ("./Europe/Madrid", "unknown IANA")]:
            with self.subTest(zone=zone), self.assertRaisesRegex(InputError, message):
                load([self.record(zone=zone)])

    def test_negative_half_hour_offset_crosses_utc_date(self):
        parsed = event_from(BASE | {"timestamp": "2026-01-03T23:40:00-03:30",
                                    "zone": "America/St_Johns"}, 1)
        self.assertEqual("2026-01-04T03:10:00Z", utc_label(parsed.instant))

    def test_microsecond_instant_and_json_delta_are_exact(self):
        a = self.record(zone="UTC", timestamp="2026-10-25T01:03:00.001002Z")
        b = self.record(zone="UTC", timestamp="2026-10-25T01:03:00.001003Z")
        result = self.cli("-", "--json", input=b+"\n"+a+"\n")
        self.assertEqual(0, result.returncode, result.stderr)
        self.assertEqual([0, 1], [event["delta_from_first_us"] for event in json.loads(result.stdout)])

    def test_reports_all_malformed_lines_without_partial_stdout(self):
        result = self.cli("-", input=self.record()+"\n\n[1]\n{bad\n")
        self.assertEqual(2, result.returncode)
        self.assertEqual("", result.stdout)
        self.assertIn("line 3: expected a JSON object", result.stderr)
        self.assertIn("line 4: invalid JSON", result.stderr)

    def test_rejects_empty_dataset(self):
        with self.assertRaisesRegex(InputError, "no event records"):
            load(["  \n"])

    def test_rejects_multiline_and_blank_labels(self):
        for override in [{"source": "  "}, {"event": "a\nforged entry"}, {"source": "\x1b[31m"}]:
            with self.subTest(override=override), self.assertRaisesRegex(InputError, "single-line"):
                load([self.record(**override)])

    def test_actual_example_human_report(self):
        result = self.cli("events.jsonl")
        self.assertEqual(0, result.returncode, result.stderr)
        self.assertEqual("", result.stderr)
        self.assertEqual([
            "UTC timeline · 3 events",
            "2026-10-25T00:55:00Z  Edge gateway / Retries begin",
            "  input: 2026-10-25T02:55:00+02:00 [Europe/Madrid]",
            "2026-10-25T01:03:00Z  Status monitor / Alert raised",
            "  input: 2026-10-25T01:03:00Z [UTC]",
            "2026-10-25T01:08:00Z  Dispatch API / Replay complete",
            "  input: 2026-10-25T02:08:00+01:00 [Europe/Madrid]",
        ], result.stdout.splitlines())

    def test_actual_example_json_preserves_evidence_and_delta(self):
        result = self.cli("events.jsonl", "--json")
        self.assertEqual(0, result.returncode, result.stderr)
        records = json.loads(result.stdout)
        self.assertEqual([2, 3, 1], [r["line"] for r in records])
        self.assertEqual([0, 480_000_000, 780_000_000], [r["delta_from_first_us"] for r in records])
        self.assertEqual("2026-10-25T02:55:00+02:00", records[0]["original"])

    def test_actual_invalid_file_points_to_both_lines(self):
        result = self.cli("invalid-events.jsonl")
        self.assertEqual(2, result.returncode)
        self.assertEqual("", result.stdout)
        self.assertEqual(2, result.stderr.count("wall time does not match Europe/Madrid"))
        self.assertIn("line 1:", result.stderr)
        self.assertIn("line 2:", result.stderr)


if __name__ == "__main__":
    unittest.main()

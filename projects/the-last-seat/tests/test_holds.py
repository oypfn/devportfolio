import json
import subprocess
import sys
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Barrier

from holds import MAX_TIME, Seat


class Holds(unittest.TestCase):
    def setUp(self):
        root = self.enterContext(TemporaryDirectory())
        self.path = Path(root) / "test.sqlite"
        self.a = self.enterContext(closing(Seat(self.path)))
        self.b = self.enterContext(closing(Seat(self.path)))

    def test_before_expiry_busy(self):
        self.a.hold(10, 5)
        self.assertEqual(self.b.hold(14, 8), {"status": "busy", "expires": 15})

    def test_exact_expiry_reassigns(self):
        old = self.a.hold(10, 5)["token"]
        new = self.b.hold(15, 8)
        self.assertEqual((new["status"], new["expires"]), ("held", 23))
        self.assertNotEqual(new["token"], old)

    def test_expired_unreassigned_cannot_confirm(self):
        token = self.a.hold(10, 5)["token"]
        self.assertEqual(self.a.confirm(token, 15), "expired")

    def test_stale_token_cannot_confirm_new_hold(self):
        a = self.a.hold(10, 5)["token"]
        b = self.b.hold(15, 8)["token"]
        self.assertEqual(self.a.confirm(a, 16), "stale")
        self.assertEqual(self.b.confirm(b, 16), "confirmed")

    def test_last_valid_second(self):
        token = self.a.hold(10, 5)["token"]
        self.assertEqual(self.b.confirm(token, 14), "confirmed")

    def test_confirmation_replay(self):
        token = self.a.hold(0, 5)["token"]
        self.assertEqual(self.b.confirm(token, 1), "confirmed")
        self.assertEqual(self.a.confirm(token, 100), "already_confirmed")

    def test_sold_seat_remains_sold(self):
        token = self.a.hold(0, 5)["token"]
        self.b.confirm(token, 1)
        self.assertEqual(self.a.hold(100, 5), {"status": "sold"})
        self.assertEqual(self.a.confirm("incorrect", 101), "stale")

    def test_zero_claims(self):
        self.assertEqual(self.b.confirm("unknown", 0), "stale")

    def test_input_validation(self):
        for now, duration in [(True,1), (2,False), (-1,1), (3,0), (1.0,1), (MAX_TIME,1)]:
            with self.subTest(now=now, duration=duration), self.assertRaises(ValueError):
                self.a.hold(now, duration)
        with self.assertRaises(ValueError):
            self.a.confirm("", 0)
        self.assertEqual(self.a.hold(0, 5)["status"], "held")

    def test_two_concurrent_claims(self):
        ready = Barrier(2, timeout=3)

        def claim():
            with closing(Seat(self.path)) as contender:
                ready.wait()
                return contender.hold(10, 5)["status"]

        with ThreadPoolExecutor(2) as pool:
            result = list(pool.map(lambda _: claim(), range(2)))
        self.assertCountEqual(result, ["held", "busy"])

    def test_cli_json(self):
        output = subprocess.check_output([sys.executable, "demo.py", "--json"], text=True)
        self.assertEqual([x["status"] for x in json.loads(output)],
                         ["held", "busy", "held", "stale", "confirmed"])


if __name__ == "__main__":
    unittest.main()

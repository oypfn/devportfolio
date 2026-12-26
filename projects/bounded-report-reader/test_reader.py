from io import BytesIO
from pathlib import Path
import subprocess
import sys
import unittest
from reader import inspect, RecordError

ROOT = Path(__file__).parent
A = b'{"status":"pass"}'
B = (ROOT/"demo/accepted.jsonl").read_bytes().splitlines()[1]

class ReaderTests(unittest.TestCase):
    def assert_rejected(self, data, message, limit=64):
        with self.assertRaisesRegex(RecordError, message):
            inspect(BytesIO(data), limit)

    def test_exact_lf(self):
        self.assertEqual(inspect(BytesIO(B+b"\n"),64)["largest_bytes"],64)
    def test_exact_eof(self):
        self.assertEqual(inspect(BytesIO(B),64)["fail"],1)
    def test_over_limit_lf(self):
        self.assert_rejected(B+b" \n","line 1: exceeds 64")
    def test_over_limit_eof(self):
        self.assert_rejected(B+b" ","line 1: exceeds 64")
    def test_valid_final_no_lf(self):
        self.assertEqual(inspect(BytesIO(A+b"\n"+B),64)["records"],2)
    def test_empty(self):
        self.assertEqual(inspect(BytesIO(b""),64)["records"],0)
    def test_blank_line(self):
        self.assert_rejected(A+b"\n\n","line 2: invalid JSON")
    def test_invalid_utf8(self):
        self.assert_rejected(b'{"status":"pass","note":"\xff"}',"line 1: invalid JSON")
    def test_multibyte(self):
        payload='{"status":"pass","note":"é"}'.encode()
        self.assertEqual(inspect(BytesIO(payload),len(payload))["largest_bytes"],len(payload))
        self.assert_rejected(payload,"exceeds",len(payload)-1)
    def test_cr_counted(self):
        self.assertEqual(inspect(BytesIO(A+b"\r\n"),len(A)+1)["largest_bytes"],len(A)+1)
        self.assert_rejected(A+b"\r\n","exceeds",len(A))
    def test_array(self):
        self.assert_rejected(b"[]","expected a JSON object")
    def test_status(self):
        self.assert_rejected(b'{"status":"unknown"}',"status must")
        self.assert_rejected(b'{"status":[]}',"status must")
        self.assert_rejected(b"{}","status must")
    def test_duplicate_keys(self):
        self.assert_rejected(b'{"status":"pass","status":"fail"}',"invalid JSON")
    def test_non_json_constant(self):
        self.assert_rejected(b'{"status":"pass","num":NaN}',"invalid JSON")
    def test_bad_limit(self):
        for limit in [0,-1,1048577,True]:
            with self.assertRaises(ValueError):
                inspect(BytesIO(A),limit)
    def test_read_budget(self):
        class Watched(BytesIO):
            def readline(self, size=-1):
                self.seen=size
                return super().readline(size)
        stream=Watched(b"x"*1000000)
        with self.assertRaises(RecordError):
            inspect(stream,64)
        self.assertEqual(stream.seen,65)
        self.assertEqual(stream.tell(),65)
    def test_read_failure(self):
        class Failing(BytesIO):
            def readline(self,size=-1):
                if self.tell(): raise OSError("test")
                return super().readline(size)
        with self.assertRaisesRegex(RecordError,"line 2: read failed"):
            inspect(Failing(A+b"\n"),64)
    def cli(self, name):
        return subprocess.run([sys.executable,"-B",str(ROOT/"reader.py"),
                               str(ROOT/"demo"/name)],capture_output=True,text=True)
    def test_cli_success(self):
        result=self.cli("accepted.jsonl")
        self.assertEqual(result.stdout,'{"records":3,"pass":1,"fail":1,"skip":1,"largest_bytes":64}\n')
        self.assertEqual(result.returncode,0)
    def test_cli_no_partial_output(self):
        for name,reason in [("oversized.jsonl","exceeds 64 bytes"),("invalid.jsonl","invalid JSON record")]:
            result=self.cli(name)
            self.assertEqual(result.returncode,2)
            self.assertEqual(result.stdout,"")
            self.assertEqual(result.stderr,f"REJECTED: line 2: {reason}\n")

if __name__=="__main__":
    unittest.main()

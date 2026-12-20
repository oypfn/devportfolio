"""Compare retry outcomes in a local, in-memory receipt ledger."""
import csv
import re
import sys
from dataclasses import dataclass
from pathlib import Path

TOKEN = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,39}")
UNITS = re.compile(r"[0-9]{1,9}")
HEADER = ["receipt_id", "sku", "units"]


@dataclass(frozen=True)
class Receipt:
    sku: str
    units: int


def read_batch(path):
    """Validate all CSV rows before simulating any changes."""
    with Path(path).open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.reader(stream, strict=True)
        if next(reader, None) != HEADER:
            raise ValueError("expected header receipt_id,sku,units")
        for record in reader:
            if not record:
                continue
            line = reader.line_num
            if len(record) != 3:
                raise ValueError(f"line {line}: expected three fields")
            key, sku, units = record
            if not TOKEN.fullmatch(key) or not TOKEN.fullmatch(sku):
                raise ValueError(f"line {line}: invalid receipt ID or SKU")
            if not UNITS.fullmatch(units) or int(units) == 0:
                raise ValueError(f"line {line}: units must be a positive integer with at most nine digits")
            yield line, key, Receipt(sku, int(units))


class Conflict(Exception):
    """A receipt key was reused with a different payload."""


class Ledger:
    def __init__(self):
        self.receipts = {}
        self.units = 0

    def apply(self, rows):
        pending = {}
        repeats = 0
        for line, key, receipt in rows:
            previous = pending.get(key) or self.receipts.get(key)
            if previous is None:
                pending[key] = receipt
            elif previous == receipt:
                repeats += 1
            else:
                raise Conflict(
                    f"line {line}: receipt {key} was {previous.sku} × {previous.units}, "
                    f"not {receipt.sku} × {receipt.units}"
                )
        self.receipts.update(pending)
        self.units += sum(receipt.units for receipt in pending.values())
        return len(pending), repeats


def main(args=None, out=None, err=None):
    if args is None:
        args = sys.argv[1:]
    out = sys.stdout if out is None else out
    err = sys.stderr if err is None else err
    usage = "Usage: python3 replay.py BATCH.csv [BATCH.csv ...]"
    if args in (["--help"], ["-h"]):
        print(usage, file=out)
        return 0
    if not args:
        print(usage, file=err)
        return 2
    ledger = Ledger()
    for path in args:
        name = Path(path).name
        try:
            rows = list(read_batch(path))
        except (OSError, ValueError, csv.Error) as failure:
            print(f"{name}: {failure}", file=err)
            return 2
        try:
            added, repeated = ledger.apply(rows)
        except Conflict as failure:
            print(f"{name}  REJECT  0 applied  ·  total {ledger.units} units", file=out)
            print(failure, file=err)
            return 1
        print(
            f"{name}  ACCEPT  +{added} new  ·  {repeated} replayed  ·  total {ledger.units} units",
            file=out,
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

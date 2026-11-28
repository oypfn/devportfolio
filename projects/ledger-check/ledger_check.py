"""Compare one-currency transaction CSVs by reference and amount."""

import argparse
import csv
import json
import re
from pathlib import Path

AMOUNT = re.compile(r"-?[0-9]{1,12}(?:\.[0-9]{1,2})?")


def read_ledger(path):
    result = {}
    with path.open(encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source, strict=True)
        fields = reader.fieldnames or []
        if len(fields) != len(set(fields)) or not {"reference", "amount"} <= set(fields):
            raise ValueError(f"{path}: expected unique columns including reference and amount")
        for row in reader:
            where = f"{path}:{reader.line_num}"
            if None in row or any(value is None for value in row.values()):
                raise ValueError(f"{where}: row does not match the header")
            reference = row["reference"].strip()
            amount = row["amount"].strip()
            if not reference or not AMOUNT.fullmatch(amount):
                raise ValueError(f"{where}: invalid reference or amount")
            if reference in result:
                raise ValueError(f"{where}: duplicate reference {reference!r}")
            units, _, decimals = amount.removeprefix("-").partition(".")
            cents = int(units) * 100 + int(decimals.ljust(2, "0"))
            result[reference] = -cents if amount.startswith("-") else cents
    return result


def reconcile(expected, actual):
    shared = expected.keys() & actual.keys()
    changed = sorted(ref for ref in shared if expected[ref] != actual[ref])
    return {
        "matched": len(shared) - len(changed),
        "missing": sorted(expected.keys() - actual.keys()),
        "unexpected": sorted(actual.keys() - expected.keys()),
        "mismatches": [
            {"reference": ref, "expected_cents": expected[ref], "actual_cents": actual[ref]}
            for ref in changed
        ],
        "net_difference_cents": sum(actual.values()) - sum(expected.values()),
    }


def format_cents(cents):
    units, decimal = divmod(abs(cents), 100)
    sign = "-" if cents < 0 else ""
    return f"{sign}{units}.{decimal:02d}"


def print_report(report):
    print(f"Matched: {report['matched']}")
    for ref in report["missing"]:
        print(f"Missing: {ref!r}")
    for ref in report["unexpected"]:
        print(f"Unexpected: {ref!r}")
    for row in report["mismatches"]:
        expected = format_cents(row["expected_cents"])
        actual = format_cents(row["actual_cents"])
        print(f"Amount mismatch: {row['reference']!r} (expected {expected}, actual {actual})")
    print(f"Net difference (actual − expected): {format_cents(report['net_difference_cents'])}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("expected", type=Path)
    parser.add_argument("actual", type=Path)
    parser.add_argument("--json", action="store_true", help="emit a JSON report")
    args = parser.parse_args()
    try:
        report = reconcile(read_ledger(args.expected), read_ledger(args.actual))
    except (OSError, ValueError, csv.Error) as error:
        parser.exit(2, f"ledger-check: {error}\n")
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print_report(report)
    return int(bool(report["missing"] or report["unexpected"] or report["mismatches"]))


if __name__ == "__main__":
    raise SystemExit(main())

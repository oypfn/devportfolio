"""Compare one-currency transaction CSVs by reference and amount."""

import argparse
import csv
import json
import re
import sys
from pathlib import Path

AMOUNT = re.compile(r"-?[0-9]{1,12}(?:\.[0-9]{1,2})?")
DELIMITERS = {"comma": ",", "semicolon": ";", "tab": "\t"}


def parse_ledger(source, label, delimiter, decimal_separator):
    result = {}
    reader = csv.DictReader(source, delimiter=delimiter, strict=True)
    try:
        fields = reader.fieldnames or []
        if len(fields) != len(set(fields)) or not {"reference", "amount"} <= set(fields):
            raise ValueError(f"{label}: expected unique columns including reference and amount")
        for row in reader:
            where = f"{label}:{reader.line_num}"
            if None in row or any(value is None for value in row.values()):
                raise ValueError(f"{where}: row does not match the header")
            reference = row["reference"].strip()
            raw_amount = row["amount"].strip()
            amount = raw_amount
            if decimal_separator == ",":
                if "." in raw_amount:
                    raise ValueError(f"{where}: expected a comma as the decimal separator")
                amount = raw_amount.replace(",", ".")
            if not reference or not AMOUNT.fullmatch(amount):
                raise ValueError(f"{where}: invalid reference or amount")
            if reference in result:
                raise ValueError(f"{where}: duplicate reference {reference!r}")
            units, _, decimals = amount.removeprefix("-").partition(".")
            cents = int(units) * 100 + int(decimals.ljust(2, "0"))
            result[reference] = -cents if amount.startswith("-") else cents
    except (csv.Error, UnicodeError) as error:
        raise ValueError(f"{label}:{max(reader.line_num, 1)}: {error}") from error
    return result


def read_ledger(path, delimiter=",", decimal_separator="."):
    with path.open(encoding="utf-8-sig", newline="") as source:
        return parse_ledger(source, str(path), delimiter, decimal_separator)


def reconcile(expected, actual, tolerance_cents=0):
    shared = expected.keys() & actual.keys()
    differences = {ref: abs(expected[ref] - actual[ref]) for ref in shared if expected[ref] != actual[ref]}
    changed = sorted(ref for ref, difference in differences.items() if difference > tolerance_cents)
    report = {
        "matched": len(shared) - len(changed),
        "missing": sorted(expected.keys() - actual.keys()),
        "unexpected": sorted(actual.keys() - expected.keys()),
        "mismatches": [
            {"reference": ref, "expected_cents": expected[ref], "actual_cents": actual[ref]}
            for ref in changed
        ],
        "net_difference_cents": sum(actual.values()) - sum(expected.values()),
    }
    if tolerance_cents:
        report["tolerance_cents"] = tolerance_cents
        report["within_tolerance"] = len(differences) - len(changed)
    return report


def format_cents(cents):
    units, decimal = divmod(abs(cents), 100)
    sign = "-" if cents < 0 else ""
    return f"{sign}{units}.{decimal:02d}"


def print_report(report):
    print(f"Matched: {report['matched']}")
    if "tolerance_cents" in report:
        print(f"Matched with a nonzero difference within tolerance: {report['within_tolerance']}")
    for ref in report["missing"]:
        print(f"Missing: {ref!r}")
    for ref in report["unexpected"]:
        print(f"Unexpected: {ref!r}")
    for row in report["mismatches"]:
        expected = format_cents(row["expected_cents"])
        actual = format_cents(row["actual_cents"])
        print(f"Amount mismatch: {row['reference']!r} (expected {expected}, actual {actual})")
    print(f"Net difference (actual − expected): {format_cents(report['net_difference_cents'])}")


def write_differences_csv(report, expected, actual, stream):
    writer = csv.writer(stream, lineterminator="\r\n")
    writer.writerow(("status", "reference", "expected_cents", "actual_cents"))
    groups = (
        ("missing", report["missing"]),
        ("unexpected", report["unexpected"]),
        ("amount_mismatch", (item["reference"] for item in report["mismatches"])),
    )
    for status, references in groups:
        for reference in references:
            display_reference = "'" + reference if re.match(r"^\s*[=+@-]", reference) else reference
            writer.writerow((status, display_reference, expected.get(reference), actual.get(reference)))


def tolerance_argument(value):
    if not re.fullmatch(r"[0-9]{1,14}", value):
        raise argparse.ArgumentTypeError("use a nonnegative integer of up to 14 digits")
    return int(value)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("expected", help="expected CSV path, or - for stdin")
    parser.add_argument("actual", help="actual CSV path, or - for stdin")
    output = parser.add_mutually_exclusive_group()
    output.add_argument("--json", action="store_true", help="emit a JSON report")
    output.add_argument("--differences-csv", action="store_true", help="emit one CSV row per difference")
    parser.add_argument("--delimiter", choices=DELIMITERS, default="comma")
    parser.add_argument("--decimal-separator", choices=(".", ","), default=".")
    parser.add_argument("--tolerance-cents", type=tolerance_argument, default=0)
    args = parser.parse_args()
    if args.expected == args.actual == "-":
        parser.error("only one input can read from stdin")

    delimiter = DELIMITERS[args.delimiter]
    if "-" in (args.expected, args.actual):
        sys.stdin.reconfigure(encoding="utf-8-sig", newline="")

    def read_input(name):
        if name == "-":
            return parse_ledger(sys.stdin, "<stdin>", delimiter, args.decimal_separator)
        return read_ledger(Path(name), delimiter, args.decimal_separator)

    try:
        expected = read_input(args.expected)
        actual = read_input(args.actual)
    except (OSError, ValueError) as error:
        parser.exit(2, f"ledger-check: {error}\n")
    report = reconcile(expected, actual, args.tolerance_cents)
    if args.json:
        print(json.dumps(report, indent=2))
    elif args.differences_csv:
        sys.stdout.reconfigure(encoding="utf-8", newline="")
        write_differences_csv(report, expected, actual, sys.stdout)
    else:
        print_report(report)
    return int(bool(report["missing"] or report["unexpected"] or report["mismatches"]))


if __name__ == "__main__":
    raise SystemExit(main())

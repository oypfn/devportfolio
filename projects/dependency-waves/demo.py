"""Read a local task plan and show its dependency waves without executing it."""

import argparse
import json
from pathlib import Path
import sys

from waves import PlanError, plan

MAX_BYTES = 100_000


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "file", nargs="?", type=Path,
        default=Path(__file__).with_name("workshop.json"),
        help="UTF-8 JSON task plan (defaults to workshop.json)",
    )
    parser.add_argument("--json", action="store_true", help="print machine-readable output")
    args = parser.parse_args()
    try:
        with args.file.open("rb") as stream:
            raw = stream.read(MAX_BYTES + 1)
        if len(raw) > MAX_BYTES:
            raise PlanError(f"Input exceeds {MAX_BYTES} bytes.")
        report = plan(json.loads(raw.decode("utf-8")))
    except (OSError, UnicodeError, json.JSONDecodeError, PlanError, RecursionError) as error:
        print(f"No plan: {error}", file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print(f"Workshop plan: {report['tasks']} tasks / {len(report['waves'])} waves"
              if args.file == Path(__file__).with_name("workshop.json")
              else f"Plan: {report['tasks']} tasks / {len(report['waves'])} waves")
        for wave, names in enumerate(report["waves"], start=1):
            print(f"Wave {wave}: {' + '.join(names)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

"""One bounded physical line at a time; publish aggregate only at clean EOF."""
import argparse
import json
from pathlib import Path
import sys

STATUSES = ("pass", "fail", "skip")
MAX_ALLOWED = 1024 * 1024

class RecordError(ValueError):
    pass

def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate object key")
        result[key] = value
    return result

def reject_constant(_):
    raise ValueError("non-JSON numeric constant")

def inspect(stream, limit):
    """For blocking binary streams, count bytes excluding a single LF."""
    if type(limit) is not int or not 1 <= limit <= MAX_ALLOWED:
        raise ValueError("limit must be 1..1048576")
    summary = {"records": 0, "pass": 0, "fail": 0, "skip": 0, "largest_bytes": 0}
    line = 0
    while True:
        line += 1
        try:
            raw = stream.readline(limit + 1)
        except OSError as exc:
            raise RecordError(f"line {line}: read failed") from exc
        if not raw:
            return summary
        payload = raw[:-1] if raw.endswith(b"\n") else raw
        if len(payload) > limit:
            raise RecordError(f"line {line}: exceeds {limit} bytes")
        try:
            obj = json.loads(payload.decode("utf-8"), object_pairs_hook=unique_object,
                             parse_constant=reject_constant)
        except (ValueError, RecursionError) as exc:
            raise RecordError(f"line {line}: invalid JSON record") from exc
        if not isinstance(obj, dict):
            raise RecordError(f"line {line}: expected a JSON object")
        if obj.get("status") not in STATUSES:
            raise RecordError(f"line {line}: status must be pass, fail or skip")
        summary["records"] += 1
        summary[obj["status"]] += 1
        summary["largest_bytes"] = max(summary["largest_bytes"], len(payload))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    parser.add_argument("--max-bytes", type=int, default=64)
    args = parser.parse_args()
    try:
        with args.file.open("rb") as stream:
            report = inspect(stream, args.max_bytes)
    except (ValueError, OSError) as exc:
        # Record errors contain only line/location and reason, never raw values.
        message = str(exc) if isinstance(exc, ValueError) else "could not open input"
        print(f"REJECTED: {message}", file=sys.stderr)
        return 2
    print(json.dumps(report, separators=(",", ":")))
    return 0

if __name__ == "__main__":
    sys.exit(main())

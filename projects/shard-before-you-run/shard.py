"""Plan local CI shards from estimated suite durations."""
import argparse
import csv
import heapq
import json
import re
import sys
from pathlib import Path


def load(path):
    suites = {}
    with Path(path).open(encoding="utf-8-sig", newline="") as stream:
        rows = csv.reader(stream, strict=True)
        if next(rows, []) != ["suite", "seconds"]:
            raise ValueError("Expected the header suite,seconds")
        for row in rows:
            line = rows.line_num
            if len(row) != 2:
                raise ValueError(f"Line {line}: expected exactly two fields")
            name, raw = row
            if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._/-]{0,59}", name):
                raise ValueError(f"Line {line}: invalid suite name")
            if name in suites:
                raise ValueError(f"Line {line}: duplicate suite {name}")
            if not re.fullmatch(r"[1-9][0-9]{0,5}", raw):
                raise ValueError(f"Line {line}: seconds must be a positive integer (up to 999999)")
            if len(suites) >= 10000:
                raise ValueError("Use at most 10000 suites")
            suites[name] = int(raw)
    if not suites:
        raise ValueError("No suites in the CSV")
    return suites


def distribute(suites, workers, balanced):
    bins = [{"worker": i + 1, "seconds": 0, "suites": []} for i in range(workers)]
    tasks = sorted(suites.items(), key=lambda item: (-item[1], item[0]) if balanced else item[0])
    heap = [(0, i) for i in range(workers)]
    for n, (name, seconds) in enumerate(tasks):
        if balanced:
            before, i = heapq.heappop(heap)
            heapq.heappush(heap, (before + seconds, i))
        else:
            i = n % workers
        bins[i]["seconds"] += seconds
        bins[i]["suites"].append(name)
    return {"max_seconds": max(b["seconds"] for b in bins), "workers": bins}


def run(argv=None, out=None, err=None):
    out, err = sys.stdout if out is None else out, sys.stderr if err is None else err
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv")
    parser.add_argument("--workers", type=int, required=True)
    opt = parser.parse_args(argv)
    try:
        suites = load(opt.csv)
        if not 1 <= opt.workers <= min(64, len(suites)):
            raise ValueError("Workers must be between 1 and the number of suites, capped at 64")
    except (OSError, ValueError, csv.Error) as exc:
        print(f"Input error: {exc}", file=err)
        return 2
    total = sum(suites.values())
    result = {
        "suite_count": len(suites), "total_seconds": total,
        "lower_bound_seconds": max(max(suites.values()), (total + opt.workers - 1) // opt.workers),
        "round_robin": distribute(suites, opt.workers, False),
        "longest_first": distribute(suites, opt.workers, True),
    }
    print(json.dumps(result, indent=2), file=out)
    return 0


if __name__ == "__main__":
    raise SystemExit(run())

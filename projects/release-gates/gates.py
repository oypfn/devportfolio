"""Audit a local release checklist; never deploy or contact a service."""

import argparse
import heapq
import json
import re
import sys
from pathlib import Path

STATES = {"passed", "failed", "pending"}
MAX_CHECKS = 5000
MAX_INPUT_BYTES = 2_000_000


def audit(data):
    if not isinstance(data, dict) or set(data) != {"checks"}:
        raise ValueError("Expected an object with a checks array")
    checks = data["checks"]
    if not isinstance(checks, list) or not 1 <= len(checks) <= MAX_CHECKS:
        raise ValueError(f"Expected 1 to {MAX_CHECKS} checks")
    nodes = {}
    for entry in checks:
        if not isinstance(entry, dict) or set(entry) != {"id", "state", "requires"}:
            raise ValueError("Each check needs id, state and requires")
        key, state, deps = (entry["id"], entry["state"], entry["requires"])
        if not isinstance(key, str) or not re.fullmatch(r"[a-z][a-z0-9-]{0,47}", key):
            raise ValueError("Each id must be a lowercase slug up to 48 characters")
        if key in nodes:
            raise ValueError(f"Duplicate check: {key}")
        if not isinstance(state, str) or state not in STATES:
            raise ValueError(f"Invalid state on {key}")
        if not isinstance(deps, list) or any(not isinstance(d, str) for d in deps):
            raise ValueError(f"Expected an array of dependency ids on {key}")
        if len(deps) != len(set(deps)):
            raise ValueError(f"Repeated prerequisite on {key}")
        nodes[key] = (state, deps)

    children = {key: [] for key in nodes}
    remaining = {}
    for key, (_, deps) in nodes.items():
        remaining[key] = len(deps)
        for dep in deps:
            if dep not in nodes:
                raise ValueError(f"Unknown prerequisite {dep!r} on {key}")
            children[dep].append(key)

    heap = [key for key, count in remaining.items() if not count]
    heapq.heapify(heap)
    results, rows = {}, []
    while heap:
        key = heapq.heappop(heap)
        state, deps = nodes[key]
        roots = {root for dep in deps for root in results[dep]["blockers"]}
        inconsistent = state == "passed" and bool(roots)
        if state == "failed":
            verdict = "failed"
            roots.add(key)
        elif roots:
            verdict = "blocked"
        elif state == "pending":
            verdict = "ready"
            roots.add(key)
        else:
            verdict = "passed"
        row = dict(id=key, recorded=state, status=verdict,
                   blockers=sorted(roots), inconsistent=inconsistent)
        results[key] = row
        rows.append(row)
        for child in children[key]:
            remaining[child] -= 1
            if remaining[child] == 0:
                heapq.heappush(heap, child)
    if len(rows) < len(nodes):
        sample = sorted(key for key, count in remaining.items() if count)
        raise ValueError("Dependency cycle; unresolved checks: " + ", ".join(sample[:8]))

    counts = {s: sum(row["status"] == s for row in rows)
              for s in ("passed", "ready", "blocked", "failed")}
    return dict(release_ready=counts["passed"] == len(rows), counts=counts, checks=rows)


def main(argv=None):
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("checklist", type=Path)
    cli.add_argument("--json", action="store_true", help="emit a machine-readable report")
    args = cli.parse_args(argv)
    try:
        with args.checklist.open("rb") as source:
            raw = source.read(MAX_INPUT_BYTES + 1)
        if len(raw) > MAX_INPUT_BYTES:
            raise ValueError("Checklist exceeds 2 MB")
        report = audit(json.loads(raw))
    except (OSError, ValueError, RecursionError) as error:
        print(f"Invalid checklist: {error}", file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print("Release Gates | " + ("ready" if report["release_ready"] else "not ready"))
        for row in report["checks"]:
            detail = ""
            if row["status"] in {"blocked", "failed"}:
                upstream = [root for root in row["blockers"] if root != row["id"]]
                if upstream:
                    detail = " | waiting for " + ", ".join(upstream)
            if row["inconsistent"]:
                detail += " | recorded as passed too soon"
            print(f'{row["status"].upper():<8} {row["id"]}{detail}')
    return 0 if report["release_ready"] else 1


if __name__ == "__main__":
    raise SystemExit(main())

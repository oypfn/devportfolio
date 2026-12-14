"""Preview deterministic, nested rollout cohorts for synthetic IDs."""
import argparse
import hashlib
import json
from pathlib import Path
import sys

SPACE = 1 << 64

def score(feature, subject):
    key = json.dumps([feature, subject], ensure_ascii=True, separators=(",", ":"))
    return int.from_bytes(hashlib.sha256(key.encode("ascii")).digest()[:8], "big")

def cohort_delta(feature, subjects, before, after):
    if not isinstance(feature, str) or not feature.strip():
        raise ValueError("a feature name is required")
    if any(type(n) is not int or not 0 <= n <= 100 for n in (before, after)):
        raise ValueError("percentages must be integers from 0 to 100")
    if not isinstance(subjects, list) or not subjects or any(
        not isinstance(s, str) or not s.strip() for s in subjects
    ):
        raise ValueError("subjects must be non-empty strings in a non-empty list")
    if len(set(subjects)) != len(subjects):
        raise ValueError("duplicate subject IDs")
    groups = {"stays_enabled": [], "newly_enabled": [], "newly_disabled": [], "stays_disabled": []}
    status = {
        (True, True): "stays_enabled", (False, True): "newly_enabled",
        (True, False): "newly_disabled", (False, False): "stays_disabled"
    }
    for subject in sorted(subjects):
        n = score(feature, subject)
        groups[status[n < before * SPACE // 100, n < after * SPACE // 100]].append(subject)
    return groups

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fixture", type=Path)
    parser.add_argument("--feature", required=True)
    parser.add_argument("--before", type=int, required=True)
    parser.add_argument("--after", type=int, required=True)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    try:
        subjects = json.loads(args.fixture.read_text(encoding="utf-8"))
        groups = cohort_delta(args.feature, subjects, args.before, args.after)
    except (ValueError, OSError) as exc:
        print(f"Preview rejected: {exc}", file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps(groups))
    else:
        print(f"{args.before}% -> {args.after}% | {len(subjects)} sample subjects")
        for group, ids in groups.items():
            label = group.replace("_", " ").capitalize()
            print(f"{label:16} {len(ids):2} | {', '.join(ids) if ids else 'None'}")
    return 0

if __name__ == "__main__":
    sys.exit(main())

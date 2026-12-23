"""Plan the next phase of a sequential run from a fixed, synthetic budget."""
import argparse
import json
from pathlib import Path


def unique_keys(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON key: {key}")
        result[key] = value
    return result


def fields(obj, *names):
    if not isinstance(obj, dict) or set(obj) != set(names):
        raise ValueError(f"expected exactly these fields: {', '.join(names)}")


def seconds(value, label, minimum=0):
    if type(value) is not int or value < minimum:
        raise ValueError(f"{label} must be an integer >= {minimum}")
    return value


def phases(rows, label, minimum):
    if not isinstance(rows, list) or (label == "proposals" and not rows):
        raise ValueError(f"{label} must be a list ({'nonempty' if label == 'proposals' else 'may be empty'})")
    result = []
    seen = set()
    for row in rows:
        fields(row, "name", "seconds")
        name = row["name"]
        if (not isinstance(name, str) or not name.strip() or len(name) > 60
                or not name.isprintable()):
            raise ValueError(f"{label} name must be printable and 1–60 characters")
        name = name.strip()
        if name in seen:
            raise ValueError(f"{label} contains duplicate name: {name}")
        seen.add(name)
        result.append((name, seconds(row["seconds"], f"{label} seconds", minimum)))
    return result


def analyze(data):
    fields(data, "deadline_seconds", "cleanup_reserve_seconds", "spent", "proposals")
    deadline = seconds(data["deadline_seconds"], "deadline_seconds", 1)
    reserve = seconds(data["cleanup_reserve_seconds"], "cleanup_reserve_seconds")
    if reserve > deadline:
        raise ValueError("cleanup reserve cannot exceed the deadline")
    spent = sum(amount for _, amount in phases(data["spent"], "spent", 0))
    remaining = deadline - spent
    headroom = remaining - reserve

    def outcome(amount):
        if amount > remaining:
            return "DEADLINE"
        if amount > headroom:
            return "CUTS RESERVE"
        return "FITS"

    return {
        "deadline": deadline, "spent": spent, "remaining": remaining,
        "reserve": reserve, "headroom": max(0, headroom),
        "reserve_shortfall": max(0, reserve - max(0, remaining)),
        "alternatives": [
            {
                "name": name, "seconds": amount,
                "after": remaining - amount, "outcome": outcome(amount),
            }
            for name, amount in phases(data["proposals"], "proposals", 1)
        ],
    }


def render(result):
    lines = [
        "RUN BUDGET · sequential phase planning",
        f"Deadline {result['deadline']} s  |  Spent {result['spent']} s  |  Remaining {result['remaining']} s",
        f"Cleanup reserved {result['reserve']} s  |  Available for more work {result['headroom']} s",
    ]
    if result["reserve_shortfall"]:
        lines.append(f"Already short {result['reserve_shortfall']} s of cleanup time.")
    for row in result["alternatives"]:
        lines.append(f"{row['outcome']:12} {row['name']} ({row['seconds']} s) → {row['after']} s left")
    return "\n".join(lines)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fixture", type=Path, help="Local JSON file")
    parser.add_argument("--json", action="store_true", help="Print structured results")
    args = parser.parse_args(argv)
    try:
        data = json.loads(args.fixture.read_text(encoding="utf-8"), object_pairs_hook=unique_keys)
        result = analyze(data)
    except (OSError, ValueError, RecursionError) as error:
        parser.exit(2, f"run-budget: {error}\n")
    print(json.dumps(result, indent=2) if args.json else render(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

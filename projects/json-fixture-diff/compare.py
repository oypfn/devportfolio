"""Compare fixtures used in REST API contract tests, without network access."""
import argparse
import json
import sys
from pathlib import Path


def changes(old, new, path=""):
    """Yield deterministic (JSON pointer, kind) pairs."""
    if type(old) is not type(new):
        yield (path, "type")
    elif isinstance(old, dict):
        for key in sorted(old.keys() | new.keys()):
            component = key.replace("~", "~0").replace("/", "~1")
            child = f"{path}/{component}"
            if key not in old:
                yield (child, "added")
            elif key not in new:
                yield (child, "removed")
            else:
                yield from changes(old[key], new[key], child)
    elif isinstance(old, list):
        for index in range(max(len(old), len(new))):
            child = f"{path}/{index}"
            if index >= len(old):
                yield (child, "added")
            elif index >= len(new):
                yield (child, "removed")
            else:
                yield from changes(old[index], new[index], child)
    elif old != new:
        yield (path, "changed")


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON key: {key}")
        result[key] = value
    return result


def read_json(path):
    def nonstandard(value):
        raise ValueError(f"invalid JSON number: {value}")
    return json.loads(Path(path).read_text(encoding="utf-8"),
                      object_pairs_hook=unique_object, parse_constant=nonstandard)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("baseline")
    parser.add_argument("candidate")
    parser.add_argument("--json", action="store_true", help="machine-readable output")
    args = parser.parse_args(argv)
    try:
        diff = list(changes(read_json(args.baseline), read_json(args.candidate)))
    except (OSError, ValueError, RecursionError) as error:
        print(f"Invalid fixture: {error}", file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps([{"path": path, "kind": kind} for path, kind in diff],
                         ensure_ascii=False))
    elif not diff:
        print("No changes.")
    else:
        for path, kind in diff:
            print(f"{kind:8} {path if path else '(root)'}")
    return int(bool(diff))


if __name__ == "__main__":
    sys.exit(main())

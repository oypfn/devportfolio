"""Resolve a flat settings contract with explicit reset semantics."""
import argparse
import json
from pathlib import Path
import sys

def resolve(defaults, layers):
    if not isinstance(defaults, dict) or not defaults:
        raise ValueError("defaults must be a non-empty object")
    if any(type(v) not in (str, bool, int) for v in defaults.values()):
        raise ValueError("defaults must be strings, booleans or integers")
    if not isinstance(layers, dict):
        raise ValueError("layers must be an object")
    result = {k: (v, "Default", "default") for k, v in defaults.items()}
    for name, changes in layers.items():
        if not isinstance(changes, dict):
            raise ValueError(f"{name}: expected an object")
        for key, value in changes.items():
            if key not in defaults:
                raise ValueError(f"{name}: unknown setting {key}")
            if value is None:
                result[key] = (defaults[key], name, "reset")
            elif type(value) is not type(defaults[key]):
                raise ValueError(f"{name}: invalid type for {key}")
            else:
                result[key] = (value, name, "override")
    return result

def unique(pairs):
    out = {}
    for key, value in pairs:
        if key in out:
            raise ValueError(f"duplicate key: {key}")
        out[key] = value
    return out

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fixture", type=Path)
    args = parser.parse_args()
    try:
        data = json.loads(args.fixture.read_text(encoding="utf-8"), object_pairs_hook=unique)
        if not isinstance(data, dict) or set(data) != {"defaults", "layers"}:
            raise ValueError("expected defaults and layers")
        rows = resolve(data["defaults"], data["layers"])
    except (OSError, ValueError) as err:
        print(f"Settings rejected: {err}", file=sys.stderr)
        return 2
    for key, (value, source, kind) in rows.items():
        print(f"{key:14} {json.dumps(value, ensure_ascii=False):12} {source} | {kind}")
    return 0

if __name__ == "__main__":
    sys.exit(main())

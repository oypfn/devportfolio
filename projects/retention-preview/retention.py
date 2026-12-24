"""Read-only retention planning for a single synthetic backup set."""
import argparse
from datetime import datetime, timedelta
import json
from pathlib import Path
import re
import sys


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate key: {key}")
        result[key] = value
    return result


def utc(value):
    if not isinstance(value, str) or not re.fullmatch(
        r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z", value
    ):
        raise ValueError("timestamps must use YYYY-MM-DDTHH:MM:SSZ")
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def plan(data):
    if not isinstance(data, dict) or set(data) != {"as_of", "days", "backups"}:
        raise ValueError("expected as_of, days and backups")
    now = utc(data["as_of"])
    days = data["days"]
    if type(days) is not int or not 1 <= days <= 365:
        raise ValueError("days must be an integer from 1 to 365")
    first = now.date() - timedelta(days=days - 1)
    if not isinstance(data["backups"], list) or not data["backups"]:
        raise ValueError("backups must be a nonempty array")
    ids = set()
    rows = []
    for row in data["backups"]:
        if not isinstance(row, dict) or set(row) != {"id", "time", "status", "hold"}:
            raise ValueError("expected id, time, status and hold on each backup")
        key = row["id"]
        if not isinstance(key, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,40}", key):
            raise ValueError("invalid backup ID")
        if key in ids:
            raise ValueError(f"duplicate backup ID: {key}")
        ids.add(key)
        stamp = utc(row["time"])
        if stamp > now:
            raise ValueError(f"future backup: {key}")
        if row["status"] not in ("success", "failed") or type(row["hold"]) is not bool:
            raise ValueError(f"invalid status or hold flag: {key}")
        rows.append((stamp, key, row))
    rows.sort(key=lambda item: (-int(item[0].timestamp()), item[1]))
    successes = [(stamp, key) for stamp, key, row in rows if row["status"] == "success"]
    newest = successes[0][1] if successes else None
    daily = {}
    for stamp, key in successes:
        if stamp.date() >= first:
            daily.setdefault(stamp.date(), key)
    entries = []
    for stamp, key, row in rows:
        reasons = []
        if row["hold"]:
            reasons.append("manual hold")
        if key == newest:
            reasons.append("newest reported success")
        if key == daily.get(stamp.date()):
            reasons.append("daily representative")
        if not newest:
            reasons.append("no reported success; policy blocked")
        if reasons:
            disposition = "KEEP"
        else:
            disposition = "REVIEW"
            reasons = ["failed attempt" if row["status"] == "failed" else
                       "outside daily window" if stamp.date() < first else
                       "superseded on same day"]
        entries.append({"id": key, "time": row["time"], "status": row["status"],
                        "disposition": disposition, "reasons": reasons})
    return {"first_day_utc": first.isoformat(), "last_day_utc": now.date().isoformat(),
            "policy_blocked": newest is None, "newest_success": newest,
            "keep": sum(x["disposition"] == "KEEP" for x in entries),
            "review": sum(x["disposition"] == "REVIEW" for x in entries),
            "entries": entries}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fixture")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    try:
        data = json.loads(Path(args.fixture).read_text(encoding="utf-8"),
                          object_pairs_hook=unique_object)
        result = plan(data)
    except (OSError, ValueError, OverflowError) as error:
        print(f"Invalid input: {error}", file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps(result, indent=2))
    else:
        print(f"UTC window: {result['first_day_utc']} to {result['last_day_utc']}")
        print(f"KEEP {result['keep']} | REVIEW {result['review']}")
        for row in result["entries"]:
            print(f"{row['id']:12} {row['disposition']:7} {'; '.join(row['reasons'])}")
        print("Preview only; reported success does not prove restorability.")
    return int(result["policy_blocked"])


if __name__ == "__main__":
    sys.exit(main())

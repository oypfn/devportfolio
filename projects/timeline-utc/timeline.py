"""Normalise incident timestamps from JSON Lines into one UTC timeline."""
from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Iterable
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


STAMP = re.compile(
    r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?"
    r"(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)", re.ASCII,
)
ZONE = re.compile(r"[A-Za-z0-9_+-]+(?:/[A-Za-z0-9_+-]+)*", re.ASCII)
LABEL = re.compile(r"[^\x00-\x1f\x7f]+\Z")


class InputError(ValueError):
    """Raised with a line-specific, user-facing cause."""


@dataclass(frozen=True)
class Event:
    source: str
    event: str
    original: str
    zone: str
    instant: datetime
    line: int

    def as_record(self, delta: timedelta) -> dict:
        return {
            "utc": utc_label(self.instant),
            "delta_from_first_us": (delta.days * 86400 + delta.seconds) * 1_000_000 + delta.microseconds,
            "source": self.source,
            "event": self.event,
            "original": self.original,
            "zone": self.zone,
            "line": self.line,
        }


def utc_label(value: datetime) -> str:
    precision = "microseconds" if value.microsecond else "seconds"
    return value.isoformat(timespec=precision).replace("+00:00", "Z")


def field(data: dict, key: str) -> str:
    value = data.get(key)
    if not isinstance(value, str) or not value.strip() or not LABEL.fullmatch(value):
        raise InputError(f"{key} must be a non-empty single-line string")
    return value


def event_from(data: object, line: int) -> Event:
    if not isinstance(data, dict):
        raise InputError("expected a JSON object")
    source = field(data, "source")
    event = field(data, "event")
    timestamp = field(data, "timestamp")
    zone = field(data, "zone")
    if not STAMP.fullmatch(timestamp) or timestamp.endswith("-00:00"):
        raise InputError("timestamp needs seconds and a known explicit offset (Z or ±HH:MM)")
    if not ZONE.fullmatch(zone):
        raise InputError(f"unknown IANA zone {zone!r}")
    try:
        location = ZoneInfo(zone)
    except ZoneInfoNotFoundError as e:
        raise InputError(f"unknown IANA zone {zone!r}") from e
    try:
        local = datetime.fromisoformat(timestamp)
        instant = local.astimezone(timezone.utc)
        check = instant.astimezone(location)
    except (ValueError, OverflowError) as e:
        raise InputError("invalid or out-of-range timestamp") from e
    if check.replace(tzinfo=None) != local.replace(tzinfo=None) or check.utcoffset() != local.utcoffset():
        alternative = check.strftime("%Y-%m-%d %H:%M:%S %z")
        raise InputError(f"offset or wall time does not match {zone} (this instant is {alternative} there)")
    return Event(source, event, timestamp, zone, instant, line)


def load(lines: Iterable[str]) -> list[Event]:
    events = []
    errors = []
    for line, raw in enumerate(lines, start=1):
        if not raw.strip():
            continue
        try:
            events.append(event_from(json.loads(raw), line))
        except json.JSONDecodeError as e:
            errors.append(f"line {line}: invalid JSON ({e.msg})")
        except InputError as e:
            errors.append(f"line {line}: {e}")
    if errors:
        raise InputError("\n".join(errors))
    if not events:
        raise InputError("no event records found")
    return sorted(events, key=lambda event: event.instant)


def text_report(events: list[Event]) -> str:
    rows = [f"UTC timeline · {len(events)} event{'s' if len(events) != 1 else ''}"]
    for entry in events:
        rows.append(f"{utc_label(entry.instant)}  {entry.source} / {entry.event}")
        rows.append(f"  input: {entry.original} [{entry.zone}]")
    return "\n".join(rows)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", help="UTF-8 JSON Lines file, or '-' for standard input")
    parser.add_argument("--json", action="store_true", help="emit JSON with UTC instants and exact deltas from the first record")
    args = parser.parse_args(argv)
    try:
        if args.input == "-":
            events = load(sys.stdin)
        else:
            with Path(args.input).open(encoding="utf-8") as handle:
                events = load(handle)
    except (InputError, OSError, UnicodeError) as e:
        print(e, file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps([event.as_record(event.instant - events[0].instant) for event in events],
                         ensure_ascii=False, indent=2))
    else:
        print(text_report(events))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

# Timeline UTC

A local support tool for ordering incident events across different source clocks. It converts each timestamp to UTC, checks that the original wall time and numeric offset agree with its IANA timezone, then sorts by the true instant. The original times stay in the report.

![Timeline UTC report for three events, including two records in the repeated 02:00 hour in Madrid. 02:55 at UTC+02 happened before 02:08 at UTC+01.](media/demo.jpg)

## Run the example

Requires Python 3.10+ and an IANA timezone database (included with most Linux and macOS installations; on Windows, install the `tzdata` Python package if zone data is missing).

```sh
python3 timeline.py events.jsonl
python3 timeline.py events.jsonl --json
python3 timeline.py invalid-events.jsonl    # exits 2; reports both bad lines
```

The example is intentionally out of order. When Madrid's clocks go back, **02:55 +02:00** happened **13 minutes before** **02:08 +01:00**. A UTC monitor event comes between them. The program does not guess an offset for an ambiguous timestamp. It also rejects impossible spring-forward times, inconsistent offsets, invalid dates and missing offsets. If any row is invalid it reports the source line numbers and emits no partial timeline.

## Input and output

One UTF-8 JSON object per line, with four nonempty string fields: `source`, `event`, `timestamp`, and `zone`. Blank lines are ignored, keeping physical line numbers intact. Use a timestamp such as `2026-10-25T02:08:00+01:00` and a database zone such as `Europe/Madrid`; `Z` means UTC. Up to six fractional digits are supported. A timestamp without seconds, a leap second or `-00:00` is not accepted. Equal UTC instants retain input order.

Pass `-` to read standard input. `--json` emits the sorted UTC instant, original timestamp, zone, input line and a whole-number microsecond delta from the first event. This tool validates supplied timestamps, not clock synchronisation or event causality. All example records are synthetic; files are processed locally.

## Tests

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -v
```

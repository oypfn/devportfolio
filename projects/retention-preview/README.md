# Retention Preview

A read-only Python CLI that explains which synthetic backup records a small retention policy protects, before anyone makes a storage decision.

![Actual example result, rendered as a decision table](media/demo.jpg)

## Run

Python 3.10+; no third-party packages.

```sh
python retention.py demo/nightly.json
python retention.py demo/nightly.json --json
python -B -m unittest -v
```

The example is intentionally mixed: a recent failed attempt, two successful backups in one UTC date, a date with no successful backup, a held older backup and an older unheld record. The result is **3 KEEP, 4 REVIEW**, not a list of deletion commands.

## Policy in this model

- Input is a **single backup set** with an explicit UTC as-of timestamp, a window of 1–365 calendar days including that UTC date, and records with unique IDs, UTC second-precision timestamps, success/failed status and a boolean manual hold.
- Keep the latest reported successful snapshot within each UTC day in the window. No representative is invented for an empty day or a day containing only failures.
- Also keep the newest reported success overall, even if stale, and every held record (including failed attempts).
- When timestamps tie, choose the lexicographically smallest ID deterministically.
- All other records are marked REVIEW with a reason; this never means they can safely be deleted.
- If there is no reported success, the policy blocks review and keeps everything (exit 1).
- Exit 0 means a plan was produced, not that any backup was restored or verified. Invalid input exits 2 with no plan. The CLI rejects duplicate IDs and JSON keys, future timestamps, invalid statuses and coarse/non-UTC timestamps.

No backup service, retention enforcement, filesystem scanning, storage mutations or deletion commands are included. A reported success is metadata, not proof of recoverability. This is intentionally a custom UTC calendar-day rule, not a restic implementation or its occupied-day semantics. Restic's [retention-policy and dry-run documentation](https://restic.readthedocs.io/en/stable/060_forget.html) is background for the idea, not a claim of compatibility.

Python's date arithmetic and standard-library JSON parsing are sufficient to make this a deterministic local tool without dependencies.

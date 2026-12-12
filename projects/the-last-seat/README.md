# The Last Seat

A local Python/SQLite lab for one shared seat. A request at second 59 is too early to take over a 60-second hold. At second 60 a second buyer can hold it; the first buyer's confirmation token cannot confirm the replacement hold.

![A five-step timeline from the two-connection demo, ending with buyer B confirmed.](media/demo.jpg)

## Run it

Python 3.11+; no packages required. From this directory:

```bash
python3 demo.py
python3 demo.py --json
python3 -m unittest discover -s tests -v
```

The demo uses a temporary database and two connections. It discards the database afterward and never prints any hold tokens. The graphic is rendered from the JSON produced by this run.

## Decisions

- A hold is active on `[start, expiry)`: equality belongs to the next hold, not the old one.
- `BEGIN IMMEDIATE` serializes writes to the same SQLite file before the read/decision/write sequence. The concurrent test starts two contenders and checks that one wins and one sees a busy seat, without assuming which wins.
- Confirmation checks the current hold token within the write transaction. Confirming the same sold token again reports `already_confirmed` without another write to the seat.
- The example assumes a trusted, nondecreasing clock across callers. It models inventory state only: no payments, sessions, authentication, web deployment, retry policy or distributed guarantees.

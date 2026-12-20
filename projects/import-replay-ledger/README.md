# Import Replay Ledger

Local CLI for testing a retry policy on synthetic warehouse receipts: identical
records do not add stock twice; reusing a receipt ID with a changed SKU or
quantity rejects the whole incoming batch.

![Verified synthetic run: the first batch adds 10 units, a retry with one new receipt takes the total to 13, and a conflicting batch leaves it at 13.](media/demo.jpg)

## Run the demo

Python 3.10+ and its standard library; no server or dependencies. Tested on 3.12.16.

```sh
python3 replay.py fixtures/first.csv fixtures/retry.csv
python3 replay.py fixtures/first.csv fixtures/retry.csv fixtures/conflict.csv
python3 -m unittest -v
```

The first command exits 0: two new receipts bring the total to 10 units;
the retry replays those two records and adds one new three-unit receipt.
The second command exits 1 with the exact same 13-unit total. It does not apply
new receipt R-104 (seven units) because a later row reuses R-102 with 40 units
instead of four. It also stops before reading any subsequent file.

## Input and boundaries

Each comma-separated file starts with `receipt_id,sku,units`. IDs and SKUs are
case-sensitive ASCII tokens, up to 40 characters, with letters, digits,
underscores and hyphens; the first character is alphanumeric. Quantities are
positive decimal integers of at most nine digits. Within that range, 004 and
4 compare equal. The ledger reads batches in supplied order; other inventory
intake workflows may need a different policy. Malformed files or CLI usage exit
2. Blank lines and a UTF-8 byte-order mark are accepted.

Pending rows live in a separate map until validation and the conflict check
finish. Each process starts over; this does not implement a database,
concurrent workers, a stock-management system, or durable idempotency. Output
does not edit files. Use local, small fixtures only.

Reference: [Python standard library: CSV reader and strict mode](https://docs.python.org/3/library/csv.html).

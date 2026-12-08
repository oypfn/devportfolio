# Verified Restore

This local Python and SQLite recovery drill shows why a database that opens and passes SQLite's integrity check may still contain incorrect order totals.

![Results from two SQLite restore rehearsals: the verified copy contains €18.00 and the other €18.01.](media/demo.jpg)

## Run locally (Python 3.10+)

```sh
python3 restore_demo.py healthy
python3 restore_demo.py mismatch
python3 restore_demo.py offsetting
python3 restore_demo.py foreign-key
python3 restore_demo.py unreadable
python3 -m unittest discover -s tests -v
```

The drill creates three synthetic orders totalling €18.00, takes a snapshot via SQLite's backup API, and simulates a deleted order in the live demo database. It restores the snapshot into a **separate temporary file**, without replacing the live database. Verification checks SQLite structure, foreign-key references, order count, the total in cents, and a fingerprint of the ordered amount rows.

- `healthy`: restores 3 orders and €18.00. Exit 0.
- `mismatch`: restores 3 orders and €18.01. SQLite reports OK, but the result does not match the baseline. Exit 1.
- `offsetting`: two edits cancel each other out in the total but change the row fingerprint. Exit 1.
- `foreign-key`: the structure passes, but a reference fails. Exit 1.
- `unreadable`: the snapshot is not a readable SQLite file. Exit 2.

This application check is specific to the sample order data. The fingerprint does not cover every column or authenticate a backup. This is not a production restore guide and does not accept external files.

# Foreign Key Preflight

A local SQLite preflight for a legacy import. It separates existing foreign-key violations from enforcement of future writes.

![Measured demo: enforcement is on but one old violation remains; a new invalid insert fails; correcting the synthetic receiving record removes the violation, including after reopening.](media/demo.jpg)

## Run

Python 3.12, standard library only. From this folder:

```sh
python preflight.py --demo
python -B -m unittest -v
```

The demo creates a temporary on-disk database and destroys it at the end. No external files are modified. A historical import, with enforcement intentionally off only for fixture creation, has three receiving records. The catalog contains NORTH/A and SOUTH/B. Receiving row 2 is NORTH/B, a tuple that does not exist even though both individual values appear in the catalog. Row 3 is SOUTH/NULL, which is not an FK violation in SQLite. This is not a business-rule guarantee that an incomplete receiving item is acceptable.

With enforcement enabled on a new connection, the old row is still present. A new invalid insert is rejected with SQLITE_CONSTRAINT_FOREIGNKEY, and the same original violation remains. The fixture has a known intended parent: SOUTH/B. Correcting row 2 to that combination clears the violation, while preserving all three receiving rows. Reopening the disk file and running the check again confirms the result.

## Check an existing local file

```sh
python preflight.py --audit /path/to/your.sqlite
```

The audit opens the main database in SQLite read-only mode: it never creates, repairs or writes data to it. Use a trusted local file. Results are ordered JSON records with child table, child rowid (null for WITHOUT ROWID), parent table and FK constraint index. The index refers to the constraint in PRAGMA foreign_key_list, not a row number in the parent. SQLite may report multiple violations for a single child row; a null rowid is not a unique identifier for a WITHOUT ROWID row. Check the actual table's primary key separately.

- Exit 0: SQLite reported no foreign-key violations (or the demo completed).
- Exit 1: the audit found one or more violations.
- Exit 2: the audit failed (missing database, incompatible schema, invalid file, or other SQLite/IO/configuration error). No partial JSON report is printed.

Example audited result from the synthetic fixture:

```json
{"violations":[{"child_table":"receiving","rowid":2,"parent_table":"catalog","constraint_id":0}]}
```

Enforcement is per connection, configured before any transaction; enabling it does not retroactively repair data. The demo only corrects a known synthetic row; the audit mode never guesses a correction or applies changes. A clean FK report is not a full integrity check, business validation, migration approval or guarantee against concurrent changes. There is no network, OCR, production migration or performance claim. The audit uses SQLite's own FK semantics, on the main file, not custom SQL JOIN approximations.

## References

- [SQLite foreign key support](https://www.sqlite.org/foreignkeys.html), including connection-local enforcement, composite keys, and nulls.
- [SQLite PRAGMA foreign_key_check](https://www.sqlite.org/pragma.html#pragma_foreign_key_check), including the result columns and their meaning.

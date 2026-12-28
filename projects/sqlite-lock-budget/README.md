# SQLite Lock Budget

Two local SQLite connections attempt to update the same synthetic counter. Instead of hiding lock contention behind a retry loop, the lab exposes which attempt entered a transaction, whether its update ran, what another connection can see, and what quantity survives reopening the database.

![Measured demo: B receives SQLITE_BUSY with zero updates while A holds a write transaction. After A rolls back or commits, B's explicit retry commits one update; reopened quantities are 11 and 16.](media/demo.jpg)

## Run

Python 3.11+ (standard library only). No existing database or network is needed; each run uses its own temporary database.

```sh
python lock_budget.py
python lock_budget.py --json
python lock_budget.py --release rollback
python lock_budget.py --release commit
python -B -m unittest -v
```

## Demo

Start with quantity 10. Connection A uses `BEGIN IMMEDIATE` and adds five, without committing. A observes 15; B still reads 10. B is configured with a busy timeout of zero and attempts its own `BEGIN IMMEDIATE`. That attempt returns the actual SQLite error code 5, `SQLITE_BUSY`; B's update is not executed and B is not in a transaction.

Only after A releases the write transaction does B explicitly make one more attempt, adding one. It commits. The lab reads the final quantity from both connections and from a newly opened connection.

| Measured quantity | A rolls back | A commits |
| --- | ---: | ---: |
| B before and after the rejected attempt | 10 | 10 |
| B after A releases | 10 | 15 |
| Reopened database after B retry | 11 | 16 |

The CLI reports the error name and update count in both cases; JSON also reports transaction state and the numeric error code.

## Engineering decision and scope

With two writers, an unsuccessful transaction-entry attempt is different from a failed statement after a transaction begins. The example handles only the exact `SQLITE_BUSY` code at entry, and leaves unrelated errors visible. If an exception occurs during its own write transaction, the helper rolls that transaction back and re-raises.

This is a deterministic sequential lab using two connections to the **same local temporary file**, with the `DELETE` rollback journal mode and no busy-handler wait. There is no thread scheduling, time measurement, WAL experiment, automatic or general retry policy, external database, or crash-recovery assertion. The run deliberately releases A's transaction before the second attempt; it does not claim that a real concurrent retry will succeed. It tests a rejected-before-update attempt, not idempotency for an uncertain commit.

For interviews: why do the two cases finish at 11 and 16 even though B has identical results and performs the same one successful update?

## References

- [SQLite transaction control](https://www.sqlite.org/lang_transaction.html), including `BEGIN IMMEDIATE`.
- [SQLite result codes](https://www.sqlite.org/rescode.html#busy).
- [Python sqlite3 connection timeout and transaction control](https://docs.python.org/3/library/sqlite3.html#sqlite3.connect).

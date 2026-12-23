# Run Budget

**13 seconds left. How much can the next phase actually use?**

This small Python CLI checks alternative next phases for a **sequential** report job. It subtracts elapsed phase durations and reserves cleanup time before evaluating each alternative. Each proposal is a separate what-if against the same starting point, not another step in the same run.

![Example: ten seconds cuts three seconds from the reserve, seven seconds preserves it, and fourteen seconds misses the deadline.](media/demo.jpg)

## Run it

Requires Python 3.10+ and the standard library only. From this directory:

```sh
python3 budget.py demo/report.json
python3 budget.py demo/report.json --json
python3 -m unittest -v
```

The example has a 30 s deadline, 17 s already spent and 6 s reserved for cleanup. Only 7 of the remaining 13 s are available for work:

| Alternative | Result | Remaining |
|---|---|---:|
| Full verification (10 s) | Cuts reserve | 3 s |
| Focused verification (7 s) | Fits | 6 s |
| Rerun all checks (14 s) | Misses deadline | −1 s |

## Inputs and interpretation

- Set `deadline_seconds` (positive integer) and `cleanup_reserve_seconds` (from zero to the deadline). Both arrays use objects with a unique, printable `name` within the array and integer `seconds`.
- `spent` may be empty; its entries represent **non-overlapping elapsed** durations. `proposals` must include at least one entry and their estimates must be positive. Floats, booleans, unknown fields and duplicate JSON keys are rejected.
- `FITS` means the after-value covers the reserve, including equality. `CUTS RESERVE` leaves zero or more seconds, but fewer than reserved. `DEADLINE` means the projected after-value is negative.
- All three outcomes are valid report data (exit 0). Malformed or unreadable files exit 2 with no report. A run already short of cleanup time reports that shortfall separately.

The CLI plans against supplied integers; it does not time tasks, cancel them, predict cleanup duration or guarantee that any task will finish. In particular, summing durations from parallel stages would not measure elapsed time. [Kubernetes Jobs](https://kubernetes.io/docs/concepts/workloads/controllers/job/) provide a real example of job deadlines as an operational concept; this is not a Kubernetes simulator or a representation of its termination behavior.

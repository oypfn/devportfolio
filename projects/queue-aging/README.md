# Queue Aging

A small, local support queue report that identifies **open tickets at or beyond an elapsed-time threshold**. It counts customer-waiting and closed tickets separately, so a busy queue does not conceal which tickets need a first review.

![Sample report with two open tickets at or above 24 hours](media/demo.jpg)

## Run it

Requires Node.js 20 or later. No dependencies or network.

```sh
node queue.mjs tickets.json 2026-12-08T08:00:00Z 24
node --test tests/queue.test.mjs
```

The example is synthetic. At the explicit UTC snapshot and a 24-hour target, the oldest open ticket has aged 27h 30m. A second ticket is exactly 24h old and is included. Another is 23h 59m old and stays out. One closed and one waiting-customer ticket are counted separately.

## Input and output

The JSON is an array of tickets with `id` (uppercase ASCII letters, digits or hyphens, unique), `createdAt` (UTC `YYYY-MM-DDTHH:mm:ssZ`) and `status` (open, waiting-customer or closed). Pass an explicit UTC snapshot and a whole-hour target from 1 to 168. Duplicate IDs, unknown statuses, impossible dates and future timestamps fail rather than producing a misleading report.

Exit codes: **0** no review candidates; **1** one or more review candidates (expected for the demo); **2** invalid input. The report lists review candidates oldest first, with ID as a tie-breaker. The cutoff is inclusive and tested at one second below. Display ages are rounded down to whole minutes only after classification.

This is a fixed-snapshot triage aid, not a contractual SLA clock. It does not model business hours, reopen events or pause history. It reads a file and prints JSON; it does not change tickets.

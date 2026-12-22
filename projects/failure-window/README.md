# Failure Window

Four failed checks do not necessarily make a four-sample failure streak. This local CLI distinguishes consecutive failed checks from missing data in a fixed observation window. It does not infer a job's state between checks.

Requires Node.js 22+ and no dependencies.

```bash
node window.mjs demo/checks.json
node window.mjs demo/what-if.json --json
node --test window.test.mjs
```

The baseline records two failures, no check at minute 02, two more failures and then a pass for **billing**. With the threshold set to three, its longest observed uninterrupted run is two and it never reaches the threshold. In the **sync** stream the threshold is first reached at minute 03. The synthetic **what-if** supplies a failed billing check at minute 02. That variant reaches the threshold at minute 02 and has a longest streak of five.

![The demo compares the billing stream's missing sample with a synthetic failed sample at the same minute](media/demo.jpg)

## Input and behavior

- Input is a JSON object with `minutes` (1–1440), `threshold` (1–minutes) and `streams` (1–100 named arrays). Each observation is `{"minute":0,"result":"fail"}` or uses `"pass"`. Minutes are zero-based offsets within the window, not timestamps.
- Missing minutes are listed separately. Both a pass and a missing minute reset the observed streak.
- A threshold crossing is emitted once per uninterrupted run when the failure sample count first equals the threshold. This count is not elapsed downtime.
- The CLI accepts unordered observations and rejects duplicate minutes instead of picking a winner. It exits 2 for invalid inputs and 0 for successfully analyzed inputs, regardless of crossings. No monitoring service, notification, network request, or PromQL emulation is involved.

Design context: [Prometheus alerting rules](https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/) and its separate [missing-data queries](https://prometheus.io/docs/prometheus/latest/querying/functions/#absent_over_time). This demo's sample-count rule is deliberately different from Prometheus's time-based evaluation.

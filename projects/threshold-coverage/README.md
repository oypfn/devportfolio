# Threshold Coverage

A dependency-free Rust CLI that answers one question about a checkout latency snapshot: what fraction of observations across the supplied replicas took **at most 250 ms**?

![Threshold Coverage demo: 60 of 70 observations are at or below 250 ms.](media/demo.jpg)

## Run it

Requires Rust and Cargo. From this directory:

```sh
cargo run --locked --offline -- fixtures/checkout.tsv 250
cargo test --locked --offline
```

```text
Threshold: <= 250 ms
a: 45/50 (90.00%)
b: 15/20 (75.00%)
Combined: 60/70 (85.71%)
```

45 + 15 observations meet the cutoff out of 50 + 20 total. Averaging the two percentages gives 82.50%, which treats both replicas as equally busy.

The second fixture demonstrates an intentional refusal:

```sh
cargo run --locked --offline -- fixtures/missing-cutoff.tsv 250
```

Replica b has 200 and 300 ms buckets but not 250 ms. The CLI writes an explanation to stderr, exits 2 and leaves stdout empty. It does not estimate what lies between buckets.

## Input and scope

Tab-separated UTF-8 with exact header `replica<TAB>le_ms<TAB>count`, up to 1 MiB. Use a single metric, the same observation window and units, and one non-overlapping population per replica. Boundaries are inclusive whole milliseconds, counts are unsigned cumulative counts, and each replica needs exactly one `+Inf` total and the exact requested finite boundary. Rows may be unordered. Other finite boundaries need not match. A zero-observation result reads `n/a`.

This is a custom fixture format, not a Prometheus exposition parser or a live monitoring tool. It assumes already-windowed counts. It cannot verify the time window, metric identity or whether populations overlap. It does not calculate quantiles, interpolation, counter resets or rates.

[Prometheus metric types](https://prometheus.io/docs/concepts/metric_types/) documents the classic cumulative-bucket convention. Rust's ordered maps make boundary validation and reporting deterministic, and `u128` keeps aggregate counts exact even when they exceed the 64-bit limit of a single input count.

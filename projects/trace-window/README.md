# Trace Window

A local Rust CLI for inspecting one synthetic request. Instead of adding up the
duration of parallel spans, it measures how much of the root request's wall time
is covered by **direct** observed children.

![Demo: Checkout took 500 ms, while Database and Inventory overlap for 200 ms. Together they cover 350 ms.](media/demo.jpg)

## Run

```sh
cargo run --offline -- demo.tsv
cargo test --offline
```

This example has no dependencies or network traffic. It uses Rust 2021; tested with
Rust 1.100.1. Each tab-separated row is
`trace_id  span_id  parent_id  start_ms  end_ms  label`; use `-` for the
single root's parent. Files have no header; times are non-negative integers
on one shared clock, with half-open intervals. Rows can arrive in any order.
Missing parents, multiple roots and cycles are errors rather than guessed data.

## Read the result

- Checkout: 500 ms. Database: 300 ms. Inventory: 250 ms.
- The two children overlap for 200 ms, so they cover 350 ms, not 550 ms.
- The remaining 150 ms sits outside observed direct-child intervals. This
  is not CPU time, self time or proof that anything was idle.
- If a child extends outside its parent's bounds, its actual timing remains
  visible; only the coverage calculation clips it. The longest observed span
  is not necessarily the bottleneck or critical path.

This is an [OpenTelemetry-inspired](https://opentelemetry.io/docs/specs/otel/trace/data-model/)
teaching format, not a collector or an OTLP parser. It shows direct children
only; deeper spans are validated but not added to the coverage. Rust gives the
parser typed timestamps and explicit error paths, and builds a standalone CLI.

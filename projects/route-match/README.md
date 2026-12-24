# Route Match
A dependency-free Rust CLI to preview which route label wins before using a routing table. A raw string prefix would treat `/api/v20` as part of `/api/v2`; this tool compares complete path segments instead.

![Demo results for four paths](media/demo.jpg)

## Run
With Rust and Cargo installed:
```sh
cargo test --locked --offline
cargo run --locked --offline -- demo/rules.tsv /api/v2 /api/v2/items /api/v20 /catalog
```

Actual demo:
```text
request          target
/api/v2          index
/api/v2/items    v2
/api/v20         general
/catalog         (no match)
```
Exit 1 is expected for this example because one request is unmatched. All matched returns 0; usage, invalid input or unreadable file returns 2, with no partial result table.

## Rules
Each line of the UTF-8 TSV file has exactly three tab-separated fields: `exact` or `prefix`, path, target label. No header or blank rows. Targets contain ASCII letters, digits, hyphens or underscores. Paths are absolute, case-sensitive, with nonempty segments made of ASCII letters, digits, hyphens, underscores, dots or tildes; `.` and `..` segments are rejected. A single trailing slash is accepted. No query strings, fragments, percent escapes, repeated slash, Unicode, wildcards or URL normalization. Supply paths, not full URLs. Invalid paths are rejected rather than guessed.

Exact rules distinguish trailing slash. Prefix rules ignore trailing slash in the rule and match full segment boundaries; the root prefix can match any valid path. Longest matching normalized path wins, with exact preferred when tied. Duplicate normalized paths of the same kind fail the whole table, even when their labels agree. Exact and prefix rules can share a path and intentionally have different labels.

## Why Rust?
A small enum models the two permitted match kinds explicitly; a Result distinguishes invalid input from a valid but unmatched path. No network service, proxy, redirects, authorization, HTTP status or live Kubernetes configuration is involved. Targets are synthetic labels. The precedence concept is inspired by the [Kubernetes Ingress path type documentation](https://kubernetes.io/docs/concepts/services-networking/ingress/#path-types), not a claim of compatibility with any particular controller.

Tests exercise precedence, ordering, path boundaries, normalization, invalid data and the compiled CLI including exit status. This project previews rule selection only; unlike Redirect Ledger it does not trace destination chains or loops.

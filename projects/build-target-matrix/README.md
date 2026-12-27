# Build Target Matrix

A small, dependency-free Rust CLI comparing explicitly planned CI build targets with observed outcomes. Count a result only when its whole OS, architecture and toolchain tuple matches. A planned job with no observation is different from one that failed, and multiple rows for one target are ambiguous even if both say pass.

![Build Target Matrix graphic from the actual CLI output: four planned targets, one exact pass, one fail, one missing, one ambiguous, one unexpected; REVIEW.](media/demo.jpg)

## Run

From this project directory, with Rust and Cargo installed:

```sh
cargo test --locked --offline
cargo run --quiet --locked --offline -- demo/plan.tsv demo/results.tsv
```

The example intentionally yields exit 1:

```text
os      arch    toolchain  finding     observations
linux   arm64   stable     MISSING     -
linux   x64     beta       UNEXPECTED  pass
linux   x64     stable     PASS        pass
macos   arm64   stable     AMBIGUOUS   fail,pass
windows x64     stable     FAIL        fail
SUMMARY planned=4 pass=1 fail=1 cancelled=0 skipped=0 missing=1 ambiguous=1 unexpected=1
RESULT  REVIEW
```

Column spacing shown for readability; the actual CLI emits tabs. The custom visual uses the actual demonstration output rather than a fabricated terminal screenshot.

## Input and decisions

Both files use UTF-8 TSV, exact header order and either LF or CRLF. Plan columns: `os`, `arch`, `toolchain`. Results add `status`, exactly `pass`, `fail`, `cancelled` or `skipped`. Fields in the target key are nonempty, case-sensitive ASCII alphanumeric strings with hyphens, underscores and dots allowed. No quoting, blank rows or extra columns. An empty plan and duplicate planned tuples are invalid; empty results with a valid header are allowed. 

Every planned tuple has exactly one finding: PASS, FAIL, CANCELLED, SKIPPED, MISSING or AMBIGUOUS. Every observed tuple not planned is UNEXPECTED, with all sorted observations included even if there are repeats. Counts are by distinct tuple, not count of input rows. A duplicate observation is not automatically a retry; the inputs have no attempt identifiers. This demo makes no guess about which observation should win. Output order is lexicographic by target and observation. 

- Exit 0: every planned target has exactly one pass, and there are no unexpected tuples.
- Exit 1: a valid report requiring review.
- Exit 2: invalid input or read error; no partial report is emitted.

The CLI expects an already expanded, explicit plan, not GitHub Actions YAML, and does not discover jobs, query APIs, resolve retries, interpret cancelled job causes, or infer CI policy. Data is read locally into memory; no production scale or integration claim. This tool is a model of evidence reconciliation, not a workflow execution engine.

GitHub Actions' [matrix job documentation](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations) describes a matrix as variations of jobs generated from variable combinations, with include/exclude adjustments. This project checks the resulting explicitly supplied target list, without implementing that syntax. Rust's ordered sets and maps make tuple identity and sorted output straightforward without external dependencies.

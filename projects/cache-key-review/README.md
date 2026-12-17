# Cache Key Review

A local Rust CLI that flags CI jobs sharing a proposed cache key while declaring different build inputs. It's meant for reviewing a small build matrix before changing a workflow.

![Four example jobs: the old Linux key is shared across two lock IDs. Split keys remove that mismatch while an identical rerun can still reuse its key.](media/demo.jpg)

## Run the demo

Use Rust 1.85+ and Cargo. No dependencies or network access are needed.

```sh
cargo run --quiet --locked --offline -- examples/coarse.tsv
# Exit 1: the key linux-release is shared by jobs with two different lock IDs.
cargo run --quiet --locked --offline -- examples/scoped.tsv
# Exit 0: no shared key differs on the four checked dimensions.
cargo test --locked --offline
```

All four job rows are synthetic. The second manifest changes only the candidate key column by including the declared lock ID; two jobs with identical inputs still share one key.

## Audit a manifest

Export one job per row as UTF-8 TSV, with this exact header and no quoting:

```text
job	key	target	toolchain	profile	lock_id
```

Use unique job IDs and short ASCII tokens (letters, digits, dot, underscore or hyphen) in all fields. `lock_id` is a comparison value you provide, such as a lockfile digest. This tool neither calculates nor checks it. An empty manifest, missing field, duplicate job ID or unreadable file exits with status 2 and leaves stdout empty. A completed audit exits 0 if no group is flagged, otherwise 1, with conflicting field names and the jobs sharing each flagged key in a stable order.

Two different input sets aren't necessarily incompatible: downloaded-source caches and compiled-output caches can have different requirements. Review which declared inputs actually affect your cached paths. This CLI compares **exact proposed key strings** only, reads one local manifest and performs no network, workflow or cache operations. It doesn't parse Actions YAML, implement restore-prefix behavior or prove a cache hit, miss or savings.

See [GitHub's dependency caching reference](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching) for its OS/lockfile example and the platform's actual restore semantics. Rust's enums, exit types and ordered collections keep invalid manifests distinct from completed audits and make reports stable across job order.

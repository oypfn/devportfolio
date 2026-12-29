# Version Order Lab

A small Rust CLI that compares two version labels in two ways: plain string order and Semantic Versioning 2.0.0 precedence.

![Four actual CLI comparisons: numeric minor, numeric pre-release, normal release and metadata tie](media/demo.jpg)

## Run

From this directory, with Rust and Cargo installed:

```bash
cargo run --locked --offline -- 1.9.0 1.10.0
bash demo.sh
cargo test --locked --offline
```

The output is four tab-separated lines: the original LEFT and RIGHT strings, then STRING and PRECEDENCE relations (`<`, `=` or `>`, comparing left to right). Both inputs are validated first. Invalid input or an incorrect number of arguments produces an error on stderr, exit code 2, and no partial result.

## Why the orders differ

- Core major/minor/patch components are compared as numbers, not character sequences.
- For an equal core, a normal version outranks a pre-release. Pre-release identifiers are compared left to right. Numeric identifiers are compared numerically and rank below text identifiers; text uses ASCII order. When all preceding identifiers match, the longer pre-release list ranks higher.
- Valid build metadata is preserved in the displayed input, but does not affect precedence. Equal precedence does **not** establish artifact identity.

## Deliberate scope

This dependency-free educational CLI accepts ASCII SemVer-style version labels with major, minor, patch and all-numeric pre-release identifiers within unsigned 64-bit range. Values larger than that are rejected, even though the SemVer grammar does not impose that integer limit. Numeric core and pre-release identifiers cannot have leading zeroes; build metadata can. This is not a dependency resolver, package manager or a compatibility check. It makes no claim that a real API obeys its declared version.

Reference: [Semantic Versioning 2.0.0, especially rules 2, 9–11](https://semver.org/).

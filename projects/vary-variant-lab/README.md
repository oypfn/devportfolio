# Vary Variant Lab

A dependency-free Rust CLI comparing nominated request fields for one stored HTTP response and one hypothetical incoming request. The input is synthetic; it does not make HTTP requests.

## Why this matters

The same URL can have variants selected by language, encoding, or other request fields. A response's Vary metadata identifies the request fields used when considering that response for reuse. Matching only the URL can overlook this distinction. RFC 9111 §4.1 also distinguishes a missing field from a present field, and a wildcard Vary member never matches.

## Run

Requires stable Rust and Cargo.

```sh
cargo run --locked --offline -- --demo
cargo test --locked --offline
printf 'Accept-Language: en\n' > stored.txt
printf 'Accept-Language: es\n' > presented.txt
cargo run --locked --offline -- 'Accept-Language' stored.txt presented.txt
# REVIEW_VALUES
```

The two local UTF-8 fixture files contain one ASCII header per line, as `Name: value`. An empty file means no fields. An empty first argument means no nominated fields, rather than a literal empty HTTP Vary line. Names are case-insensitive HTTP tokens; leading/trailing optional whitespace in values is trimmed. Empty values remain present. Blank lines, repeated names (including case variants), non-ASCII values, malformed field lines and invalid Vary lists are rejected rather than silently interpreted. Values can contain colons. The restricted Vary parser requires nonempty comma-separated tokens and accepts duplicate names as one nomination. This is a local fixture format, not a wire parser.

## What results mean

- `EXACT_MATCH`: all nominated fields have identical values after outer optional whitespace is trimmed, or are absent from both. This is only this matching gate.
- `ABSENCE_NO_MATCH`: at least one nominated field is present in exactly one fixture; an empty-but-present field is not absent.
- `STAR_NO_MATCH`: Vary contains a wildcard member so this stored response fails this gate.
- `REVIEW_VALUES`: present values differ, requiring field-specific semantic review before reuse. Differences are not an automatic claim of semantic mismatch; HTTP allows equivalent normalizations according to the particular field.

Invalid or inaccessible input exits 2 and prints a diagnostic to stderr. All four valid classifications exit 0. No request URI or method is represented; the demo assumes they are already eligible. It does not choose between multiple stored responses or evaluate freshness, validation, authorization, other cache directives, quality values or field-specific semantic equivalence, and cannot authorize actual response reuse. It rejects repeated field lines rather than implementing HTTP combination. It is not a cache, security scanner or performance benchmark.

## Measured demo

![Seven actual CLI comparisons: exact matches, absence mismatch, wildcard and semantic review; 23 tests passed.](media/demo.jpg)

Source: [RFC 9111, §4.1](https://www.rfc-editor.org/rfc/rfc9111.html#section-4.1).

**Interview discussion:** Why is absent versus empty different, and why is an exact Vary match insufficient to serve a response? Rust's Option makes the presence distinction explicit; the map keys provide deterministic normalized names.

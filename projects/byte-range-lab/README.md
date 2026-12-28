# Byte Range Lab

A small, local Rust CLI for reasoning about a single HTTP byte-range selection against a known representation length. No network or files are read; only synthetic byte offsets and counts are calculated.

![Measured local demo: a 1000-byte representation, full transfer, 100-byte closed and clamped ranges, 128-byte suffix, and an unsatisfiable start at 1000.](media/demo.jpg)

## Run

Tested with Rust and Cargo 1.100.1 (no third-party dependencies). The supplied Cargo.lock uses format 4.

```sh
cargo run --locked --offline -- 1000 'bytes=900-1500'
# PARTIAL    100 bytes    bytes 900-999/1000
cargo run --locked --offline -- 1000 'bytes=1000-'
# UNSATISFIABLE    0 bytes    bytes */1000
bash demo.sh
cargo test --locked --offline
```

With no range argument the output is FULL. A bounded, open-ended or suffix byte range produces PARTIAL when it selects a nonempty interval, even if it happens to cover the entire representation. A first byte offset equal to or above the length, or a zero suffix, produces UNSATISFIABLE for a positive length. Output uses tabs: outcome, selected byte count, candidate Content-Range value (or dash). Outcomes are not actual HTTP status codes. Failed/unsupported parsing writes a diagnostic to stderr and exits 2, without a selection; evaluated outcomes exit 0.

The example with 1000 bytes clips an upper request of 1500 to 999, so offsets 900 through 999 select exactly 100 bytes. The arithmetic uses inclusive offsets and avoids overflowing a bounded u64. The final 128 bytes are offsets 872–999.

This is not an HTTP server or full RFC parser. It does not evaluate conditions, headers, methods, multipart responses, whitespace/list syntax or zero-length representation ranges, and explicitly declines range values outside its u64 model. The lab accepts one compact range value at a time; it does not prescribe whether a real server honors or ignores a Range request.

Reference: [RFC 9110 §14.1.2, Byte Ranges](https://www.rfc-editor.org/rfc/rfc9110.html#section-14.1.2), [§14.2, Range](https://www.rfc-editor.org/rfc/rfc9110.html#section-14.2), and [§14.4, Content-Range](https://www.rfc-editor.org/rfc/rfc9110.html#section-14.4).

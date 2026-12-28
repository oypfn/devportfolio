#!/usr/bin/env bash
set -eu
cargo build --quiet --locked --offline
bin="${CARGO_TARGET_DIR:-target}/debug/byte-range-lab"
# Each independent evaluation uses a synthetic representation of 1000 bytes.
for range in 'none' 'bytes=100-199' 'bytes=900-1500' 'bytes=-128' 'bytes=1000-'; do
    printf '%s\t' "$range"
    if [[ "$range" == none ]]; then "$bin" 1000; else "$bin" 1000 "$range"; fi
done

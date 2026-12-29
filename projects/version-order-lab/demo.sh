#!/usr/bin/env bash
set -euo pipefail
cargo run --quiet --locked --offline -- 1.9.0 1.10.0
cargo run --quiet --locked --offline -- 2.0.0-rc.2 2.0.0-rc.10
cargo run --quiet --locked --offline -- 2.0.0 2.0.0-rc.10
cargo run --quiet --locked --offline -- 2.0.0+007 2.0.0+009

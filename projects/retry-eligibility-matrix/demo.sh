#!/usr/bin/env bash
set -euo pipefail
printf 'method\tevent\tevidence\tbody\tclassification\treason\n'
run() {
  result=$(cargo run --quiet --locked --offline -- "$@")
  printf '%s\t%s\t%s\t%s\t%s\n' "$1" "$2" "$3" "$4" "$result"
}
run PUT no-response unknown replayable
run POST no-response unknown replayable
run POST no-response idempotent-contract replayable
run PATCH no-response not-applied replayable
run PUT no-response unknown not-replayable
run GET response unknown replayable
run GET retry-failed unknown replayable

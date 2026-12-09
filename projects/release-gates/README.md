# Release Gates

A local release-checklist auditor. A check marked passed cannot unlock a later step while its own prerequisites are still unresolved.

![Report from the example checklist, with one failure and three blocked checks](media/demo.jpg)

## Run it

Requires Python 3.10+ and no third-party packages. From this directory:

```sh
python3 gates.py checklist.json
python3 gates.py checklist.json --json
python3 -m unittest discover -s tests -v
```

The example is intentionally not ready. Catalog sync failed, so price verification is blocked. The smoke test is recorded as passed despite those unresolved prerequisites, so it remains blocked. Review notes can proceed independently. Publication is waiting on both paths.

## Checklist

Each check has a lowercase slug `id`, a recorded `state` (`passed`, `failed` or `pending`) and a `requires` array of check IDs. Missing dependencies, duplicate checks, repeated dependencies and cycles are input errors. Output sorts eligible checks by ID and lists distinct actionable roots for each blocked check. In JSON, a ready or failed check includes itself in its `blockers` array because it can block descendants.

Exit codes: **0** all checks passed, **1** checklist valid but release not ready, **2** input problem. The exit code can be used in a local script. Nothing is deployed, edited or fetched; the checklist remains the caller's responsibility.

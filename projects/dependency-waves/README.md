# Dependency Waves

Turn a list of task prerequisites into batches that can start together. For a workshop order, counting parts and designing labels can start in parallel, but packing has to wait for both the kits and the labels.

![Actual planner output: six workshop tasks in four waves, plus a two-task circular dependency reported on a separate input.](media/demo.jpg)

## Run it

Python 3.10+; no packages or network access required.

```sh
python3 demo.py
python3 demo.py --json
python3 demo.py cycle.json  # deliberately fails with exit code 2
python3 -m unittest discover -s tests -v
```

The bundled scenario outputs:

```text
Workshop plan: 6 tasks / 4 waves
Wave 1: count-parts + design-labels
Wave 2: assemble-kits + print-labels
Wave 3: pack-boxes
Wave 4: dispatch
```

Pass a UTF-8 JSON file to check your own plan. Each task has a unique lowercase ID and an `after` list of prerequisite IDs; use an empty list for tasks that can start immediately. Input files are capped at 100,000 bytes and 200 tasks.

```json
{"tasks": [
  {"id": "pack", "after": ["pick"]},
  {"id": "pick", "after": []}
]}
```

## How it works

The planner counts unmet prerequisites and emits every currently ready task together using layered topological sorting. IDs sort alphabetically within a wave, so file ordering does not affect the result. If no task is ready and entries remain, a search of the blocked subgraph extracts one actual cycle rather than labeling all downstream tasks circular. Unknown and duplicate IDs, malformed data and cycles return no partial plan.

A wave is an **earliest dependency layer**, not a time estimate or a schedule with staff limits. Tasks are never executed. The examples are synthetic.

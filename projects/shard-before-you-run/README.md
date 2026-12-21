# Shard Before You Run

When CI jobs each run a group of tests, one overloaded group can hold up the whole build. This local CLI compares alphabetic round-robin assignment with a longest-first plan using a CSV of estimated suite durations.

![The sample assigns a total of 555 estimated seconds across three workers. Longest first gives a maximum load of 190 seconds, versus 280 for round robin.](media/demo.jpg)

## Run the demo

Requires Python 3.10+ and the standard library only. From this directory:

```sh
python3 shard.py examples/timings.csv --workers 3
python3 -m unittest -v
```

The sample contains ten synthetic suites, 555 estimated seconds in total. With three workers, alphabetic round robin gives 280 / 90 / 185 seconds and longest-first gives 190 / 180 / 185. The best possible maximum load cannot be below 185 on this input: at least the longest suite, and at least the ceiling of total seconds divided by worker count. This bound does not establish that 185 is achievable.

Use a UTF-8 CSV with header `suite,seconds`. Suite identifiers are case-sensitive, unique and limited to 60 ASCII letters, digits and `._/-` (start with a letter or digit). Times must be integer seconds from 1 through 999999. Accepts up to 10,000 suites and 64 workers, no more workers than suites. Invalid input exits 2 and emits no plan. JSON has each worker's suite IDs and estimated sum.

Longest-first sorts by descending estimate, breaks task ties by name, and assigns each suite to the least-loaded worker (lowest worker number breaks ties). Sorting takes O(n log n); each assignment uses a heap of workers. This is a heuristic: inspect both plans. It does not always improve on round robin and does not guarantee an optimal plan. The model assumes identical workers starting simultaneously, non-splittable independent suites, and no setup overhead, contention or queueing. It does not run tests, read live CI or claim a speedup.

Context: [GitHub Actions workflow matrices and parallelism](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations#defining-the-maximum-number-of-concurrent-jobs).

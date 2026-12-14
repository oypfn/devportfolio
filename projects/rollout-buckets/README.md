# Rollout Buckets

Preview which synthetic IDs stay enabled as a feature rollout increases. Unlike drawing a fresh random sample, fixing the bucket for each feature–ID pair keeps the previously enabled cohort in place as the threshold rises.

```sh
python3 rollout.py demo.json --feature new-list --before 20 --after 60
python3 rollout.py demo.json --feature new-list --before 60 --after 20 --json
python3 -m unittest -v
```

A SHA-256 digest of the feature and ID yields a stable 64-bit score. IDs below the chosen integer percentage cutoff are enabled; 0% enables nobody and 100% enables everyone. Keep the feature key and ID stable across rollouts. Percentages describe cutoffs, not exact counts in small samples. Reversing the rollout can remove IDs; the preview performs no rollout, has no user data or network access, and is not an authorization system.

![Actual preview of the 20 to 60 percent change](media/demo.jpg)

# Outbox Replay Lab

What if the consumer commits, but the relay never records the acknowledgement? This small Python/SQLite lab works through that sequence with two real temporary SQLite files and one synthetic work item. It also shows an outbox write failure rolling back the work item.

![Measured local demo: a lost acknowledgement leaves one pending event and one effect. After replay, no event is pending and the effect count is still one.](media/demo.jpg)

## Run

Python 3.10+ and SQLite 3.24+ (as linked by Python); no dependencies or server.

```sh
python outbox.py
python outbox.py --json
python -B -m unittest -v
```

1. The producer commits a work row and its pending event together.
2. A second work write reuses the event ID. The outbox constraint fails and the new work row rolls back.
3. The projection and deduplication marker commit together in a separate SQLite store. A simulated lost acknowledgement leaves the producer event pending.
4. Both stores reopen. Replay sees the same event ID, skips the projection write and acknowledges the event.

The single local relay is sequential, delivers only immutable events it reads from its own outbox, and models one database side effect. There is no message broker, concurrency, retry scheduler, crash test, or exactly-once delivery claim. An external side effect such as email would need its own idempotency strategy.

Reference: [AWS Prescriptive Guidance: transactional outbox pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html).

# Bounded Inbox

A tiny Rust CLI showing backpressure in a background job inbox. With a two-item buffer, the third offer fails fast instead of silently waiting. Once the receiver takes an item, the caller can offer it again.

```sh
cargo run --locked --offline --quiet
cargo test --locked --offline
```

No dependencies, services, threads required for the deterministic demo, or network calls. The program uses Rust's bounded multi-producer channel and [non-blocking `try_send`](https://doc.rust-lang.org/std/sync/mpsc/struct.SyncSender.html#method.try_send), whose result distinguishes fullness from a dropped receiver. Accepting a job here only means it is in memory; it is not proof of processing, durability, retries or deduplication in a distributed system.

A and B fill the buffer; C is not queued. The receiver takes A, the caller offers C again, and the receiver takes B then C. After it disconnects, D gets a different result.

![Actual lifecycle of the two-slot buffer](media/demo.jpg)

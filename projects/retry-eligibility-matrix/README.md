# Retry Eligibility Matrix

A small Rust CLI that separates a request's **replay eligibility** from the question of when to retry. It is a synthetic, local decision model, not an HTTP client. It makes no network requests.

A connection closing before the response is read does not prove that the server left the state untouched. For the standard methods covered here, the method's semantics, explicit application evidence, and whether the same request can be recreated all matter.

![Seven actual CLI outcomes](media/demo.jpg)

## Run

Rust and Cargo (edition 2024), no external dependencies.

```bash
cargo test --locked --offline
bash demo.sh
cargo run --quiet --locked --offline -- POST no-response unknown replayable
```

The last command prints `HOLD\toriginal-effect-unknown` (tab separated). Valid classifications exit 0; invalid input exits 2, with an error on stderr and no stdout.

### Inputs

- METHOD: exact uppercase GET, HEAD, OPTIONS, TRACE, PUT, DELETE, POST, PATCH or CONNECT. Unknown/extension methods are intentionally outside scope.
- EVENT: `no-response` (first communication failure before any response was read), `response` (a response was read), or `retry-failed` (a previous automatic retry failed).
- EVIDENCE: `unknown`, `idempotent-contract` (caller has reliable knowledge that this particular operation's semantics are idempotent), `not-applied` (caller has reliable evidence the original operation was never applied).
- BODY: `replayable` or `not-replayable`. This is a caller assertion that the same request content can be recreated. The CLI does not prove it.

### Model

First, validate all inputs. A failed automatic retry gives STOP. A read response gives REVIEW: status-specific policies are outside this model. A first communication failure with non-replayable content gives HOLD. Otherwise an idempotent standard method or explicit reliable evidence gives CANDIDATE. A non-idempotent method without evidence gives HOLD.

`CANDIDATE` only passes this one educational gate. It does **not** mean execute a retry. Actual retry decisions need the applicable service contract, response policy, deadlines, request reconstruction, and backoff, among other checks. `HOLD` means this model cannot justify an automatic replay. Method-level idempotency describes intended effects, not identical responses or absence of side effects. An idempotency-key header alone is not proof of an idempotent contract. This CLI never verifies evidence or simulates a real failure; it is not a production retry library, proxy policy, or guarantee that repeated requests are harmless.

## Demo

Seven synthetic scenarios are evaluated by the executable. The visual was generated from that exact TSV output. The 24 CLI tests exercise standard-method categories, both evidence cases, content replayability, stop and review branches, and invalid input.

## Reference

HTTP Semantics, RFC 9110 §9.2.2: https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2

The reference describes method-level idempotency and exceptions to automatic retry for non-idempotent semantics. The explicit body gate and four classification labels are local educational choices, not RFC-defined statuses.

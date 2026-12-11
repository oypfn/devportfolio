# ETag Replay

A local HTTP demo of conditional requests: a client downloads a product catalog, revalidates it, then tries the same validator after the catalog changes.

![Three measured HTTP responses: initial 200 with 202 body bytes, unchanged 304 with zero body bytes, changed 200 with 202 body bytes.](media/demo.jpg)

## Run it locally

Requires Node.js 20 or later. No packages to install.

```sh
node demo.mjs
node demo.mjs --json
node --test tests/*.test.mjs
```

The demo starts a real HTTP server on an ephemeral loopback port, sends three requests, then closes the server. `--json` adds the validators sent and returned for each request.

| Request | Status | Response body |
| --- | ---: | ---: |
| No validator | 200 | 202 bytes |
| First ETag, unchanged catalog | 304 | 0 bytes |
| Same first ETag, updated catalog | 200 | 202 bytes |

The response size is counted from each HTTP response's received chunks, not from the outgoing request or the length of the source fixture. Headers are not included. Both JSON bodies have the same length, yet their ETags differ because the tags hash the exact serialized bytes. A 304 means the client can reuse the representation it already stored; it is not a replacement for a cached body.

## What the demo covers

- `GET /catalog` and `HEAD /catalog`, using `If-None-Match` for revalidation.
- Weak comparison of ETags, comma-separated validators, quoted commas within opaque tags, and a standalone wildcard. Malformed values are ignored by this demo.
- `Cache-Control: no-cache` permits storage but requires successful validation before reuse. A 304 sends the current ETag and cache policy but no body.
- Fixture updates happen inside the demo process. There is no write endpoint, external request, deployment, browser cache simulation, content negotiation or date-based validator.

Reference: [RFC 9110: HTTP Semantics, If-None-Match](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.2).

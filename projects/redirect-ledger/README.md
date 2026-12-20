# Redirect Ledger

Check a static website's redirect plan before the site moves. Redirect Ledger follows each old route and prints the full path, including the repeated route when a loop closes. It flags chained redirects and paths that end at a route missing from the final list.

![An audit of six redirect sources: two direct, one chain, two looping sources and one missing destination](media/demo.jpg)

## Run the demo

Requires Node.js 24 or newer. No packages to install.

```sh
node redirects.ts demo/migration.json
node redirects.ts demo/repaired.json
node redirects.ts demo/migration.json --json
node redirects.ts demo/migration.json --html > report.html
node --test
```

Open `report.html` in a browser to read the report. The initial fixture intentionally exits **1**, including in JSON and HTML modes. In it, `/start → /help → /guides` is a chain, both `/catalog` and `/shop` enter the same loop, and `/archive` points to a missing route. The repaired example exits **0** with six direct redirects. The counts are **per source**, so the two starts in a single loop count twice. The screenshot uses the exact JSON output of the demo.

## Input and behavior

`finalRoutes` is the list of paths that are meant to be served after the change. `redirects` is a list of objects with `from` and `to` paths. Matching is exact and case-sensitive, with trailing slashes kept distinct. The deliberately narrow grammar accepts `/` or slash-separated ASCII letters, digits, hyphens and underscores; paths with query strings, percent-encoding, file extensions, other hosts or fragments are outside its scope. A source must be unique and cannot also be declared as final. Duplicate final paths are likewise invalid.

- **DIRECT**: one hop to a declared final route.
- **CHAIN**: more than one hop to a declared final route. This is a one-hop project policy, not a rule of HTTP.
- **LOOP**: a route was encountered again before reaching a terminal route.
- **MISSING**: the chain stopped at a route not declared final.
- Exit **0**: all redirects direct (or none); **1**: one or more findings; **2**: invalid input or unreadable file.

This uses a lookup map plus a visited set per start; it keeps complete paths instead of collapsing common tails. Run it on small or medium migration fixtures where full paths help a reviewer. It never makes HTTP requests, serves redirects or simulates server rewriting, status codes, methods, parameter propagation or crawler behavior. The setup was informed by [RFC 9110 §15.4](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4), which describes HTTP redirection and notes that clients should detect cycles; this project audits declared paths rather than implementing HTTP.

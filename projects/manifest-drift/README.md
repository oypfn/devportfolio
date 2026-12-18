# Manifest Drift

A local TypeScript CLI that compares two build-artifact manifests by relative path and reported SHA-256 digest. It lists added, removed and changed paths in a stable order and counts unchanged paths. Useful when filenames alone do not show what changed across two builds.

![Report from the two included synthetic manifests](media/demo.jpg)

## Run the demo

Requires Node.js 24.12 or later (24.x tested). No install step or third-party runtime dependencies. The CLI uses Node's built-in TypeScript stripping, which does not type-check the source.

```sh
node manifest-drift.mts demo/before.tsv demo/after.tsv
node --test manifest-drift.test.mts
```

```text
CHANGED  assets/app.js
REMOVED  assets/legacy.css
ADDED    assets/theme.css
Summary: 1 added, 1 removed, 1 changed, 1 unchanged
```

The actual row separator is a tab; see `demo/expected.txt` for the exact result. The demo hashes are computed from synthetic content strings; no artifact files are required.

## Input and output

- The first row must be `path<TAB>sha256`; each subsequent row contains one artifact path and exactly 64 hexadecimal digits. Use UTF-8, LF or CRLF. A header-only manifest is valid.
- Use relative, slash-separated paths. Each segment may contain ASCII letters, digits, dots, underscores or hyphens; empty segments and `.`/`..` are rejected. Paths are case-sensitive; digest hex is case-insensitive.
- Repeating a path within one manifest is an error, even if its digest is identical. Invalid input is reported on stderr with a filename and line number where applicable. Normal output is not written until both inputs are parsed.
- A successful comparison exits 0 by default. To signal a difference in a script, place `--check` before the two manifest names: drift exits 1 and identical manifests exit 0. Usage, I/O and malformed input exit 2 in either mode.
- This is a small, bespoke TSV format, not a Vite manifest, SBOM, artifact verifier, or provenance attestation. The CLI trusts the recorded digests; it does not open artifact paths, read a build directory, or infer renames or release intent. It reads both manifest files into memory.

Engineering choice: TypeScript names the input and result shapes; Node runs the same source through the CLI and the built-in test runner without a separate build step. The manifest format intentionally keeps the comparison independent of any bundler.

Interview prompt: If a file moves but retains its digest, should the report call it a rename? This tool reports the old path removed and the new path added. A shared hash is insufficient to identify a unique source when multiple paths have the same content.

References: [Node.js TypeScript runtime](https://nodejs.org/download/release/latest-v24.x/docs/api/typescript.html), [Vite build manifests as broader context](https://vite.dev/guide/backend-integration.html).

[GitHub Actions also records a SHA-256 digest for uploaded workflow artifacts](https://docs.github.com/en/actions/how-tos/writing-workflows/choosing-what-your-workflow-does/storing-and-sharing-data-from-a-workflow#validating-artifacts). That is an integrity check for an uploaded artifact; this local report compares per-path records from two manifests and does not verify a download.

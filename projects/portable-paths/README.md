# Portable Paths

A dependency-free Rust CLI that reviews an explicit list of file paths before a directory is shared between development environments. It finds ASCII case-spelling conflicts in the same path hierarchy, selected Windows naming issues, and file/directory conflicts, without opening any listed file.

## Run

From this directory, with a working Rust toolchain:

```sh
cargo test --locked --offline
cargo run --quiet --locked --offline -- demo/files.txt
```

The example intentionally returns exit code 1:

```text
7 FILES | 3 FINDINGS
CASE        assets/logo.svg    assets/Logo.svg | assets/logo.svg
CASE        docs               Docs | docs
RESERVED    exports/NUL.txt    device-name component "NUL.txt"
```

The actual CLI separates diagnostic columns with tabs. The two `summary.csv` files in different directories are distinct. The `Docs` and `docs` spellings are reported even though their child filenames differ.

## Input and output contract

Provide a UTF-8 text file containing one nonempty relative file path per line, using forward slashes as separators and printable ASCII only. LF and CRLF line endings are supported. Spaces are literal, not trimmed. A trailing newline is fine; a blank line is malformed. The list describes files only, and the preceding components of each path describe implied directories.

- **CASE**: distinct component spellings map to the same full ASCII-lowercased prefix. If descendants only repeat an ancestor's spelling difference, the ancestor alone is reported.
- **RESERVED**: an ASCII component's portion before its first dot matches a selected reserved Windows device name, case-insensitively: CON, PRN, AUX, NUL, COM1–COM9 or LPT1–LPT9.
- **TRAILING**: a component ends with a space or period.
- **CHARACTER**: a component contains a double quote or any of the characters `<>|?*`.
- **FILE-DIR**: a listed file is also an implied directory after ASCII folding.

Repeated exact paths, empty input, dot segments, empty components, backslashes, colons, non-ASCII and non-printable characters are malformed input. They produce an error, not a partial report. Findings are sorted by kind, key and detail rather than by input order.

Exit codes:
- **0**: the input parsed and no modeled issues were found.
- **1**: one or more modeled issues were found.
- **2**: unreadable, malformed or missing manifest / invalid invocation.

## Limits

This is a manifest-level experiment, not a Windows compatibility certificate, archive extractor, filesystem scanner, or security check. It never writes to the filesystem or opens a path from the list; it only reads the specified manifest. ASCII-only comparison is deliberate and does not model Unicode case folding/normalization, filesystem-specific aliases, length limits, symbolic links, volume namespaces, or creation behavior. It also excludes Windows device-name variants containing superscript digits by rejecting non-ASCII manifests. A clean report does not guarantee portability.

The selected naming rules are informed by [Microsoft's file and path naming documentation](https://learn.microsoft.com/en-us/windows/win32/fileio/naming-a-file). The file-list format and reporting policy are this project's own restricted model. No native Windows test was run.

## Why Rust?

The input grammar stays explicit, the standard-library ordered collections give stable diagnostics, and each validated prefix has a typed record. There are no external crates.

The image in `media/demo.jpg` is a result graphic generated from actual CLI output for the synthetic demo, not a screenshot of a native Windows filesystem.

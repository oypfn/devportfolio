# Bounded Report Reader

A local Python CLI that inspects synthetic test-result JSON Lines files without loading the complete file into a list. A byte limit applies to each physical record. A late invalid record prevents a misleading partial summary.

![Three CLI outcomes: 64-byte record accepted, 65-byte record and malformed JSON rejected on line 2, no report on either failure](media/demo.jpg)

## Run

Python 3.12; standard library only. From this directory:

```sh
python -B reader.py demo/accepted.jsonl
python -B reader.py demo/oversized.jsonl
python -B reader.py demo/invalid.jsonl
python -B -m unittest -v
```

The first command exits 0 and prints:

```json
{"records":3,"pass":1,"fail":1,"skip":1,"largest_bytes":64}
```

The other two exit 2, leave stdout empty and write a reason to stderr: line 2 exceeds 64 bytes or contains malformed JSON. No raw record contents are echoed.

## Record contract

* A UTF-8 JSON object per physical line, with a `status` of `pass`, `fail` or `skip`. Additional fields are ignored. Duplicate object keys and non-JSON constants (e.g. NaN) are rejected. This isn't a general schema validator.
* Default maximum 64 bytes; set `--max-bytes` to an integer from 1 to 1,048,576. The limit excludes a trailing LF only; CR in CRLF counts as one byte. Spaces count too; this is a byte policy, not a character limit. A final unterminated record is accepted. Blank lines are invalid. Empty files have zero records.
* For blocking binary streams, `readline(limit + 1)` yields enough lookahead to distinguish an exact-limit record followed by LF from an over-limit record. Reject before JSON parsing if the payload exceeds the limit. Accumulate only aggregate counts, then emit the report at EOF. File/read errors reject rather than emit a partial aggregate.

The read limit bounds the returned line, not all process memory or underlying buffer reads; parsing a line can allocate more memory and there is no throughput/security guarantee. The CLI does not change inputs. Output proof is a custom graphic derived from actual CLI runs, not a browser screenshot. Uses synthetic fixtures only.

References: [Python binary stream readline](https://docs.python.org/3.12/library/io.html#io.IOBase.readline) and [JSON decoder hooks](https://docs.python.org/3.12/library/json.html#json.loads).

Interview discussion: Why check the extra byte rather than truncating at the maximum? An exact-limit record is legitimate, but a truncated longer record must be rejected instead of mistaken for a complete one.

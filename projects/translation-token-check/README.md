# Translation Token Check

A dependency-free Node.js CLI for reviewing placeholder changes in a pair of small locale catalogs. It allows translators to move named variables around a sentence, but reports renamed, missing or additional occurrences. It also distinguishes a missing key from a key that exists but has no tokens.

![Results from the synthetic English and Spanish catalogs](media/demo.jpg)

## Run it

Use Node.js 20 or newer. From this directory:

```sh
node check.mjs fixtures/en.json fixtures/es.json
node check.mjs fixtures/en.json fixtures/es.json --json
node --test test_check.mjs
```

The example intentionally returns **1**. Five keys in each file produce **two matches and four issue rows**. In `inbox.summary`, `{{name}}` and `{{count}}` move without a warning. In `files.selected`, the target loses the second occurrence of `{{count}}`. In `receipt.total`, `{{currency}}` becoming `{{moneda}}` produces both a missing name and an extra one.

## Input and output

- Pass two UTF-8 JSON files, each a flat object with string values. Dots in keys are literal.
- The grammar is `{{name}}`, with optional spaces or tabs just inside the braces. A name begins with an ASCII letter or underscore and then uses ASCII letters, digits or underscores. Matching is case-sensitive. Unmatched double braces or unsupported placeholder forms are input errors.
- The source is the expected contract. The report sorts keys and token names, and compares counts independently of order. An issue row may have more than one token difference. Empty string values are permitted.
- Exit **0** means no differences; **1** means catalog differences; **2** means invalid input or usage. Use `--json` for line-independent processing instead of scraping the text output.
- Node’s JSON parser is used as-is: duplicate JSON keys are not audited, and the final parsed value is what gets compared. This is not a Mustache, ICU, plural-rule or full i18next validator. It has no template escaping semantics beyond decoding JSON. It does not evaluate templates, decide whether repeated tokens are linguistically necessary, or judge translation quality. Treat a difference as a review signal; intentional wording differences may warrant an explicit exception in a wider workflow.

Why tolerate reordering? See [W3C’s Working with Composite Messages](https://www.w3.org/International/articles/composite-messages/) for the language-order constraint.

The double-brace notation is familiar from [i18next interpolation](https://www.i18next.com/translation-function/interpolation), but the local grammar above is much narrower.

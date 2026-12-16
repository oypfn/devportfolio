# Asset Echo

Before releasing a static bundle, check which files repeat the same content under different paths. The report groups regular files by byte count and streaming SHA-256 digest; it does not group files by size alone.

```sh
node echo.mjs demo
node --test echo.test.mjs
```

Node.js 22+ recommended. The sample has four files: three 32-byte copies and one different 32-byte file. Keeping one of each fingerprint would leave 64 repeated logical bytes in this sample. That is not a prediction of compressed size, storage usage or HTTP bandwidth.

Read-only, no dependencies or uploads. Review results; paths can be intentionally different despite equal content. Use a stable, trusted build folder rather than one being modified as the tool runs. Direct symlink roots or symlink entries are rejected; this is not a sandbox or security scanner. Like other digest-based comparisons it assumes no SHA-256 collisions.

![Actual report from the four-file sample](media/demo.jpg)

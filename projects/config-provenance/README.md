# Config Provenance

A kiosk unexpectedly shows 24 items after the store configured 48. A local Python preflight explains the final value and the setting layer that decided it.

```sh
python3 provenance.py display.json
python3 provenance.py rejected.json
python3 -m unittest -v
```

Layers apply in the order written. An absent key inherits the previous result; explicit JSON null resets to the original default; false and zero remain valid overrides for Boolean and integer settings respectively. The report names the deciding layer even when it resets a value. Duplicate JSON keys, unknown settings and mismatched types reject the entire report (exit 2, no partial stdout). The fixture uses synthetic display settings, no secrets. This is a flat contract, not a deep-merge configuration parser.

![Actual Config Provenance output](media/demo.jpg)

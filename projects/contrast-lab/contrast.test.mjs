import { test } from "node:test";
import assert from "node:assert/strict";
import { bestTextColor, contrastRatio, normalizeHex, textChecks } from "./contrast.mjs";

test("normalizes short and long opaque colors and rejects other formats", () => {
  assert.equal(normalizeHex(" #a8f "), "#AA88FF");
  assert.equal(normalizeHex("f0f0f0"), "#F0F0F0");
  for (const value of ["", "#11223344", "#xyz", "rgb(10 10 10)"]) {
    assert.equal(normalizeHex(value), null);
  }
  assert.throws(() => contrastRatio("red", "#FFF"), TypeError);
});

test("ratio extremes and symmetry", () => {
  assert.equal(contrastRatio("#000", "#FFF"), 21);
  assert.equal(contrastRatio("#CCC", "#CCC"), 1);
  assert.equal(contrastRatio("#123456", "#FCF1E0"), contrastRatio("#FCF1E0", "#123456"));
});

test("assesses thresholds without rounding a failing ratio upward", () => {
  assert.deepEqual(textChecks(4.49999).map(({ passes }) => passes), [false, true, false, false]);
  assert.deepEqual(textChecks(4.5).map(({ passes }) => passes), [true, true, false, true]);
  assert.deepEqual(textChecks(7).map(({ passes }) => passes), [true, true, true, true]);
  assert.equal(textChecks(contrastRatio("#777", "#FFF"))[0].passes, false);
  assert.equal(textChecks(contrastRatio("#767676", "#FFF"))[0].passes, true);
});

test("recommends whichever of black or white offers more contrast", () => {
  assert.equal(bestTextColor("#063833"), "#FFFFFF");
  assert.equal(bestTextColor("#F2E9D9"), "#000000");
});

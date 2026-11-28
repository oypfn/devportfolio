export function normalizeHex(value) {
  const hex = value.trim().replace(/^#/, "");
  if (/^[\da-f]{3}$/i.test(hex)) {
    return "#" + [...hex].map((digit) => digit.repeat(2)).join("").toUpperCase();
  }
  if (/^[\da-f]{6}$/i.test(hex)) return "#" + hex.toUpperCase();
  return null;
}

function luminance(value) {
  const hex = normalizeHex(value);
  if (hex === null) throw new TypeError("Expected a 3- or 6-digit hexadecimal color");
  const channels = [1, 3, 5].map((index) => {
    const srgb = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrastRatio(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function textChecks(ratio) {
  return [
    { level: "AA", size: "Normal", minimum: 4.5 },
    { level: "AA", size: "Grande", minimum: 3 },
    { level: "AAA", size: "Normal", minimum: 7 },
    { level: "AAA", size: "Grande", minimum: 4.5 },
  ].map((check) => ({ ...check, passes: ratio >= check.minimum }));
}

export function bestTextColor(background) {
  const black = contrastRatio("#000", background);
  const white = contrastRatio("#FFF", background);
  return black >= white ? "#000000" : "#FFFFFF";
}

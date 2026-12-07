const encoder = new TextEncoder();
const segmenter = new Intl.Segmenter('es', {granularity: 'grapheme'});
export const bytes = text => encoder.encode(text).length;
export function measure(text, limit, normalize = false) {
  if (typeof text !== 'string') throw new TypeError('Se esperaba texto');
  if (!Number.isSafeInteger(limit) || limit < 0 || limit > 100000) throw new RangeError('El límite debe ser entero entre 0 y 100 000');
  const source = normalize ? text.normalize('NFC') : text;
  const total = bytes(source);
  const graphemes = [];
  let used = 0, end = 0, blocked = false;
  for (const {segment, index} of segmenter.segment(source)) {
    const size = bytes(segment);
    const fits = !blocked && used + size <= limit;
    if (fits) {
      used += size;
      end = index + segment.length;
    } else {
      blocked = true;
    }
    graphemes.push({segment, size, fits});
  }
  return {source, total, used, limit, graphemes, prefix: source.slice(0, end),
    remaining: Math.max(0, limit - used), excess: Math.max(0, total - limit)};
}

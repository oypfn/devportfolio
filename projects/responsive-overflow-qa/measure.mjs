export const WIDTHS = Object.freeze([320, 390, 768]);
export const MODES = Object.freeze(['before', 'after']);

export function excess(content, available) {
  if (!Number.isFinite(content) || !Number.isFinite(available) || available <= 0) throw new RangeError('Dimensiones inválidas');
  return Math.max(0, Math.ceil(content - available));
}

export function escapingCandidates(probes, viewport) {
  return probes
    .filter(probe => !probe.local)
    .map(({name, left, right}) => ({
      name, left: Math.max(0, Math.ceil(-left)), right: Math.max(0, Math.ceil(right - viewport))
    }))
    .filter(({left, right}) => left > 0 || right > 0)
    .sort((a, b) => b.left + b.right - a.left - a.right || a.name.localeCompare(b.name));
}

export function classify({width, viewport, frameWidth = viewport, documentWidth, tableWidth, tableViewport, probes}) {
  if (frameWidth !== width) throw new RangeError('La ventana de prueba no tiene el ancho esperado');
  const pageOverflow = excess(documentWidth, viewport);
  const localOverflow = excess(tableWidth, tableViewport);
  return { frameWidth, viewport, documentWidth, pageOverflow, table: { width: tableWidth, viewport: tableViewport, localOverflow },
    candidates: pageOverflow > 0 ? escapingCandidates(probes, viewport) : [] };
}

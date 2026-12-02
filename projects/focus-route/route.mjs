const NAMES = Object.freeze({ contact: 'Contacto', shipping: 'Envío', review: 'Revisar pedido', confirm: 'Confirmar' });
export const EXPECTED = Object.freeze(['contact', 'shipping', 'review', 'confirm']);
export const itemName = id => NAMES[id] ?? id;
export const routeNames = route => route.map(itemName).join(' → ');

export function compareRoute(route, expected = EXPECTED) {
  return route.flatMap((id, index) => {
    const expectedIndex = expected.indexOf(id);
    return expectedIndex === index ? [] : [{ id, actual: index + 1, expected: expectedIndex < 0 ? null : expectedIndex + 1 }];
  });
}

export function stepIndex(index, delta, length) {
  if (length <= 0) return -1;
  return Math.max(0, Math.min(index + delta, length - 1));
}

export function createReport(before, after) {
  const visual = routeNames(EXPECTED);
  const changes = compareRoute(before).map(row => '- ' + itemName(row.id) + ': Tab ' + row.actual + '; posición visual ' + row.expected + '.');
  return [
    'Focus Route · Confirmación de un pedido',
    '',
    'Orden visual: ' + visual,
    'Orden con Tab (antes): ' + routeNames(before),
    'Orden con Tab (después): ' + routeNames(after),
    '',
    'Controles fuera de su posición visual en este ejemplo:',
    ...(changes.length > 0 ? changes : ['- Ninguno.']),
    '',
    'Corrección: ordenar el HTML según la secuencia del formulario (Envío antes de Revisar pedido).',
    'Verificación manual: repetir con Tab y Mayús + Tab, con el foco visible y sin bloquear la salida.',
    'Referencia: https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html',
    '',
    'Este informe describe solo el caso de demostración. No es una auditoría de accesibilidad.'
  ].join('\n');
}

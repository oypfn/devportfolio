import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditImage, cases } from '../audit.mjs';

const review = (overrides = {}) => auditImage({ intent: 'informativa', alt: 'Martes a sábado.', link: false, ...overrides });
const ids = result => result.findings.map(item => item.id);

test('el ejemplo inicial tiene dos casos con error, dos con aviso y uno limpio', () => {
  const count = { error: 0, aviso: 0, bien: 0 };
  for (const entry of cases) {
    const { findings } = auditImage(entry);
    count[findings.some(item => item.severity === 'error') ? 'error' : findings[0].severity]++;
  }
  assert.deepEqual(count, { error: 2, aviso: 2, bien: 1 });
});
test('distingue un atributo ausente de un atributo deliberadamente vacío', () => {
  assert.deepEqual(ids(review({ intent: 'decorativa', alt: null })), ['falta-alt']);
  assert.deepEqual(ids(review({ intent: 'decorativa', alt: '' })), ['sin-hallazgos']);
});
test('señala alt vacío en imagen con información no repetida', () => {
  assert.deepEqual(ids(review({ alt: '' })), ['alt-vacio']);
});
test('alt con espacios no cuenta como descripción', () => {
  assert.deepEqual(ids(review({ alt: '   ' })), ['alt-vacio', 'solo-espacios']);
  assert.deepEqual(ids(review({ alt: ' ', intent: 'decorativa' })), ['solo-espacios']);
});
test('un enlace de solo imagen necesita un nombre', () => {
  const result = review({ intent: 'funcional', link: true, alt: '' });
  assert.equal(result.linkName, '');
  assert.deepEqual(ids(result), ['enlace-sin-texto']);
});
test('el alt de una imagen funcional puede proporcionar el nombre', () => {
  const result = review({ intent: 'funcional', link: true, alt: '  Abrir la reserva ' });
  assert.equal(result.linkName, 'Abrir la reserva');
  assert.deepEqual(ids(result), ['sin-hallazgos']);
});
test('un icono decorativo con alt vacío no compite con texto visible', () => {
  const result = review({ intent: 'decorativa', link: true, alt: '', text: ' Ver programa ' });
  assert.equal(result.linkName, 'Ver programa');
  assert.deepEqual(ids(result), ['sin-hallazgos']);
});
test('aria-label no vacío sustituye a ambos componentes del nombre de enlace', () => {
  const result = review({ intent: 'funcional', link: true, alt: 'Abrir la reserva', text: 'Ver fechas', label: ' Reservar plaza ' });
  assert.equal(result.linkName, 'Reservar plaza');
  assert.deepEqual(ids(result), ['alt-ignorado']);
});
test('aria-label con espacios no desplaza al texto visible', () => {
  assert.equal(review({ intent: 'decorativa', link: true, alt: '', text: 'Cita previa', label: '  ' }).linkName, 'Cita previa');
});
test('revisa si el alt repite exactamente el texto visible salvo mayúsculas y espacios', () => {
  const result = review({ intent: 'funcional', link: true, alt: 'Abrir la reserva', text: ' ABRIR  LA RESERVA ' });
  assert.deepEqual(ids(result), ['alt-repetido']);
  assert.equal(result.linkName, 'Abrir la reserva ABRIR  LA RESERVA');
});
test('advierte sobre nombres de archivo y palabras genéricas, no sobre frases descriptivas', () => {
  for (const alt of ['mapa.webp', 'ICONO.', 'foto', 'archivo.SVG']) assert.deepEqual(ids(review({ alt })), ['alt-generico']);
  assert.deepEqual(ids(review({ alt: 'Plano con acceso principal por la calle Norte' })), ['sin-hallazgos']);
});
test('un adorno no debería añadir texto y un enlace sin alt sigue siendo revisable', () => {
  assert.deepEqual(ids(review({ intent: 'decorativa', alt: 'Onda' })), ['decorativo-con-alt']);
  assert.deepEqual(ids(review({ intent: 'funcional', link: true, alt: null })), ['falta-alt','enlace-sin-texto']);
});
test('ignora campos de enlace si la imagen no es un enlace', () => {
  const result = review({ text: 'No forma parte de un enlace', label: 'Tampoco' });
  assert.equal(result.linkName, null);
  assert.deepEqual(ids(result), ['sin-hallazgos']);
});
test('rechaza intenciones, tipos de alt y tipos de enlace no admitidos', () => {
  assert.throws(() => review({ intent: 'desconocida' }), TypeError);
  assert.throws(() => review({ alt: 2 }), TypeError);
  assert.throws(() => review({ link: 'no' }), TypeError);
});

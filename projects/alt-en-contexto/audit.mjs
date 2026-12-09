export const cases = [
  { id: 'horario', title: 'Horario en una imagen', intent: 'informativa', art: 'calendar', alt: null, link: false, text: '', label: '', clue: 'El horario no está repetido debajo de la imagen.' },
  { id: 'mapa', title: 'Plano con acceso principal', intent: 'informativa', art: 'map', alt: 'plano-final.png', link: false, text: '', label: '', clue: 'La imagen muestra que la entrada está en la calle Norte.' },
  { id: 'reserva', title: 'Icono que abre la reserva', intent: 'funcional', art: 'ticket', alt: '', link: true, text: '', label: '', clue: 'El icono es el único contenido visible del enlace.' },
  { id: 'adorno', title: 'Onda de separación', intent: 'decorativa', art: 'wave', alt: 'Borde ondulado', link: false, text: '', label: '', clue: 'La onda no aporta contenido ni funciona como control.' },
  { id: 'pdf', title: 'Icono al lado de «Ver programa»', intent: 'decorativa', art: 'file', alt: '', link: true, text: 'Ver programa', label: '', clue: 'El texto del enlace ya indica su finalidad.' },
];

const statuses = new Map([
  ['falta-alt', ['error', 'Falta el atributo alt']],
  ['enlace-sin-texto', ['error', 'El enlace no tiene nombre en la maqueta']],
  ['alt-vacio', ['error', 'La imagen informativa no tiene descripción']],
  ['solo-espacios', ['aviso', 'Usa alt="" en lugar de espacios']],
  ['decorativo-con-alt', ['aviso', 'El adorno añade texto innecesario']],
  ['alt-generico', ['aviso', 'El texto no describe el contenido']],
  ['alt-repetido', ['aviso', 'La imagen repite el texto del enlace']],
  ['alt-ignorado', ['aviso', 'aria-label sustituye la descripción del enlace']],
  ['sin-hallazgos', ['bien', 'Sin hallazgos en esta revisión']],
]);
const acceptedIntents = new Set(['informativa', 'decorativa', 'funcional']);
const generic = /^(?:imagen|icono|foto|gr[aá]fico|dibujo|img|fotograf[ií]a|picture|image|photo|icon)[.!]?$/iu;
const filename = /^\S+\.(?:png|jpe?g|gif|webp|svg|avif)$/iu;
const normal = (value) => value.trim().replace(/\s+/gu, ' ').toLocaleLowerCase('es');

export function auditImage({ intent, alt, link, text = '', label = '' }) {
  if (!acceptedIntents.has(intent)) throw new TypeError('Intención de imagen no válida');
  if (alt !== null && typeof alt !== 'string') throw new TypeError('alt debe ser texto o null');
  if (typeof link !== 'boolean' || typeof text !== 'string' || typeof label !== 'string') {
    throw new TypeError('Datos de enlace no válidos');
  }

  const description = alt?.trim() || '';
  const visible = text.trim();
  const override = label.trim();
  // En esta maqueta simple, no se intenta implementar el algoritmo accesible completo.
  const linkName = link ? (override || [description, visible].filter(Boolean).join(' ')) : null;
  const ids = [];
  if (alt === null) ids.push('falta-alt');
  if (link && !linkName) ids.push('enlace-sin-texto');
  if (alt !== null) {
    if (intent === 'informativa' && !description) ids.push('alt-vacio');
    if (intent === 'decorativa' && description) ids.push('decorativo-con-alt');
    if (!description && alt.length) ids.push('solo-espacios');
    if (intent !== 'decorativa' && (generic.test(description) || filename.test(description))) ids.push('alt-generico');
    if (link && description && visible && normal(description) === normal(visible)) ids.push('alt-repetido');
    if (link && override && description && intent !== 'decorativa' && normal(description) !== normal(override)) {
      ids.push('alt-ignorado');
    }
  }
  if (!ids.length) ids.push('sin-hallazgos');
  return {
    linkName,
    findings: ids.map(id => {
      const [severity, message] = statuses.get(id);
      return { id, severity, message };
    }),
  };
}

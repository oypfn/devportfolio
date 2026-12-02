// SQL equality model for the scalar keys in our fixtures; not a query interpreter.
const table = (name, field, items) => ({
  name, field, rows: items.map(([id, label, key]) => ({ id, label, key }))
});

export const fixtures = {
  comercio: {
    left: table('clientes','cliente_id',[
      ['A1','Ana Ríos','C01'], ['A2','Bilal Amrani','C02'], ['A3','Celia Martín','C03'],
      ['A4','Dani Soler','C04'], ['A5','Eva Costa',null]
    ]),
    right: table('pedidos','cliente_id',[
      ['B1','Pedido 1042','C01'], ['B2','Pedido 1043','C01'], ['B3','Pedido 1044','C02'],
      ['B4','Pedido 1045','C99'], ['B5','Pedido 1046',null]
    ])
  },
  taller: {
    left: table('inscripciones','taller_id',[
      ['A1','Aitana','T01'], ['A2','Amir','T01'], ['A3','Marta','T02'], ['A4','Joana',null]
    ]),
    right: table('sesiones','taller_id',[
      ['B1','T01 · Mañana','T01'], ['B2','T01 · Tarde','T01'], ['B3','T03 · Mañana','T03'], ['B4','Por asignar',null]
    ])
  }
};

export const joinNames = {inner:'INNER JOIN',left:'LEFT JOIN',right:'RIGHT JOIN',full:'FULL OUTER JOIN'};
export const notes = {
  inner: 'Conserva únicamente las parejas que cumplen la condición.',
  left: 'Conserva todas las filas de A. Si no tienen pareja, el lado B queda en NULL.',
  right: 'Conserva todas las filas de B. Si no tienen pareja, el lado A queda en NULL.',
  full: 'Conserva las parejas y también las filas sin pareja de ambos lados.'
};

export function model(fixture, mode) {
  if (!Object.hasOwn(joinNames, mode)) throw new TypeError('Tipo de JOIN desconocido');
  const leftRows = fixture.left.rows;
  const rightRows = fixture.right.rows;
  const pairs = [];
  const leftMatches = new Map(leftRows.map(row => [row.id, 0]));
  const rightMatches = new Map(rightRows.map(row => [row.id, 0]));
  for (const a of leftRows) {
    for (const b of rightRows) {
      if (a.key == null || b.key == null || a.key !== b.key) continue;
      pairs.push({ a, b, kind:'pair' });
      leftMatches.set(a.id, leftMatches.get(a.id) + 1);
      rightMatches.set(b.id, rightMatches.get(b.id) + 1);
    }
  }
  const leftOnly = leftRows.filter(a => !leftMatches.get(a.id)).map(a => ({ a, b:null, kind:'left' }));
  const rightOnly = rightRows.filter(b => !rightMatches.get(b.id)).map(b => ({ a:null, b, kind:'right' }));
  const keptLeft = mode === 'left' || mode === 'full' ? leftOnly : [];
  const keptRight = mode === 'right' || mode === 'full' ? rightOnly : [];
  return { pairs, leftMatches, rightMatches, keptLeft, keptRight, rows: [...pairs, ...keptLeft, ...keptRight] };
}

export function selectedRows(rows, selection) {
  return selection ? rows.filter(row => row[selection.side]?.id === selection.id) : rows;
}

export function sql(fixture, mode) {
  if (!Object.hasOwn(joinNames, mode)) throw new TypeError('Tipo de JOIN desconocido');
  const {left:a, right:b} = fixture;
  return `SELECT a.nombre AS fila_a, b.nombre AS fila_b,
       a.${a.field} AS clave_a, b.${b.field} AS clave_b
FROM ${a.name} AS a
${joinNames[mode]} ${b.name} AS b
  ON a.${a.field} = b.${b.field};`;
}

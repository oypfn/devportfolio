import { simularDevolucion } from './devoluciones.mjs';

const lineas = [
  { id: 'L-01', sku: 'BOT-500', etiqueta: 'Botella · pack inicial', compradas: 3, devueltas: 2 },
  { id: 'L-02', sku: 'BOT-500', etiqueta: 'Botella · compra adicional', compradas: 4, devueltas: 0 },
  { id: 'L-03', sku: 'TAP-001', etiqueta: 'Tapón de recambio', compradas: 2, devueltas: 0 }
];
const form = document.querySelector('#formulario');
const detalle = document.querySelector('#lineas');
const resultado = document.querySelector('#resultado');
const entradas = document.querySelector('#entradas');
const alternar = document.querySelector('#alternar');

function nodo(etiqueta, texto, clase) {
  const elemento = document.createElement(etiqueta);
  if (texto) elemento.textContent = texto;
  if (clase) elemento.className = clase;
  return elemento;
}
for (const { id, sku, etiqueta } of lineas) {
  const label = nodo('label', null, 'campo');
  label.htmlFor = id;
  label.append(nodo('span', id), nodo('small', sku));
  const input = nodo('input');
  input.id = id;
  input.name = id;
  input.type = 'number';
  input.min = 0;
  input.step = 1;
  input.required = true;
  input.setAttribute('aria-describedby', 'ayuda');
  label.append(input);
  entradas.append(label);
}
const modelo = m => form.elements.namedItem(m);
let valido = false;
function cargar(reducido) {
  for (const [i, linea] of lineas.entries()) {
    modelo(linea.id).value = String(i === 0 ? (reducido ? 1 : 2) : i === 1 ? 2 : 0);
  }
  alternar.textContent = reducido ? 'Cargar ejemplo con exceso' : 'Cargar ejemplo válido';
  pintar();
}
function mensaje(error) {
  switch(error.codigo) {
    case 'vacia': return 'Indica al menos una unidad para simular.';
    case 'linea': return 'Fila ' + error.fila + ': línea no reconocida.';
    case 'cantidad': return error.id + ': escribe un entero positivo dentro del rango admitido.';
    case 'saldo': return error.id + ': pides ' + error.solicitadas + ', pero quedan ' + error.saldo + '. El saldo de otra línea no se usa.';
  }
}
function pintar() {
  const peticiones = lineas.flatMap(({ id }) => {
    const unidades = modelo(id).valueAsNumber;
    return unidades === 0 ? [] : [{ id, unidades }];
  });
  const plan = simularDevolucion(lineas, peticiones);
  detalle.replaceChildren();
  for (const linea of plan.lineas) {
    const {id, sku, etiqueta, compradas, devueltas, restantes} = linea;
    const fila = nodo('article', null, 'linea');
    const producto = nodo('div');
    producto.append(nodo('strong', id + ' · ' + etiqueta), nodo('small', sku + ' · ' + compradas + ' compradas · ' + devueltas + ' ya devueltas'));
    fila.append(producto, nodo('span', restantes + ' disp.', 'pildora'));
    detalle.append(fila);
  }
  const unidades = plan.lineas.reduce((suma, linea) => suma + linea.asignadas, 0);
  resultado.classList.toggle('ok', plan.aceptada);
  resultado.replaceChildren(
    nodo('h2', plan.aceptada ? 'Lote válido' : 'Lote bloqueado'),
    nodo('p', plan.aceptada ? unidades + ' unidades asignadas en esta simulación.' : 'No se asignó ninguna unidad.')
  );
  if (plan.errores.length) {
    const lista = nodo('ul');
    for (const error of plan.errores) lista.append(nodo('li', mensaje(error)));
    resultado.append(lista);
  } else {
    const lista = nodo('ul');
    for (const linea of plan.lineas.filter(linea => linea.asignadas)) {
      lista.append(nodo('li', linea.id + ': ' + linea.asignadas + ' asignadas, ' + linea.restantes + ' disponibles.'));
    }
    resultado.append(lista);
  }
}
alternar.addEventListener('click', () => { valido = !valido; cargar(valido); });
form.addEventListener('submit', evento => { evento.preventDefault(); pintar(); });
cargar(valido);

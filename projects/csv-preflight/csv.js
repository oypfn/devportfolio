/* Pure CSV parser and inventory schema checks; no DOM or network. */
'use strict';
(function () {
  function parse(input, delimiter) {
    if (![',', ';', '\t'].includes(delimiter)) throw new TypeError('Separador no admitido.');
    const text = input.replace(/^\uFEFF/, '');
    const records = [];
    let line = 1, start = 1, cells = [], field = '', state = 'start';
    function finishField() { cells.push(field); field = ''; state = 'start'; }
    function finishRow() {
      finishField();
      if (cells.length > 1 || cells[0].trim() !== '') records.push({ line: start, cells });
      cells = [];
    }
    function fail(message) { throw Object.assign(new Error(message), { line }); }
    for (let i = 0; i < text.length; i++) {
      let c = text[i];
      if (c === '\r' || c === '\n') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        if (state === 'quoted') field += '\n';
        else { finishRow(); start = line + 1; }
        line++;
      } else if (state === 'quoted') {
        if (c !== '"') field += c;
        else if (text[i + 1] === '"') { field += '"'; i++; }
        else state = 'closed';
      } else if (c === delimiter) {
        finishField();
      } else if (state === 'closed') {
        fail('Hay texto después de cerrar las comillas.');
      } else if (c === '"' && state === 'start') {
        state = 'quoted';
      } else if (c === '"') {
        fail('Hay comillas dentro de un campo sin entrecomillar.');
      } else {
        state = 'bare'; field += c;
      }
    }
    if (state === 'quoted') fail('Hay un campo con comillas sin cerrar.');
    finishRow();
    return records;
  }

  function detect(text) {
    // Count separators only in the first nonblank logical record.
    const candidates = [',', ';', '\t'];
    const counts = [0, 0, 0];
    let quotes = false, nonblank = false;
    for (const c of text.replace(/^\uFEFF/, '')) {
      if (c === '"') { quotes = !quotes; nonblank = true; }
      else if (!quotes) {
        if (c === '\r' || c === '\n') { if (nonblank) break; continue; }
        const i = candidates.indexOf(c);
        if (i !== -1) { counts[i]++; nonblank = true; }
        if (c.trim()) nonblank = true;
      }
    }
    return candidates[counts.indexOf(Math.max(...counts))];
  }

  function validate(text) {
    const delimiter = detect(text);
    const result = { delimiter, rows: 0, invalidRows: 0, issues: [] };
    const add = (line, code, message) => result.issues.push({ line, code, message });
    let records;
    try { records = parse(text, delimiter); }
    catch (error) { add(error.line ?? 1, 'syntax', error.message); return result; }
    const [header, ...data] = records;
    result.rows = data.length;
    if (!header) { add(1, 'empty', 'El archivo no tiene cabecera.'); return result; }
    const names = header.cells.map(c => c.trim().toLowerCase());
    const required = ['sku', 'name', 'quantity'];
    const missing = required.filter(key => !names.includes(key));
    if (missing.length) add(header.line, 'header', 'Faltan columnas: ' + missing.join(', ') + '.');
    if (names.some(n => !n) || new Set(names).size !== names.length)
      add(header.line, 'header', 'Hay nombres de columna vacíos o repetidos.');
    if (result.issues.length) return result;
    if (!data.length) { add(header.line, 'no-data', 'El archivo no contiene filas de inventario.'); return result; }
    const [skuIndex, nameIndex, quantityIndex] = required.map(key => names.indexOf(key));
    const firstSku = new Map(), invalid = new Set();
    const issue = (line, code, message) => { invalid.add(line); add(line, code, message); };
    for (const { line, cells } of data) {
      if (cells.length !== names.length) {
        issue(line, 'width', 'Número de columnas incorrecto.'); continue;
      }
      const sku = cells[skuIndex].trim().toUpperCase();
      if (!sku) issue(line, 'missing-sku', 'Falta el SKU.');
      else if (firstSku.has(sku)) issue(line, 'duplicate', 'SKU repetido (primera aparición: línea ' + firstSku.get(sku) + ').');
      else firstSku.set(sku, line);
      if (!cells[nameIndex].trim()) issue(line, 'missing-name', 'Falta el nombre.');
      const qty = cells[quantityIndex].trim();
      if (!/^\d+$/.test(qty) || !Number.isSafeInteger(Number(qty))) issue(line, 'quantity', 'La cantidad debe ser un entero no negativo.');
    }
    result.invalidRows = invalid.size;
    return result;
  }

  const demo = 'sku;name;quantity\nBX-01;"Caja; pequeña";24\nBX-02;Caja mediana;12\nbx-01;Caja duplicada;5\nBX-04;Caja grande;-2\nBX-05;;8\nBX-06;Sobre acolchado;48\n';
  const api = { parse, detect, validate, demo };
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.CSVPreflight = Object.freeze(api);
})();

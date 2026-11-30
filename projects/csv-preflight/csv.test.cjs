const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {parse, detect, validate, demo} = require('./csv.js');
test('demo matches fixture and reports exact physical lines', () => {
  assert.equal(fs.readFileSync(__dirname + '/fixture.csv','utf8'), demo);
  const r = validate(demo);
  assert.equal(r.rows, 6);
  assert.equal(r.invalidRows, 3);
  assert.deepEqual(r.issues.map(i => [i.line,i.code]), [[4,'duplicate'],[5,'quantity'],[6,'missing-name']]);
});
test('tab separators, BOM, blank lines, multiline and escaped quotes', () => {
  const s = '\ufeff\r\nsku\tname\tquantity\r\nA\t"Caja ""L""\r\nreforzada"\t0\r\nB\t\t2';
  assert.equal(detect(s),'\t');
  assert.equal(parse(s,'\t')[1].cells[1],'Caja "L"\nreforzada');
  assert.equal(validate(s).issues[0].line,5);
});
test('quoted extra header does not confuse delimiter detection', () => {
  assert.equal(validate('sku;name;quantity;"x,x,x,x"\na;b;3;extra').issues.length,0);
});
test('missing, duplicate and empty header names', () => {
  assert.deepEqual(validate('sku,sku,\na,b,1').issues.map(x=>x.code),['header','header']);
});
test('unterminated quotes report their physical error line', () => {
  const r = validate('sku,name,quantity\r\nA,"bad\r\nnewline');
  assert.equal(r.issues[0].line,3);
  assert.equal(r.issues[0].code,'syntax');
});
test('rejects trailing text after a quoted field', () => {
  assert.equal(validate('sku,name,quantity\nA,"item"x,1').issues[0].code,'syntax');
});
test('validates missing values, width and safe integer boundary', () => {
  const r = validate('sku,name,quantity\n,,9007199254740992\nB,name\nC,name,9007199254740991');
  assert.equal(r.invalidRows,2);
  assert.deepEqual(r.issues.map(x=>x.code),['missing-sku','missing-name','quantity','width']);
});
test('empty and header-only files are distinct failures', () => {
  assert.equal(validate('\n\r\n').issues[0].code,'empty');
  assert.equal(validate('sku,name,quantity').issues[0].code,'no-data');
});
test('SKU matching ignores case and outer whitespace; header order is flexible', () => {
  const r = validate('name,quantity,sku\nCaja,3, AbC \nCaja,4,abc');
  assert.equal(r.issues[0].code,'duplicate');
  assert.match(r.issues[0].message,/línea 2/);
});

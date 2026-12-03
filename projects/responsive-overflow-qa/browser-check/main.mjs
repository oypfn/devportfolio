import { WIDTHS, MODES } from '../measure.mjs';
const runner = document.querySelector('.runner');
const info = document.querySelector('#status');
const report = document.querySelector('#report');
const checks = [];
const fixtures = {};
const require = (condition, name) => {
  checks.push({name, passed:!!condition});
  if (!condition) throw Error(name);
};
const pause = delay => new Promise(resolve => setTimeout(resolve,delay));
async function until(fn, error) {
  for (let i=0;i<100;i++) {
    const value = fn();
    if (value) return value;
    await pause(40);
  }
  throw Error(error);
}
function frame(url,width,height) {
  return new Promise((resolve,reject) => {
    const iframe = document.createElement('iframe');
    iframe.width = String(width);
    iframe.height = String(height);
    iframe.src = url;
    iframe.title = 'Prueba automatizada: ' + url;
    const timeout = setTimeout(() => reject(Error('Tiempo agotado: ' + url)),6000);
    iframe.addEventListener('load', () => {clearTimeout(timeout);resolve(iframe);},{once:true});
    runner.append(iframe);
  });
}
try {
  for (const [width, mode] of WIDTHS.flatMap(w => MODES.map(m => [w,m]))) {
    const fixture = await frame('../fixture.html?mode='+mode,width,445);
    const doc = fixture.contentDocument;
    const root = doc.documentElement;
    const bar = doc.querySelector('[data-probe=toolbar]');
    const table = doc.querySelector('[data-local-scroll]');
    const docWidth = Math.max(root.scrollWidth,doc.body.scrollWidth);
    const docOverflow = Math.max(0,docWidth-root.clientWidth);
    const localOverflow = table.scrollWidth-table.clientWidth;
    const right = bar.getBoundingClientRect().right;
    const result = {viewport:root.clientWidth, documentWidth:docWidth, pageOverflow:docOverflow, toolbarRight:right, tableOverflow:localOverflow, tableScrollLeft:0 };
    require(fixture.contentWindow.innerWidth===width,'Ancho real del iframe '+width+' '+mode);
    if (width <= 390) {
      require(localOverflow>0, 'Tabla con scroll en '+width+' '+mode);
      table.scrollLeft = 40;
      result.tableScrollLeft = table.scrollLeft;
      require(result.tableScrollLeft>0 && fixture.contentWindow.scrollX===0,'Scroll de tabla independiente en '+width+' '+mode);
    }
    if (width <= 390 && mode==='before') require(docOverflow>0 && right>root.clientWidth,'La barra se sale en '+width+' antes');
    else require(docOverflow===0 && right<=root.clientWidth,'Sin fuga de página en '+width+' '+mode);
    fixtures[width+':'+mode] = result;
    fixture.remove();
  }
  const embeddedApp = await frame('../index.html',320,1000);
  const doc = embeddedApp.contentDocument;
  await until(() => doc.querySelectorAll('.card').length===3, 'El comparador no cargó las tres tarjetas');
  require(doc.querySelector('#probe-status').textContent==='6 de 6 vistas medidas','Seis mediciones integradas');
  require(embeddedApp.contentWindow.innerWidth===320 && doc.documentElement.scrollWidth===doc.documentElement.clientWidth, 'La app no se desborda a 320 px');
  for (const width of WIDTHS) {
    doc.querySelector('[data-width="'+width+'"]').click();
    for (const mode of MODES) {
      doc.querySelector('.pills [data-mode="'+mode+'"]').click();
      const model = fixtures[width+':'+mode];
      const details = doc.querySelector('#evidence-detail').textContent;
      const title = doc.querySelector('#evidence-title').textContent;
      require(details.includes('Documento: '+model.documentWidth+' px. Ancho visible: '+model.viewport+' px.'),'Inspector concuerda en '+width+' '+mode);
      require(doc.querySelector('#evidence-list').textContent.includes('Tabla: '+model.tableOverflow+' px'),'Tabla concuerda en '+width+' '+mode);
      require(title.includes(model.pageOverflow===0?'no se desborda':model.pageOverflow+' px de más'),'Estado visible correcto en '+width+' '+mode);
    }
  }
  require(!doc.querySelector('#export').disabled,'Descarga de informe disponible');
  info.textContent = checks.length + ' comprobaciones de navegador correctas.';
  document.body.dataset.result = 'passed';
} catch(error) {
  info.textContent = 'Fallo: '+error.message;
  document.body.dataset.result = 'failed';
} finally {
  runner.replaceChildren();
  report.textContent=JSON.stringify({result:document.body.dataset.result, fixtures, checks},null,2);
}

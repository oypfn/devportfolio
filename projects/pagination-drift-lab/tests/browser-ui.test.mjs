import test from 'node:test';
import assert from 'node:assert/strict';

test('UI uses the same engine, and scenario controls update results and pressed state', async () => {
  function fakeElement() {
    return {textContent:'', handlers:{}, attrs:{},
      addEventListener(name, fn) { this.handlers[name] = fn; },
      setAttribute(name, val) { this.attrs[name] = String(val); },
      replaceChildren(...children) { this.children = children; }
    };
  }
  const elements = Object.fromEntries(
    ['first','offset','cursor','event','marker','issue','benefit','announce'].map(key => [key, fakeElement()])
  );
  const buttons = ['insert','delete','steady'].map(mode => ({...fakeElement(), dataset:{mode}}));
  const originalDocument = globalThis.document;
  try {
    globalThis.document = {
      getElementById: name => elements[name],
      querySelectorAll: selector => selector === '[data-mode]' ? buttons : [],
      createElement: fakeElement
    };
    await import('../app.mjs');
    const page = name => elements[name].children.map(node => node.textContent);
    assert.deepEqual(page('offset'), ['#104','#103','#102']);
    assert.equal(elements.offset.children[0].className, 'repeat');
    buttons[1].handlers.click();
    assert.equal(buttons[0].attrs['aria-pressed'], 'false');
    assert.equal(buttons[1].attrs['aria-pressed'], 'true');
    assert.deepEqual(page('offset'), ['#102','#101']);
    assert.deepEqual(page('cursor'), ['#103','#102','#101']);
    assert.match(elements.announce.textContent, /#103 is skipped/);
    buttons[2].handlers.click();
    assert.deepEqual(page('offset'), page('cursor'));
  } finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { between, WikiParser } = require('./load.js');

const { tickLines } = new Function(between('// ----- Tick boxes -----', 'function tickButton') + '\nreturn { tickLines };')();
const html = src => WikiParser.render(src).html.replace(/\n/g, '');
const box = (n, b) => `<span class="tick" data-tick="${n}">${b}</span>`;

test('a box at the start of a list line becomes a numbered tick box', () => {
  assert.equal(html('* ☐ Milk\n* ☑ Van\n* plain'),
    `<ul><li class="task">${box(0, '☐')} Milk</li><li class="task">${box(1, '☑')} Van</li><li>plain</li></ul>`);
  // Only bullet points lose their bullet: numbered steps keep their numbers.
  assert.equal(html('# ☐ step\n: ☒ note'), `<ol><li>${box(0, '☐')} step</li></ol><dl><dd>${box(1, '☒')} note</dd></dl>`);
  assert.equal(html('** ☐ nested'), `<ul><li><ul><li class="task">${box(0, '☐')} nested</li></ul></li></ul>`);
});

test('boxes elsewhere, and in examples and comments, are plain text', () => {
  assert.equal(html('text ☐ here'), '<p>text ☐ here</p>');
  assert.equal(html("* '''☐''' bold first"), '<ul><li><b>☐</b> bold first</li></ul>');
  assert.equal(html('<nowiki>* ☐ x</nowiki>'), '<p>* ☐ x</p>');
  assert.equal(html('<pre>\n* ☐ x\n</pre>'), '<pre>* ☐ x</pre>');
  assert.equal(html(' * ☐ indented'), '<pre>* ☐ indented</pre>');
  assert.equal(html('<!-- * ☐ hidden -->\n* ☐ shown'), `<ul><li class="task">${box(0, '☐')} shown</li></ul>`);
});

test('typed markers cannot make a box', () => {
  // The marker characters are removed, so the box no longer starts the line.
  assert.equal(html('* \u00030\u0003☐ x'), '<ul><li>0☐ x</li></ul>');
  assert.doesNotMatch(html('text \u00035\u0003☐'), /class="tick"/);
});

test('toggleTick changes the box that render numbered, and nothing else', () => {
  const page = '* ☐ a\n<pre>\n* ☐ example\n</pre>\n<!-- * ☐ note -->\n* ☑ b\n# ☒ c';
  assert.equal(WikiParser.toggleTick(page, 0), page.replace('* ☐ a', '* ☑ a'));
  assert.equal(WikiParser.toggleTick(page, 1), page.replace('* ☑ b', '* ☐ b'));
  assert.equal(WikiParser.toggleTick(page, 2), page.replace('# ☒ c', '# ☐ c'));
  assert.equal(WikiParser.toggleTick(page, 3), page);
  // Windows line endings count the same.
  assert.equal(WikiParser.toggleTick('* ☐ a\r\n* ☐ b', 1), '* ☐ a\r\n* ☑ b');
  for (let n = 0; n < 3; n++) assert.match(html(page), new RegExp(`data-tick="${n}"`));
});

test('the toolbar button starts, ticks and unticks checklist lines', () => {
  assert.equal(tickLines(''), '* ☐ ');
  assert.equal(tickLines('Buy milk'), '* ☐ Buy milk');
  assert.equal(tickLines('* Buy milk'), '* ☐ Buy milk');
  assert.equal(tickLines('# Step'), '# ☐ Step');
  assert.equal(tickLines('* ☐ Buy milk'), '* ☑ Buy milk');
  assert.equal(tickLines('* ☑ Buy milk'), '* ☐ Buy milk');
  assert.equal(tickLines(' indented'), '* ☐ indented');
  assert.equal(tickLines('a\n\n* b\n* ☐ c'), '* ☐ a\n\n* ☐ b\n* ☑ c');
});

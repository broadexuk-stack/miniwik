const test = require('node:test');
const assert = require('node:assert/strict');
const { between, html: page, WikiParser } = require('./load.js');

const render = src => WikiParser.render(src);
const { isDark, setPageColours } = new Function('WikiParser',
  between('// ----- Page colours -----', '// Colours the page area or') + '\nreturn { isDark, setPageColours };')(WikiParser);

test('both copies of the dark colours are the same, and match the light set', () => {
  const sets = [...page.matchAll(/\{(color-scheme:(?:light|dark);--fg:[^}]*)\}/g)].map(m => m[1]);
  assert.equal(sets.length, 3);
  assert.equal(sets[1], sets[2]);
  const names = s => s.match(/--[\w-]+(?=:)/g);
  assert.deepEqual(names(sets[0]), names(sets[1]));
});

test('__DARK__ marks the page and is not shown', () => {
  const r = render('__DARK__\nText');
  assert.equal(r.dark, true);
  assert.equal(r.html, '<p>Text</p>');
  assert.equal(render('<pre>__DARK__</pre>').dark, false);
});

test('a div around the whole page gives the page its colours', () => {
  const r = render('__NOTOC__\n<div style="background:#fff8e0; color:#333; padding:1em">\n== A ==\n* one\n* two\n</div>\n[[Category:X]]');
  assert.deepEqual(r.colours, { background: '#fff8e0', color: '#333' });
  assert.match(r.html, /^<div style="padding:1em">\n<h2 id="h-a">A<\/h2>/);
});

test('a div around part of a page is a coloured box', () => {
  for (const src of ['Intro\n<div style="background:red">x</div>', '<div style="background:red">x</div>\nMore',
    '<div style="background:red">a</div>\n<div style="background:blue">b</div>', '<div style="background:red">never closed']) {
    const r = render(src);
    assert.equal(r.colours, null, src);
    assert.match(r.html, /<div style="background:red">/, src);
  }
});

test('divs nest, and are always closed', () => {
  const r = render('<div style="color:red">\na\n<div>b</div>\nc</div>');
  assert.deepEqual(r.colours, { color: 'red' });
  assert.equal(r.html.replace(/\n/g, ''), '<div><p>a</p><div><p>b</p></div><p>c</p></div>');
  for (const src of ['<div>\na', '<div><div>a</div>', '</div>a', 'a</div>']) {
    const out = render(src).html;
    assert.ok(out.split('</div>').length >= out.split('<div').length, src);
  }
});

test('coloured text inside a line', () => {
  assert.equal(render('a <span style="color:red">b</span> c').html, '<p>a <span style="color:red">b</span> c</p>');
});

test('unsafe styles and attributes are dropped', () => {
  for (const style of ['background:url(http://x)', 'background:\\75rl(http://x)', 'background:image-set(x)', 'position:fixed;top:0',
    'position : absolute', 'background:u/**/rl(x)', 'width:expression(x)']) {
    assert.doesNotMatch(render(`<div style="${style}">\nx\n</div>\ny`).html, /style=/, style);
    assert.doesNotMatch(render(`a <span style="${style}">x</span>`).html, /style=/, style);
  }
  assert.match(render('<div style="background:rgb(1, 2, 3)">\nx\n</div>\ny').html, /rgb\(1, 2, 3\)/);
  for (const src of ['<div onclick="x()">a</div>', 'b <span onmouseover="x()">a</span>', '<div style="color:red" onclick="x()">a</div>',
    'b <span style="color:red&quot; onclick=&quot;x()">a</span>']) {
    for (const tag of render(src).html.match(/<[^>]*>/g)) assert.doesNotMatch(tag, /onclick|onmouseover/, src);
  }
});

test('dark and light colours are told apart', () => {
  for (const c of ['rgb(0, 0, 0)', 'rgb(35, 53, 102)', 'rgb(120, 0, 0)']) assert.equal(isDark(c), true, c);
  for (const c of ['rgb(255, 255, 255)', 'rgb(255, 248, 224)', 'rgba(255, 200, 0, 0.8)']) assert.equal(isDark(c), false, c);
  assert.equal(isDark('rgba(0, 0, 0, 0)'), null);
});

test('page colours can be added, changed and removed', () => {
  const text = "== A ==\n<div>inner</div>\n'''b'''";
  const added = setPageColours(text, '#111111', '#eeeeee');
  assert.deepEqual(render(added).colours, { background: '#111111', color: '#eeeeee' });
  const changed = setPageColours(added, '#222222', '#dddddd');
  assert.deepEqual(render(changed).colours, { background: '#222222', color: '#dddddd' });
  assert.equal(changed.split('<div').length, added.split('<div').length);
  assert.equal(setPageColours(changed), text);
  assert.equal(setPageColours(text), text);
});

test('changing page colours keeps other styles and anything after the page', () => {
  const src = '<div style="background:red; padding:1em">\nx\n</div>\n[[Category:X]]';
  assert.equal(setPageColours(src, '#000000', '#ffffff'), '<div style="background:#000000; color:#ffffff; padding:1em">\nx\n</div>\n[[Category:X]]');
  assert.equal(setPageColours(src), '<div style="padding:1em">\nx\n</div>\n[[Category:X]]');
});

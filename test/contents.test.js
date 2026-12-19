const test = require('node:test');
const assert = require('node:assert/strict');
const { WikiParser } = require('./load.js');

const FOUR = '== A ==\n== B ==\n== C ==\n== D ==\n';

// The contents box as "1.2 Text" lines, numbered from the nesting as the CSS does; null if there is no box.
function contents(src) {
  const box = /<div class="toc">.*<\/div>/.exec(WikiParser.render(src).html);
  if (!box) return null;
  const counts = [], out = [];
  for (const [, close, tag, text] of box[0].matchAll(/<(\/?)(ol|li)>|<a class="toclink" href="#[^"]+">(.*?)<\/a>/g)) {
    if (tag === 'ol') { if (close) counts.pop(); else counts.push(0); }
    else if (tag === 'li') { if (!close) counts[counts.length - 1]++; }
    else out.push(counts.join('.') + ' ' + text);
  }
  assert.equal(counts.length, 0, 'lists are closed');
  return out;
}

test('headings are recorded, with ids from their plain text', () => {
  const { headings } = WikiParser.render("=== '''Bold''' & [[Page|label]] ===\n== C++ (new) ==\n== Café 日本 ==");
  assert.deepEqual(headings, [
    { level: 3, id: 'h-bold_label', text: 'Bold & label' },
    { level: 2, id: 'h-c_new', text: 'C++ (new)' },
    { level: 2, id: 'h-café_日本', text: 'Café 日本' }
  ]);
});

test('duplicate headings get different ids', () => {
  const { headings } = WikiParser.render('== A ==\n== A ==\n== A 2 ==\n== A ==');
  assert.deepEqual(headings.map(h => h.id), ['h-a', 'h-a_2', 'h-a_2_2', 'h-a_3']);
});

test('nesting, including skipped levels', () => {
  assert.deepEqual(contents('== A ==\n=== B ===\n=== C ===\n== D =='), ['1 A', '1.1 B', '1.2 C', '2 D']);
  assert.deepEqual(contents('== A ==\n==== B ====\n=== C ===\n==== D ====\n== E =='), ['1 A', '1.1 B', '1.2 C', '1.2.1 D', '2 E']);
  assert.deepEqual(contents('==== A ====\n== B ==\n=== C ===\n= D ='), ['1 A', '2 B', '2.1 C', '3 D']);
});

test('the box appears before the first heading when there are 4 or more', () => {
  assert.equal(contents('== A ==\n== B ==\n== C =='), null);
  assert.match(WikiParser.render('intro\n' + FOUR).html, /^<p>intro<\/p>\n<div class="toc">.*<\/div>\n<h2 id="h-a">/);
});

test('__NOTOC__ and __TOC__', () => {
  assert.equal(contents('__NOTOC__\n' + FOUR), null);
  assert.doesNotMatch(WikiParser.render('__NOTOC__\n' + FOUR).html, /NOTOC/);
  assert.match(WikiParser.render('== A ==\ntext\n__TOC__\n== B ==').html, /<p>text<\/p>\n<div class="toc">.*<\/div>\n<h2 id="h-b">/);
  assert.equal(WikiParser.render(FOUR + '__TOC__\n__TOC__').html.split('class="toc"').length, 2);
  assert.equal(contents('__NOTOC__\n__TOC__\n== A ==').length, 1);
  assert.equal(contents('__TOC__'), null);
});

test('__TOC__ and __NOTOC__ are plain text in pre, nowiki and indented lines', () => {
  for (const s of ['<pre>__NOTOC__ __TOC__</pre>', '<nowiki>__NOTOC__ __TOC__</nowiki>', ' __NOTOC__ __TOC__']) {
    assert.match(WikiParser.render(s + '\n' + FOUR).html, /__NOTOC__ __TOC__/);
    assert.equal(contents(s + '\n' + FOUR).length, 4);
  }
});

test('the box is never placed inside an attribute', () => {
  for (const s of ['{|\n| style="color:__TOC__" | x\n|}', '[http://x/__TOC__ y]', '[[File:a.png|__TOC__]]']) {
    assert.doesNotMatch(WikiParser.render(s + '\n== H ==').html, /="[^"]*<div|\u0001|undefined/, s);
  }
});

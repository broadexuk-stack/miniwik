const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { ROOT, read, html, WikiParser, parsePageText, parseIndexText } = require('./load.js');

const index = parseIndexText(read('resources/contents.js'));

test('scripts in index.html have no syntax errors', () => {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length > 0);
  for (const [, code] of scripts) new vm.Script(code);
});

test('every page in the index has a matching file', () => {
  for (const [title, { file }] of Object.entries(index.pages)) {
    assert.equal(parsePageText(read('pages/' + file)).title, title, file);
  }
});

test('every page file is in the index', () => {
  const listed = Object.values(index.pages).map(p => p.file).sort();
  assert.deepEqual(fs.readdirSync(path.join(ROOT, 'pages')).sort(), listed);
});

test('pictures and files used by the pages exist', () => {
  for (const { file } of Object.values(index.pages)) {
    const out = WikiParser.render(parsePageText(read('pages/' + file)).content).html;
    for (const [, p] of out.matchAll(/(?:src|href)="(files\/[^"]+)"/g)) {
      assert.ok(fs.existsSync(path.join(ROOT, decodeURIComponent(p))), `${file} uses ${p}`);
    }
  }
});

test('malformed page and index files are rejected', () => {
  assert.throws(() => parsePageText('alert(1)'));
  assert.throws(() => parsePageText('WikiDefine({"title":"x"});'));
  assert.throws(() => parseIndexText('window.WIKI_INDEX = {"pages":[]};'));
});

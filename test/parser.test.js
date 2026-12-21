const test = require('node:test');
const assert = require('node:assert/strict');
const { WikiParser } = require('./load.js');

const html = (src, opts) => WikiParser.render(src, opts).html;

test('text formatting', () => {
  assert.equal(html("'''b''' ''i'' '''''both'''''"), '<p><b>b</b> <i>i</i> <b><i>both</i></b></p>');
  assert.equal(html('== Title =='), '<h2 id="h-title">Title</h2>');
  assert.equal(html('H<sub>2</sub>O'), '<p>H<sub>2</sub>O</p>');
  assert.equal(html('----'), '<hr>');
});

test('nested and mixed lists', () => {
  assert.equal(html('* a\n** b\n* c').replace(/\n/g, ''), '<ul><li>a<ul><li>b</li></ul></li><li>c</li></ul>');
  assert.equal(html('* a\n# b').replace(/\n/g, ''), '<ul><li>a</li></ul><ol><li>b</li></ol>');
});

test('page links, with missing pages marked', () => {
  const opts = { exists: t => t === 'Wiki Help' };
  assert.equal(html('[[Wiki Help|help]]', opts), '<p><a href="#/Wiki_Help">help</a></p>');
  assert.equal(html('[[Nowhere]]', opts), '<p><a href="#/Nowhere" class="new">Nowhere</a></p>');
});

test('links to a section', () => {
  const opts = { exists: t => t === 'Wiki Help' };
  assert.equal(html('[[Wiki Help#Saving]]', opts), '<p><a href="#/Wiki_Help#Saving">Wiki Help § Saving</a></p>');
  assert.equal(html('[[Wiki Help#Tables & lists|tables]]', opts),
    '<p><a href="#/Wiki_Help#Tables_%26_lists">tables</a></p>');
  assert.equal(html('[[Nowhere#Top]]', opts), '<p><a href="#/Nowhere#Top" class="new">Nowhere § Top</a></p>');
  // A section of the same page scrolls like the contents box, and is never a red link.
  assert.equal(html('[[#Page colours]]', opts), '<p><a class="toclink" href="#h-page_colours">Page colours</a></p>');
  assert.equal(html('[[#Saving|see below]]'), '<p><a class="toclink" href="#h-saving">see below</a></p>');
  assert.equal(html('[[#]]'), '<p>[[#]]</p>');
});

test('section links find the heading they name', () => {
  const r = WikiParser.render('== Saving ==\n== Saving ==\n== Tables & lists ==');
  assert.deepEqual(r.headings.map(h => h.id), ['h-saving', 'h-saving_2', 'h-tables_lists']);
  assert.equal(WikiParser.sectionId('Saving'), 'h-saving');
  assert.equal(WikiParser.sectionId('saving 2'), 'h-saving_2');
  assert.equal(WikiParser.sectionId('Tables & lists'), 'h-tables_lists');
});

test('section links cannot break out of the address', () => {
  assert.match(html('[[Page#"><i>x]]'), /^<p><a href="#\/Page#%22%3E%3Ci%3Ex">/);
  assert.doesNotMatch(html('[[#"onmouseover="x]]'), /onmouseover="/);
});

test('external links', () => {
  assert.match(html('[https://example.com Site]'), /<a href="https:\/\/example\.com"[^>]*>Site<\/a>/);
  assert.match(html('[https://example.com]'), />\[1\]<\/a>/);
  assert.match(html('see https://example.com'), /see <a href="https:\/\/example\.com"/);
});

test('tables', () => {
  const t = html('{|\n|+ Cap\n! A !! B\n|-\n| style="color:red" | 1 || 2\n|}').replace(/\n/g, '');
  assert.equal(t, '<table class="wikitable"><caption>Cap</caption><tr><th>A</th><th>B</th></tr>' +
    '<tr><td style="color:red">1</td><td>2</td></tr></table>');
});

test('pre, nowiki and indented lines leave markup alone', () => {
  assert.equal(html("<pre>\n'''x''' <b>\n</pre>"), "<pre>\n'''x''' &lt;b&gt;\n</pre>");
  assert.equal(html("<nowiki>'''x''' [[y]]</nowiki>"), "<p>'''x''' [[y]]</p>");
  assert.equal(html(" '''x'''\n  y"), "<pre>'''x'''\n y</pre>");
});

test('categories and redirects are returned, not shown', () => {
  const r = WikiParser.render('Text\n[[Category:Demo]]');
  assert.deepEqual(r.categories, ['Demo']);
  assert.doesNotMatch(r.html, /Demo/);
  assert.equal(WikiParser.render('#REDIRECT [[Other_page]]').redirect, 'Other page');
});

test('raw HTML is escaped', () => {
  assert.doesNotMatch(html('<script>alert(1)</script>'), /<script/);
  assert.doesNotMatch(html('<img src=x onerror=alert(1)>'), /<img/);
  assert.doesNotMatch(html('<b onclick="x()">hi</b>'), /<b /);
  assert.doesNotMatch(html('[javascript:alert(1) x]'), /<a/);
});

test('unsafe table attributes are dropped', () => {
  assert.equal(html('{|\n| onclick="x()" | a\n|}').includes('onclick'), false);
  assert.equal(html('{|\n| style="background:url(x)" | a\n|}').includes('style'), false);
});

test('file links stay inside files/ and block scripts', () => {
  assert.match(html('[[File:a b.png|100px|thumb|Cap]]'), /style="width:100px"><img src="files\/a%20b\.png" alt="Cap"/);
  assert.match(html('[[Media:docs/guide.pdf|Guide]]'), /<a href="files\/docs\/guide\.pdf"[^>]*>Guide<\/a>/);
  for (const p of ['../x.png', '/x.png', 'C:/x.png', 'a\\x.png', '.hidden/x.png', 'https://e.com/x.png']) {
    assert.match(html(`[[File:${p}]]`), /invalid file path/, p);
  }
  assert.match(html('[[Media:run.exe]]'), /blocked file type/);
  assert.equal(WikiParser.fileKind('a.PNG'), 'image');
  assert.equal(WikiParser.fileKind('a.html'), 'blocked');
  assert.equal(WikiParser.fileKind('a.pdf'), 'file');
});

test('web addresses inside captions and links cannot break out of attributes', () => {
  const bad = 'http://x/onerror=alert(1)//';
  const alt = html(`[[File:a.png|see ${bad}]]`);
  assert.match(alt, /<img src="files\/a\.png" alt="see http:\/\/x\/onerror=alert\(1\)\/\/">/);
  // Once quoted values are removed, no tag may contain an event handler or a nested tag.
  for (const src of [
    `[[File:a.png|see ${bad}]]`, `[[File:a.png|[${bad} x]]]`, `[http://a(${bad} x]`, `[http://a(${bad}]`,
    `[http://a[[File:a.png|${bad}]] x]`, `[[Media:a (b.pdf|see ${bad}]]`, `[[Page|see ${bad}]]`,
    `[[File:a.png|<nowiki>"${bad}</nowiki>]]`, `<nowiki>"</nowiki>[[File:a.png|\u00010\u0001 ${bad}]]`,
    `{|\n| style="\u00010\u0001" | [[File:a.png|${bad}]]\n|}`
  ]) {
    const tags = html(src).replace(/"[^"]*"/g, '""').match(/<[^>]*>/g) || [];
    for (const t of tags) assert.doesNotMatch(t.slice(1), /onerror|</, src);
    assert.doesNotMatch(html(src), /\u0001|undefined/, src);
  }
});

test('quote marks in addresses and captions do not become formatting inside a tag', () => {
  assert.match(html("[http://x/''a'' y]"), /href="http:\/\/x\/''a''"/);
  assert.match(html("[[File:a.png|an ''old'' map]]"), /alt="an ''old'' map".*<span class="cap">an <i>old<\/i> map/);
  assert.match(html('[[File:a.png|<nowiki>[[x]]</nowiki>]]'), /alt="\[\[x\]\]"/);
});

test('dollar signs survive on table continuation lines', () => {
  assert.match(html('{|\n| Price\ncosts $100, $& and $$5\n|}'), /<td>Price costs \$100, \$&amp; and \$\$5<\/td>/);
});

test('videos and sounds get a player, with the same options as pictures', () => {
  assert.equal(html('[[File:a b.mp4|400px|thumb|right|My \'\'clip\'\']]'),
    '<p><span class="wfile thumb align-right" style="width:400px" data-player="Video: a b.mp4"><video src="files/a%20b.mp4" aria-label="My \'\'clip\'\'" controls preload="metadata"></video>' +
    '<span class="cap">My <i>clip</i></span></span></p>');
  assert.equal(html('[[File:song.MP3]]'),
    '<p><span class="wfile" data-player="Sound: song.MP3"><audio src="files/song.MP3" aria-label="song.MP3" controls preload="metadata"></audio></span></p>');
  assert.doesNotMatch(html('[[File:a.mp4|x" autoplay onerror="y]]').replace(/"[^"]*"/g, '""'), /<video[^>]*(autoplay|onerror)/);
  assert.equal(WikiParser.fileKind('a.webm'), 'video');
  assert.equal(WikiParser.fileKind('a.ogg'), 'audio');
});

test('Media: and types that browsers cannot play stay as links', () => {
  assert.match(html('[[Media:clip.mp4|Watch]]'), /<a href="files\/clip\.mp4"[^>]*>Watch<\/a>/);
  assert.match(html('[[File:old.avi]]'), /<a href="files\/old\.avi"/);
});

test('links whose text is the address are marked, so printing does not repeat it', () => {
  const free = /class="free"/;
  assert.match(html('see https://example.com'), free);
  assert.match(html('[https://example.com https://example.com]'), free);
  assert.doesNotMatch(html('[https://example.com Site] [https://example.com]'), free);
});

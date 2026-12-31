const test = require('node:test');
const assert = require('node:assert/strict');
const { between, WikiParser } = require('./load.js');

const { listableFiles, fileTitle, catalogueText, galleryText, setFileLists, jpegDetails } = new Function('WikiParser',
  between('// ----- File lists -----', '// Every file inside a folder') +
  '\nreturn { listableFiles, fileTitle, catalogueText, galleryText, setFileLists, jpegDetails };')(WikiParser);

const html = src => WikiParser.render(src).html;
const WHEN = '2026-12-23T14:05:00.000Z';
const MB = 1048576;
const files = (...paths) => paths.map(p => ({ path: p, size: 0 }));

test('a file list renders as an empty box for the button and date', () => {
  assert.equal(html(`{{Files:Books|updated=${WHEN}}}\n{{/Files}}`), `<div class="filelist" data-kind="files" data-folder="Books" data-updated="${WHEN}"></div>`);
  assert.equal(html('{{Files:books}}'), '<div class="filelist" data-kind="files" data-folder="books" data-updated=""></div>');
});

test('a file list folder must stay inside files/ and cannot break out of its attributes', () => {
  assert.match(html('{{Files:../secret}}'), /invalid folder/);
  assert.match(html('{{Files:/etc}}'), /invalid folder/);
  assert.doesNotMatch(html('{{Files:a"b|updated=x" onclick="y}}'), /onclick="/);
  assert.equal(html('<nowiki>{{Files:books}}</nowiki>'), '<p>{{Files:books}}</p>');
});

test('Media: links pictures instead of showing them', () => {
  assert.match(html('[[Media:books/cover.jpg]]'), /<a href="files\/books\/cover\.jpg"[^>]*>cover\.jpg<\/a>/);
  assert.match(html('[[File:books/cover.jpg]]'), /<img /);
});

test('file names with [ ] or | can be linked', () => {
  assert.match(html('[[Media:MAD %5BIssues 1-5%5D/issue %7C 1.cbr]]'),
    /<a href="files\/MAD%20%5BIssues%201-5%5D\/issue%20%7C%201\.cbr"[^>]*>issue \| 1\.cbr<\/a>/);
});

test('only linkable files are listed, in a natural order', () => {
  const { ok, skipped } = listableFiles(files('b 10.pdf', 'b 2.pdf', 'A.epub', 'Thumbs.db', 'setup.exe', 'odd]name.pdf', 'sub/desktop.ini'));
  assert.deepEqual(ok.map(f => f.path), ['A.epub', 'b 2.pdf', 'b 10.pdf', 'odd]name.pdf']);
  assert.deepEqual(skipped, ['setup.exe']);
});

test('titles are made from file names', () => {
  assert.equal(fileTitle('x/Camp-Life-In-The-Woods.pdf'), 'Camp Life In The Woods');
  assert.equal(fileTitle('x/Wi-Fi Toys 15 Cool Wireless Projects.pdf'), 'Wi-Fi Toys 15 Cool Wireless Projects');
  assert.equal(fileTitle('Simple_projects_-_You_can_make_at_home..pdf'), 'Simple projects - You can make at home.');
  assert.equal(fileTitle('Arduino Cookbook.1.pdf'), 'Arduino Cookbook.1');
});

test('a catalogue has totals, a row for every category and a table for every folder', () => {
  const list = [
    { path: 'Arduino/Arduino.pdf', size: 9.2 * MB },
    { path: 'Making/Make Magazine/v10.pdf', size: 1 * MB },
    { path: 'Making/Make Magazine/v2.pdf', size: 2 * MB },
    { path: 'Making/Build a forge.pdf', size: 0.2 * MB },
    { path: 'Fiction/MAD [Issues]/001.cbr', size: 0.5 * MB },
  ];
  const text = catalogueText('Books', list, ['Arduino', 'comic', 'Fiction', 'Fiction/MAD [Issues]', 'Making', 'Making/Make Magazine'], WHEN);
  const lines = text.split('\n');
  assert.equal(lines[0], `{{Files:Books|updated=${WHEN}}}`);
  assert.ok(lines.includes('| 5 || 4 || 12.9 MB'));
  assert.ok(!lines.some(l => /Documents|^\| comic/.test(l)), 'no table of categories');
  assert.ok(lines.includes("| '''Arduino''' || 9.2 || [[Media:Books/Arduino/Arduino.pdf]]"));
  assert.ok(lines.includes('==== <nowiki>MAD [Issues]</nowiki> ===='));
  assert.ok(lines.includes("| '''001''' || 0.5 || [[Media:Books/Fiction/MAD %5BIssues%5D/001.cbr]]"));
  // Files directly in a category come before its folders, and v2 comes before v10.
  const at = s => lines.indexOf(s);
  const forge = "| '''Build a forge''' || 0.2 || [[Media:Books/Making/Build a forge.pdf]]";
  assert.ok(at('=== Making ===') < at(forge) && at(forge) < at('==== Make Magazine ===='));
  assert.ok(at("| '''v2''' || 2.0 || [[Media:Books/Making/Make Magazine/v2.pdf]]") <
    at("| '''v10''' || 1.0 || [[Media:Books/Making/Make Magazine/v10.pdf]]"));
  assert.ok(!lines.includes('=== comic ==='));
  assert.equal(lines[lines.length - 1], '{{/Files}}');
  // It renders as tables, with no stray markup and no bulleted list.
  const out = html(text);
  assert.equal((out.match(/<table/g) || []).length, 5);
  assert.doesNotMatch(out, /\{\{|\|\||<ul>/);
});

test('updating replaces an old list, and leaves other folders and examples alone', () => {
  const old = `Intro\n{{Files:Books|updated=2020-01-01}}\n* [[Media:Books/old.pdf|old.pdf]]\n{{/Files}}\nAfter`;
  const next = setFileLists(old, 'files', 'Books', files('A/x.pdf'), ['A'], WHEN);
  assert.match(next, /^Intro\n\{\{Files:Books\|updated=[^}]+\}\}\n== Overview ==[\s\S]*\{\{\/Files\}\}\nAfter$/);
  assert.doesNotMatch(next, /old\.pdf/);
  const page = `{{Files:music}}\n<pre>\n{{Files:Books}}\n</pre>`;
  assert.equal(setFileLists(page, 'files', 'Books', files('A/x.pdf'), ['A'], WHEN), page);
});

test('updating a catalogue again replaces it, even when it holds <nowiki>', () => {
  const page = 'Intro\n{{Files:Books}}\n{{/Files}}\nAfter';
  const once = setFileLists(page, 'files', 'Books', files('MAD [Issues]/a.pdf', 'b.pdf'), ['MAD [Issues]'], WHEN);
  assert.match(once, /<nowiki>/);
  const twice = setFileLists(once, 'files', 'Books', files('MAD [Issues]/a.pdf', 'c.pdf'), ['MAD [Issues]'], WHEN);
  assert.equal(twice, setFileLists(page, 'files', 'Books', files('MAD [Issues]/a.pdf', 'c.pdf'), ['MAD [Issues]'], WHEN));
  assert.equal(twice.match(/\{\{Files:/g).length, 1);
  assert.equal(twice.match(/\{\{\/Files\}\}/g).length, 1);
});

test('a gallery shows each picture as a thumbnail that opens it', () => {
  const out = html('<gallery>\nFile:Photos/a b.jpg|A beach\nPhotos/%5Bold%5D/c.png\nPhotos/notes.pdf|not a picture\n../x.jpg\n</gallery>');
  assert.equal(out, '<div class="gallery">' +
    '<figure><a href="files/Photos/a%20b.jpg" target="_blank" rel="noopener noreferrer"><img src="files/Photos/a%20b.jpg" alt="A beach" loading="lazy"></a><figcaption><span>A beach</span></figcaption></figure>' +
    '<figure><a href="files/Photos/%5Bold%5D/c.png" target="_blank" rel="noopener noreferrer"><img src="files/Photos/%5Bold%5D/c.png" alt="c.png" loading="lazy"></a></figure></div>');
});

test('gallery captions are plain text and cannot break out', () => {
  const out = html("<gallery>\na.jpg|<b onclick=x>'''hi'''</b> \"q\"\n</gallery>");
  assert.match(out, /<figcaption><span>&lt;b onclick=x&gt;'''hi'''&lt;\/b&gt; &quot;q&quot;<\/span><\/figcaption>/);
  assert.match(out, /alt="&lt;b onclick=x&gt;'''hi'''&lt;\/b&gt; &quot;q&quot;"/);
  assert.equal(html('<nowiki><gallery>a.jpg</gallery></nowiki>'), '<p>&lt;gallery&gt;a.jpg&lt;/gallery&gt;</p>');
});

test('an image list renders as a box, then saves a gallery of the folder', () => {
  assert.equal(html('{{Image:Photos}}'), '<div class="filelist" data-kind="image" data-folder="Photos" data-updated=""></div>');
  assert.equal(galleryText('Photos', files('beach_day.jpg', 'Holiday [2024]/sunset.png'), WHEN),
    `{{Image:Photos|updated=${WHEN}}}\n<gallery>\nPhotos/beach_day.jpg|beach day\nPhotos/Holiday %5B2024%5D/sunset.png|sunset\n</gallery>\n{{/Image}}`);
  assert.equal(galleryText('Photos', [], WHEN), `{{Image:Photos|updated=${WHEN}}}\n''There are no pictures in this folder.''\n{{/Image}}`);
});

test('updating a gallery leaves catalogues of the same folder alone, and the other way round', () => {
  const page = '{{Image:Photos}}\n{{/Image}}\n{{Files:Photos}}\n{{/Files}}';
  const g = setFileLists(page, 'image', 'Photos', files('a.jpg'), [], WHEN);
  assert.match(g, /^\{\{Image:Photos\|updated=[^}]+\}\}\n<gallery>\nPhotos\/a\.jpg\|a\n<\/gallery>\n\{\{\/Image\}\}\n\{\{Files:Photos\}\}\n\{\{\/Files\}\}$/);
  const c = setFileLists(page, 'files', 'Photos', files('a.jpg'), [], WHEN);
  assert.ok(c.startsWith('{{Image:Photos}}\n{{/Image}}\n{{Files:Photos|updated='));
});

// Builds the start of a JPEG holding the given EXIF tags, XMP text and IPTC caption.
function jpeg({ tags = [], exifTags = [], little = true, xmp, iptc } = {}) {
  const seg = (marker, body) => [0xFF, marker, (body.length + 2) >> 8, (body.length + 2) & 255, ...body];
  const bytes = s => [...Buffer.from(s, 'utf8')];
  const u16 = n => little ? [n & 255, n >> 8] : [n >> 8, n & 255];
  const u32 = n => little ? [n & 255, n >> 8 & 255, n >> 16 & 255, n >>> 24] : [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255];
  const out = [0xFF, 0xD8];
  if (tags.length || exifTags.length) {
    // IFD0 holds tags, plus a pointer (0x8769) to a second list holding exifTags.
    const all = exifTags.length ? [...tags, { tag: 0x8769, type: 4, pointer: true }] : tags;
    const size = list => 2 + list.length * 12 + 4 + list.reduce((n, t) => n + (t.value && t.value.length > 4 ? t.value.length : 0), 0);
    const ifd = (list, at, next) => {
      const entries = [], data = [];
      let free = at + 2 + list.length * 12 + 4;
      for (const t of list) {
        const value = t.pointer ? u32(next) : t.value;
        entries.push(...u16(t.tag), ...u16(t.type), ...u32(t.pointer ? 1 : value.length));
        if (value.length <= 4) entries.push(...value, ...Array(4 - value.length).fill(0));
        else { entries.push(...u32(free)); data.push(...value); free += value.length; }
      }
      return [...u16(list.length), ...entries, ...u32(0), ...data];
    };
    const second = 8 + size(all);
    const tiff = [...(little ? [0x49, 0x49] : [0x4D, 0x4D]), ...u16(42), ...u32(8), ...ifd(all, 8, second),
      ...(exifTags.length ? ifd(exifTags, second, 0) : [])];
    out.push(...seg(0xE1, [...bytes('Exif\0\0'), ...tiff]));
  }
  if (xmp) out.push(...seg(0xE1, [...bytes('http://ns.adobe.com/xap/1.0/\0'), ...bytes(xmp)]));
  if (iptc) {
    const text = bytes(iptc);
    out.push(...seg(0xED, [...bytes('Photoshop 3.0\0'), ...bytes('8BIM'), 0x04, 0x04, 0, 0, 0, 0, 0, text.length + 5,
      0x1C, 2, 120, text.length >> 8, text.length & 255, ...text]));
  }
  out.push(0xFF, 0xDA, 0, 2);
  return new Uint8Array(out).buffer;
}
const utf16 = s => [...Buffer.from(s + '\0', 'utf16le')];
const ascii = s => [...Buffer.from(s + '\0', 'latin1')];
const caption = buf => jpegDetails(buf).caption;

test('Windows Explorer captions are read from a JPEG, Title first', () => {
  assert.equal(caption(jpeg({ tags: [
    { tag: 0x9C9C, type: 1, value: utf16('A comment') },
    { tag: 0x9C9F, type: 1, value: utf16('A subject') },
    { tag: 0x9C9B, type: 1, value: utf16('Sunset over the bay – Ålesund') },
  ] })), 'Sunset over the bay – Ålesund');
  assert.equal(caption(jpeg({ tags: [{ tag: 0x9C9C, type: 1, value: utf16('Only a comment') }] })), 'Only a comment');
  assert.equal(caption(jpeg({ little: false, tags: [{ tag: 0x010E, type: 2, value: ascii('Big-endian description') }] })), 'Big-endian description');
});

test('camera text is ignored, and photo program captions are used when Windows ones are missing', () => {
  assert.equal(caption(jpeg({ tags: [{ tag: 0x010E, type: 2, value: ascii('OLYMPUS DIGITAL CAMERA         ') }] })), '');
  assert.equal(caption(jpeg({ xmp: '<x:xmpmeta><dc:description><rdf:Alt><rdf:li xml:lang="x-default">Fish &amp; chips</rdf:li></rdf:Alt></dc:description></x:xmpmeta>' })), 'Fish & chips');
  assert.equal(caption(jpeg({ iptc: 'An IPTC caption' })), 'An IPTC caption');
});

test('files without a caption, or that are not JPEGs, give no caption', () => {
  assert.equal(caption(jpeg()), '');
  assert.equal(caption(new Uint8Array([0x89, 0x50, 0x4E, 0x47]).buffer), '');
  assert.equal(caption(jpeg({ tags: [{ tag: 0x9C9B, type: 1, value: utf16('Cut short') }] }).slice(0, 30)), '');
});

test('a gallery uses stored captions, and the file name when there is none', () => {
  const list = [{ path: 'beach_day.jpg', size: 0, caption: 'Our day at the beach' }, { path: 'lake-view.jpg', size: 0 }];
  assert.equal(galleryText('Photos', list, WHEN),
    `{{Image:Photos|updated=${WHEN}}}\n<gallery>\nPhotos/beach_day.jpg|Our day at the beach\nPhotos/lake-view.jpg|lake view\n</gallery>\n{{/Image}}`);
});

test('the date taken is read from where cameras keep it', () => {
  const photo = jpeg({ tags: [{ tag: 0x9C9B, type: 1, value: utf16('Beach') }], exifTags: [{ tag: 0x9003, type: 2, value: ascii('2024:08:14 15:30:00') }] });
  assert.deepEqual(jpegDetails(photo), { caption: 'Beach', date: '14 August 2024' });
  const big = jpeg({ little: false, exifTags: [{ tag: 0x9004, type: 2, value: ascii('2019:01:05 09:00:00') }] });
  assert.deepEqual(jpegDetails(big), { caption: '', date: '5 January 2019' });
  assert.equal(jpegDetails(jpeg({ exifTags: [{ tag: 0x9003, type: 2, value: ascii('0000:00:00 00:00:00') }] })).date, '');
});

test('a gallery line can carry a date, shown as a second line', () => {
  assert.equal(galleryText('Photos', [{ path: 'a.jpg', size: 0, caption: 'Beach', date: '14 August 2024' }], WHEN),
    `{{Image:Photos|updated=${WHEN}}}\n<gallery>\nPhotos/a.jpg|Beach|date=14 August 2024\n</gallery>\n{{/Image}}`);
  assert.match(html('<gallery>\nPhotos/a.jpg|Beach|date=14 August 2024\n</gallery>'),
    /alt="Beach"[^>]*><\/a><figcaption><span>Beach<\/span><span>14 August 2024<\/span><\/figcaption>/);
  assert.match(html('<gallery>\nPhotos/a.jpg|date=1 May 2020\n</gallery>'), /alt="a\.jpg"[^>]*><\/a><figcaption><span>1 May 2020<\/span><\/figcaption>/);
});

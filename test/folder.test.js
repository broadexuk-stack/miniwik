const test = require('node:test');
const assert = require('node:assert/strict');
const { between, parseIndexText } = require('./load.js');

const indexSig = i => JSON.stringify([i.name, i.pages]);
const indexText = name => `window.WIKI_INDEX = ${JSON.stringify({ name, pages: {} })};\n`;
const notFound = () => Object.assign(new Error('missing'), { name: 'NotFoundError' });

// Runs the folder-matching code as if the page at `href` had loaded the index `loaded` (null = no wiki found).
function app(href, loaded) {
  const state = { diskIndex: loaded && indexSig(parseIndexText(loaded)), dirHandle: null };
  const code = between('const wikiAddress', 'async function offerReconnect');
  const readText = async dir => dir.text;
  const noop = () => {};
  return { state, ...new Function('location', 'state', 'indexSig', 'parseIndexText', 'readText', 'updateToolbar', 'setStatus', 'scheduleAutosave',
    code + '\nreturn { folderKey, holdsThisWiki, connectRemembered };')({ href }, state, indexSig, parseIndexText, readText, noop, noop, noop) };
}
// A stand-in for a folder handle; null = the folder has no resources/contents.js.
const folder = text => ({ name: 'f', getDirectoryHandle: async () => { if (text === null) throw notFound(); return { text }; } });

test('each wiki remembers its folder separately, whatever page is open', () => {
  const key = href => app(href, null).folderKey();
  assert.notEqual(key('file:///E:/a/index.html'), key('file:///E:/b/index.html'));
  assert.equal(key('file:///E:/a/index.html#/Wiki_Help'), key('file:///E:/a/index.html'));
});

test('a remembered folder is connected only if it holds this wiki', async () => {
  const url = 'file:///E:/a/index.html';
  for (const [loaded, onDisk, expected] of [
    [indexText('A'), indexText('A'), true],
    [indexText('A'), indexText('B'), false],
    [indexText('A'), null, false],
    [indexText('A'), 'not an index', false],
    [null, null, true],
    [null, indexText('A'), false]
  ]) {
    const a = app(url, loaded), dir = folder(onDisk);
    await a.connectRemembered(dir, '');
    assert.equal(a.state.dirHandle === dir, expected, `${loaded} / ${onDisk}`);
  }
});

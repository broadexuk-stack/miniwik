const test = require('node:test');
const assert = require('node:assert/strict');
const { between } = require('./load.js');

// Runs the draft code for the wiki at `address`. `store` stands in for localStorage.
function app({ store = new Map(), address = 'file:///E:/a/index.html', pages = {}, readOnly = false, answer = true } = {}) {
  const state = { pages, current: 'Page', editing: true, editDirty: true };
  const localStorage = {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => { store.set(k, v); },
    removeItem: k => { store.delete(k); }
  };
  const asked = [];
  const code = between('// ----- Drafts -----', '// ----- Editing pages -----');
  const fns = new Function('localStorage', 'wikiAddress', 'state', 'has', 'READ_ONLY', 'confirm',
    code + '\nreturn { saveDraft, clearDraft, readDraft, okToDiscard };')(
    localStorage, () => address, state, t => t in pages, readOnly, m => { asked.push(m); return answer; });
  return { state, store, asked, ...fns };
}
const page = (content, modified) => ({ Page: { title: 'Page', content, modified } });

test('a draft is kept until it is cleared', () => {
  const a = app({ pages: page('old', 'm1') });
  a.saveDraft('Page', 'new', 'm1');
  assert.equal(a.readDraft('Page').text, 'new');
  assert.equal(a.readDraft('Page').stale, false);
  a.clearDraft('Page');
  assert.equal(a.readDraft('Page'), null);
});

test('a draft works for a page that has not been created yet', () => {
  const a = app();
  a.saveDraft('Page', 'first words', '');
  assert.equal(a.readDraft('Page').text, 'first words');
  assert.equal(a.readDraft('Page').stale, false);
});

test('a draft is marked if the page has changed since', () => {
  const a = app({ pages: page('changed elsewhere', 'm2') });
  a.saveDraft('Page', 'new', 'm1');
  assert.equal(a.readDraft('Page').stale, true);
});

test('no draft is offered if it matches the page, is damaged, or the wiki is read-only', () => {
  const same = app({ pages: page('same', 'm1') });
  same.saveDraft('Page', 'same', 'm1');
  assert.equal(same.readDraft('Page'), null);
  const bad = app();
  bad.saveDraft('Page', 'x', '');
  bad.store.set([...bad.store.keys()][0], '{oops');
  assert.equal(bad.readDraft('Page'), null);
  const a = app();
  a.saveDraft('Page', 'x', '');
  assert.equal(app({ store: a.store, readOnly: true }).readDraft('Page'), null);
});

test('wikis do not see each other\'s drafts', () => {
  const a = app();
  a.saveDraft('Page', 'x', '');
  assert.equal(app({ store: a.store, address: 'file:///E:/b/index.html' }).readDraft('Page'), null);
});

test('discarding asks first, and only clears the draft if the user agrees', () => {
  const yes = app(), no = app({ answer: false }), clean = app();
  for (const a of [yes, no]) a.saveDraft('Page', 'x', '');
  assert.equal(yes.okToDiscard(), true);
  assert.equal(yes.readDraft('Page'), null);
  assert.equal(no.okToDiscard(), false);
  assert.equal(no.readDraft('Page').text, 'x');
  clean.state.editDirty = false;
  assert.equal(clean.okToDiscard(), true);
  assert.equal(clean.asked.length, 0);
});

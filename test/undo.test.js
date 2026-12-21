const test = require('node:test');
const assert = require('node:assert/strict');
const { between } = require('./load.js');

const undoHistory = new Function('Event',
  between('// ----- Undo -----', '// ----- Link helpers') + '\nreturn undoHistory;')(class { constructor(type) { this.type = type; } });

// A stand-in for the editor's text box, enough for undoHistory.
function textBox() {
  const listeners = {};
  const ta = {
    value: '', selectionStart: 0, selectionEnd: 0,
    setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; },
    addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
    dispatchEvent(e) { for (const fn of listeners[e.type] || []) fn(e); },
  };
  let now = 0;
  Date.now = () => now;
  const fire = (type, props) => {
    const e = { type, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...props };
    ta.dispatchEvent(e);
    return e;
  };
  const edit = (inputType, data, change) => {
    if (fire('beforeinput', { inputType, data }).defaultPrevented) return;
    change();
    fire('input', { inputType, data });
  };
  return {
    ta,
    wait: ms => { now += ms; },
    type(text) {
      for (const ch of text) {
        now += 100;
        edit('insertText', ch, () => {
          const p = ta.selectionStart;
          ta.value = ta.value.slice(0, p) + ch + ta.value.slice(ta.selectionEnd);
          ta.setSelectionRange(p + 1, p + 1);
        });
      }
    },
    backspace(n) {
      for (let i = 0; i < n; i++) {
        now += 100;
        edit('deleteContentBackward', null, () => {
          const p = ta.selectionStart;
          ta.value = ta.value.slice(0, p - 1) + ta.value.slice(p);
          ta.setSelectionRange(p - 1, p - 1);
        });
      }
    },
    key: (key, mods = {}) => fire('keydown', { key, ctrlKey: true, shiftKey: false, altKey: false, metaKey: false, ...mods }),
  };
}

function setup() {
  const box = textBox();
  undoHistory(box.ta);
  return box;
}

test('undo takes back one word at a time', () => {
  const box = setup();
  box.type('This is some text to undo');
  const seen = [];
  for (let i = 0; i < 6; i++) { box.key('z'); seen.push(box.ta.value); }
  assert.deepEqual(seen, ['This is some text to ', 'This is some text ', 'This is some ', 'This is ', 'This ', '']);
});

test('a pause starts a new step, even inside a word', () => {
  const box = setup();
  box.type('hel');
  box.wait(2000);
  box.type('lo');
  box.key('z');
  assert.equal(box.ta.value, 'hel');
});

test('deleting is a separate step from typing, and redo puts changes back', () => {
  const box = setup();
  box.type('hello world');
  box.backspace(3);
  assert.equal(box.ta.value, 'hello wo');
  box.key('z');
  assert.equal(box.ta.value, 'hello world');
  box.key('z');
  assert.equal(box.ta.value, 'hello ');
  box.key('y');
  assert.equal(box.ta.value, 'hello world');
  box.key('z', { shiftKey: true });
  assert.equal(box.ta.value, 'hello wo');
});

test('typing after an undo clears redo', () => {
  const box = setup();
  box.type('one two');
  box.key('z');
  box.type('three');
  box.key('y');
  assert.equal(box.ta.value, 'one three');
});

test('moving the cursor starts a new step', () => {
  const box = setup();
  box.type('ac');
  box.ta.setSelectionRange(1, 1);
  box.type('b');
  assert.equal(box.ta.value, 'abc');
  box.key('z');
  assert.equal(box.ta.value, 'ac');
});

test('toolbar changes are a step of their own', () => {
  const box = setup();
  box.type('word');
  box.ta.saveUndo();
  box.ta.value = "'''word'''";
  box.ta.dispatchEvent({ type: 'input' });
  box.type('s');
  box.key('z');
  assert.equal(box.ta.value, "'''word'''");
  box.key('z');
  assert.equal(box.ta.value, 'word');
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { between, WikiParser } = require('./load.js');

const { sortDate, sortNumber, sortOrder } = new Function(
  between('// ----- Sortable tables -----', '// Makes the headings of') + '\nreturn { sortDate, sortNumber, sortOrder };')();
const sorted = (texts, descending) => sortOrder(texts, descending).map(i => texts[i]);

test('numbers sort by value', () => {
  assert.deepEqual(sorted(['$100', '$20', '$1,200.50', '-$5']), ['-$5', '$20', '$100', '$1,200.50']);
  assert.deepEqual(sorted(['10%', '9.5%', '−3%']), ['−3%', '9.5%', '10%']);
  assert.deepEqual(sorted(['12 km', '5 km', '100 km'], true), ['100 km', '12 km', '5 km']);
  for (const s of ['', 'abc', '1.2.3', '1,2', '10:30', '$']) assert.equal(sortNumber(s), null, s);
});

test('dates sort by date, with the day first', () => {
  const d = Date.UTC(2026, 11, 3);
  for (const s of ['2026-12-03', '03/12/2026', '3.12.2026', '3 Dec 2026', '3rd December 2026', 'Dec 3, 2026', 'December 3, 2026']) {
    assert.equal(sortDate(s), d, s);
  }
  assert.deepEqual(sorted(['1 Feb 2026', '15 Jan 2026', '3 Dec 2025']), ['3 Dec 2025', '15 Jan 2026', '1 Feb 2026']);
  assert.deepEqual(sorted(['2 May', 'Sept 2000', '10 Apr']), ['10 Apr', '2 May', 'Sept 2000']);
  for (const s of ['31/02/2026', '12/13/2026', '5 Marvel 2026', 'May', '2026']) assert.equal(sortDate(s), null, s);
});

test('text ignores case and orders numbers inside it', () => {
  assert.deepEqual(sorted(['item 10', 'Item 9', 'apple', 'Banana']), ['apple', 'Banana', 'Item 9', 'item 10']);
});

test('blank and odd cells stay at the end both ways, and ties keep their order', () => {
  assert.deepEqual(sorted(['5', '', 'n/a', '1', '3']), ['1', '3', '5', '', 'n/a']);
  assert.deepEqual(sorted(['5', '', 'n/a', '1', '3'], true), ['5', '3', '1', '', 'n/a']);
  assert.deepEqual(sortOrder(['b', 'a', 'B', 'a']), [1, 3, 0, 2]);
  assert.deepEqual(sortOrder(['b', 'a', 'B', 'a'], true), [0, 2, 1, 3]);
});

test('the parser keeps the classes that sorting uses', () => {
  const out = WikiParser.render('{| class="wikitable sortable"\n! A !! class="unsortable" | B\n|-\n| 1 || 2\n|- class="sortbottom"\n| 3 || 4\n|}').html;
  assert.match(out, /<table class="wikitable sortable">/);
  assert.match(out, /<th class="unsortable">B<\/th>/);
  assert.match(out, /<tr class="sortbottom">/);
});

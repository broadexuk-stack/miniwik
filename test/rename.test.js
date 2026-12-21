const test = require('node:test');
const assert = require('node:assert/strict');
const { between } = require('./load.js');

const { linkPattern, replaceLinks } = new Function(
  between('// ----- Rename -----', 'async function renamePage') + '\nreturn { linkPattern, replaceLinks };')();

const rename = (content, from, to) => replaceLinks(content, linkPattern(from), to);

test('renaming updates links, labels and sections', () => {
  assert.equal(rename('[[Old page]] [[Old_page|label]]', 'Old page', 'New'), '[[New]] [[New|label]]');
  assert.equal(rename('[[Old page#Saving]] [[Old page#Saving|here]]', 'Old page', 'New'),
    '[[New#Saving]] [[New#Saving|here]]');
});

test('renaming leaves other pages, same-page sections and examples alone', () => {
  assert.equal(rename('[[Old page two]] [[#Saving]]', 'Old page', 'New'), '[[Old page two]] [[#Saving]]');
  assert.equal(rename('<nowiki>[[Old page#Saving]]</nowiki>', 'Old page', 'New'), '<nowiki>[[Old page#Saving]]</nowiki>');
});

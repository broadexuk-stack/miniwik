// Extracts code from index.html so it can be tested without a browser or a build step.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const html = read('index.html');

function between(start, end) {
  const a = html.indexOf(start), b = html.indexOf(end, a);
  if (a < 0 || b < 0) throw new Error(`index.html no longer contains "${start}" … "${end}"`);
  return html.slice(a, b);
}

const WikiParser = new Function(between('// PARSER-START', '// PARSER-END') + '\nreturn WikiParser;')();
const { parsePageText, parseIndexText } = new Function(
  between('// ----- Reading -----', '// Without a folder handle') + '\nreturn { parsePageText, parseIndexText };')();

module.exports = { ROOT, read, html, between, WikiParser, parsePageText, parseIndexText };

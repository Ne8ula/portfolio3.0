// capture-v4: the approved facts, read from the two fact files (never from the page), for the
// data-fact check of every DOM capture and for L5's source column.
//   node docs/redesign-v4/capture-v4/facts.cjs --self-check
const path = require('path');
const fs = require('fs');
const assert = require('assert');
const { root } = require('./lib.cjs');
const ts = require(path.join(root, 'node_modules', 'typescript'));

const FILES = ['lib/projects/catalog.ts', 'lib/portfolio/profile.ts'];
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

/**
 * Every string and number literal of the two files, whitespace-normalised, with where it stands.
 * Returns { strings: Map(text -> ["file:line"]), slugs (catalogue order), titles (slug -> title), profileName }.
 */
function readFacts() {
  const strings = new Map();
  const slugs = [];
  const titles = {};
  let profileName = '';
  for (const file of FILES) {
    const source = ts.createSourceFile(file, fs.readFileSync(path.join(root, file), 'utf8'), ts.ScriptTarget.Latest, true);
    const prop = (object, name) => {
      const p = object.properties.find((q) => ts.isPropertyAssignment(q) && q.name.getText(source) === name);
      return p && ts.isStringLiteralLike(p.initializer) ? p.initializer.text : null;
    };
    const walk = (node) => {
      if (ts.isStringLiteralLike(node) || ts.isNumericLiteral(node)) {
        const text = norm(node.text);
        if (text) strings.set(text, [...(strings.get(text) || []), `${file}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}`]);
      }
      if (ts.isObjectLiteralExpression(node)) {
        const [slug, title, name] = [prop(node, 'slug'), prop(node, 'title'), prop(node, 'name')];
        if (slug && title) { slugs.push(slug); titles[slug] = title; }
        if (file === FILES[1] && name && !profileName) profileName = name;
      }
      ts.forEachChild(node, walk);
    };
    walk(source);
  }
  return { strings, slugs, titles, profileName };
}

function selfCheck() {
  const f = readFacts();
  assert.strictEqual(f.slugs.length, 6, 'six catalogue projects');
  assert.ok(f.slugs.includes('songofmaka') && f.slugs.includes('tencentgames'), 'the two captured projects are in the catalogue');
  assert.ok(f.strings.has(f.titles.songofmaka) && f.profileName && f.strings.has(f.profileName), 'titles and the profile name are fact strings');
}

if (require.main === module) { selfCheck(); const f = readFacts(); console.log(`facts.cjs self-check passed: ${f.strings.size} strings, slugs ${f.slugs.join(', ')}, profile name "${f.profileName}"`); }

module.exports = { FILES, norm, readFacts, selfCheck };

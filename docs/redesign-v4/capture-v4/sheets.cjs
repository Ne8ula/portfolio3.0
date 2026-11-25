// capture-v4: everything made from the captures rather than from the browser: E3 at 320 px, the
// contact sheet, test 17's crop sheets, the L4 side-by-sides, L3, INDEX.md and manifest.json.
//   node docs/redesign-v4/capture-v4/sheets.cjs --self-check
const path = require('path');
const fs = require('fs');
const assert = require('assert');
const { execFileSync } = require('child_process');
const { root, sharp, MARKER, THEMES, wanted, done, absent, missing } = require('./lib.cjs');
const { FILES } = require('./facts.cjs');

const BED = '#E9E5D6';
const INK = '#13251E';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** A small label as an SVG overlay, never wider than `max` px (evidence sheets only, not site furniture). */
const chip = (text, { size = 13, invert = false, max = 4000 } = {}) => {
  const shown = text.slice(0, Math.max(1, Math.floor((max - 16) / (size * 0.62))));
  const w = Math.ceil(shown.length * size * 0.62 + 16);
  const h = size + 12;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${invert ? INK : BED}"/><text x="8" y="${size + 3}" font-family="Consolas, 'Courier New', monospace" font-size="${size}" fill="${invert ? BED : INK}">${esc(shown)}</text></svg>`);
};

/** Tiles of one size on an ink ground, each with its label at the top left. `tiles`: [{ input: file or buffer, label }]. */
async function tileSheet(outFile, tiles, { tw, th, cols }) {
  const gap = 8;
  const layers = [];
  for (const [i, t] of tiles.entries()) {
    const [left, top] = [gap + (i % cols) * (tw + gap), gap + Math.floor(i / cols) * (th + gap)];
    layers.push({ input: await sharp(t.input).resize(tw, th, { fit: 'contain', background: INK }).png().toBuffer(), left, top });
    layers.push({ input: chip(t.label, { max: tw }), left, top });
  }
  await sharp({ create: { width: gap + Math.min(cols, tiles.length) * (tw + gap), height: gap + Math.ceil(tiles.length / cols) * (th + gap), channels: 3, background: INK } }).composite(layers).png().toFile(outFile);
}

/** A derived item follows its source: absent when the source is absent, missing when it failed. Returns the source when captured. */
function follow(run, id, sourceId) {
  const source = run.items.get(sourceId);
  if (source.status === 'captured') return source;
  if (source.status === 'absent') absent(run, id, `${sourceId} is absent: ${source.why}`);
  else missing(run, id, `${sourceId} was not captured${source.why ? `: ${source.why}` : ''}`);
  return null;
}
/** Derived items are made after the browser has closed; one that throws is missing. */
async function derive(run, id, fn) {
  if (!wanted(run, id) || run.items.get(id).status !== 'pending') return;
  try { await fn(); } catch (e) { missing(run, id, e); }
}

/** An E3 frame at 320 px wide (axis 1's silhouette test). */
const small = (run, sourceId) => derive(run, `${sourceId}-320`, async () => {
  const source = follow(run, `${sourceId}-320`, sourceId);
  if (!source) return;
  const file = source.file.replace(/\.png$/, '-320.png');
  await sharp(path.join(run.out, source.file)).resize({ width: 320 }).png().toFile(path.join(run.out, file));
  done(run, `${sourceId}-320`, file, { how: `Resized from ${source.file} to 320 px wide (Lanczos)` });
});

/** One sheet of every E frame captured, all viewports and themes, in ID order, each labelled with its file name. */
const contactSheet = (run) => derive(run, 'contact-sheet', async () => {
  const frames = [...run.items.values()].filter((it) => (it.file || it.diagnosticFile) && /^(E\d|EX-(summary|focus|scroll))/.test(it.id) && !it.id.endsWith('-320'));
  const tiles = frames.flatMap((it) => [].concat(it.file || it.diagnosticFile).map((file) => ({ input: path.join(run.out, file), label: `${it.status === 'captured' ? '' : `${it.status.toUpperCase()} / DIAGNOSTIC `}${file.replace(/\.png$/, '')}` })));
  if (!tiles.length) return absent(run, 'contact-sheet', 'no E frame was captured');
  await tileSheet(path.join(run.out, 'contact-sheet.png'), tiles, { tw: 480, th: 270, cols: 8 });
  done(run, 'contact-sheet', 'contact-sheet.png', { how: `${tiles.length} E, direct-summary, focus and scroll frames, every viewport and theme; old-view diagnostics labelled ABSENT / OLD VIEW, not new-system evidence` });
});

// the baseline's captures of the same four views (docs/redesign-v4/captures/baseline, 1920x1080, both themes)
const BASELINE = { E3: ['cockpit-rest', 'E3-main-V16'], E5c: ['deck-playing', 'E5c-deck-V16'], E6: ['project-page', 'E6-songofmaka-first-V16'], E9: ['fallback-unavailable', 'E9-summary-first-V16'] };
const l4Ids = () => Object.keys(BASELINE).flatMap((k) => THEMES.map((theme) => `L4-${k}-V16-${theme}`));

/** L4: baseline (left) beside the candidate (right), same viewport, labelled. */
async function sideBySides(run) {
  for (const [k, [stem, candidate]] of Object.entries(BASELINE)) {
    for (const theme of THEMES) {
      const id = `L4-${k}-V16-${theme}`;
      await derive(run, id, async () => {
        const candidateItem = run.items.get(`${candidate}-${theme}`);
        const source = candidateItem.diagnosticFile ? { ...candidateItem, file: candidateItem.diagnosticFile } : follow(run, id, `${candidate}-${theme}`);
        if (!source) return;
        const baseline = `${stem}-${theme}-1920x1080.jpg`;
        const [left, right] = [path.join(__dirname, '..', 'captures', 'baseline', baseline), path.join(run.out, source.file)];
        if (!fs.existsSync(left)) throw new Error(`baseline file ${baseline} is not in captures/baseline`);
        const [a, b] = [await sharp(left).metadata(), await sharp(right).metadata()];
        if (a.width !== b.width || a.height !== b.height) throw new Error(`sizes differ: baseline ${a.width}x${a.height}, candidate ${b.width}x${b.height}`);
        const gap = 12;
        const file = `L4-${k}-V16-${source.theme || theme}.png`;
        await sharp({ create: { width: a.width * 2 + gap, height: a.height, channels: 3, background: INK } })
          .composite([
            { input: left, left: 0, top: 0 },
            { input: right, left: a.width + gap, top: 0 },
            { input: chip(`BASELINE  ${baseline}`, { size: 20, invert: true, max: a.width }), left: 0, top: a.height - 32 },
            { input: chip(`${source.diagnosticFile ? 'ABSENT / OLD VIEW' : 'CANDIDATE'} ${run.name}  ${source.file}`, { size: 20, invert: true, max: a.width }), left: a.width + gap, top: a.height - 32 },
          ])
          .png()
          .toFile(path.join(run.out, file));
        done(run, id, file, { candidateStatus: source.status, how: `captures/baseline/${baseline} left, ${source.file} right, both 1920 x 1080 at 100%. ${source.diagnosticFile ? 'OLD VIEW DIAGNOSTIC: the Needle Drop view is absent; this is not evidence that it is built.' : 'Candidate captured.'}` });
      });
    }
  }
}

/** L3: the facts diff against main, by a read-only git command. */
const factsDiff = (run) => derive(run, 'L3-facts', async () => {
  const args = ['diff', 'main', '--', ...FILES];
  const diff = execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  const count = diff ? diff.replace(/\n$/, '').split('\n').length : 0;
  fs.writeFileSync(path.join(run.out, 'L3-facts.diff'), diff);
  done(run, 'L3-facts', 'L3-facts.diff', { how: `Output of git ${args.join(' ')}, read-only, in the working tree: ${count} line(s)`, diffLines: count });
});

/** Test 17's windows: 400 x 300 on a 200 px grid (the last column and row clamped to the frame), kept when they touch a furniture rect. */
function cropGrid(w, h, rects) {
  const steps = (size, span) => { const out = []; for (let v = 0; v + span < size; v += 200) out.push(v); out.push(Math.max(0, size - span)); return out; };
  const windows = [];
  for (const y of steps(h, 300)) for (const x of steps(w, 400)) if (rects.some((r) => r.x < x + 400 && r.x + r.w > x && r.y < y + 300 && r.y + r.h > y)) windows.push({ x, y });
  return windows;
}
const t17Id = (frameId) => `T17-${frameId}`;

/** Test 17: the crops over one captured frame's `data-device` nodes, on a sheet for the reviewer. */
const cropSheet = (run, frameId) => derive(run, t17Id(frameId), async () => {
  const id = t17Id(frameId);
  const source = follow(run, id, frameId);
  if (!source) return;
  const rects = (run.scans[frameId] || { devices: [] }).devices;
  if (!rects.length) return absent(run, id, `${source.file} holds no [data-device] or [data-bar] node: no furniture region to cut`);
  const frame = path.join(run.out, source.file);
  const { width, height } = await sharp(frame).metadata();
  const windows = cropGrid(width, height, rects);
  const tiles = [];
  for (const { x, y } of windows) tiles.push({ input: await sharp(frame).extract({ left: x, top: y, width: Math.min(400, width - x), height: Math.min(300, height - y) }).png().toBuffer(), label: `x ${x} y ${y}` });
  const file = `${id.replace(/-(dark|light)$/, `-${source.theme || '$1'}`)}.png`;
  await tileSheet(path.join(run.out, file), tiles, { tw: 400, th: 300, cols: 8 });
  done(run, id, file, { how: `${windows.length} crops of 400 x 300 at 100% from ${source.file}, on a 200 px grid, kept where they touch one of its ${rects.length} [data-device]/[data-bar] rects; each labelled with its top-left corner in the frame`, crops: windows.length });
});

const git = (...args) => { try { return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim(); } catch { return 'unknown'; } };

/** manifest.json (machine-readable) and INDEX.md. A claim to check against the pixels: only what the script read or did. */
function writeIndex(run, summary) {
  const items = [...run.items.values()];
  const of = (status) => items.filter((it) => it.status === status);
  const counts = Object.fromEntries(['captured', 'absent', 'missing', 'skipped'].map((s) => [s, of(s).length]));
  const head = { branch: git('rev-parse', '--abbrev-ref', 'HEAD'), head: git('rev-parse', '--short', 'HEAD'), dirty: git('status', '--porcelain').split('\n').filter(Boolean).length };
  const scans = Object.entries(run.scans).filter(([id]) => id.endsWith('.png'));
  const factsBad = scans.map(([id, d]) => ({ id, url: d.url, strings: d.facts.filter((s) => !run.facts.has(s)) })).filter((d) => d.strings.length);
  const printEra = scans.filter(([, d]) => Object.keys(d.era).length).map(([id, d]) => ({ id, url: d.url, classes: d.era }));
  const factNodes = scans.reduce((n, [, d]) => n + d.facts.length, 0);
  const manifest = {
    script: MARKER, name: run.name, taken: run.started.toISOString(), base: run.base, ...head, renderer: run.renderer,
    stage: `${run.stage}: ${run.stageWhy}`,
    args: { only: run.only || null, allowAbsent: run.allowAbsent }, seconds: summary.seconds, exit: summary.exit, counts,
    // every required ID -> its file (or files), or "absent" (the build has no such view), or "missing" (the view exists, the capture failed)
    items: Object.fromEntries(items.map((it) => [it.id, it.status === 'captured' ? it.file : it.status])),
    detail: Object.fromEntries(items.map(({ id, ...rest }) => [id, rest])),
    extras: run.extras,
    checks: { darkDefault: run.darkDefault, h11: scans.map(([id, d]) => ({ id, pointers: d.pointers, idleCues: d.idleCues })), domFrames: scans.length, factNodes, factsNotInTheFactFiles: factsBad, printEraNodes: printEra },
    errors: run.errors, notes: run.notes,
  };
  fs.writeFileSync(path.join(run.out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

  const cell = (s) => String(s === undefined || s === null ? '' : s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const state = (it) => (it.url ? `url ${it.url}${it.shot ? `, data-shot ${it.shot}` : ''}${it.busy ? `, busy ${it.busy}` : ''}${it.weather ? `, weather ${it.weather}` : ''}${it.timed ? ', TIMED frame (a moment, not a rest state)' : ''}${it.theme === 'unthemed' ? ', UNTHEMED page (no data-theme)' : ''}` : '');
  const listed = new Set(['INDEX.md', 'manifest.json', ...items.flatMap((it) => [].concat(it.file || it.diagnosticFile || [])), ...run.extras.map((e) => e.file)]);
  const stray = fs.readdirSync(run.out).filter((file) => !listed.has(file));
  const lost = [...listed].filter((file) => !fs.existsSync(path.join(run.out, file)));
  const lines = [
    `# Captures: ${run.name}`,
    '',
    `- Taken: ${run.started.toISOString()} against ${run.base} (dev server), branch ${head.branch}, HEAD ${head.head}${head.dirty ? ` with ${head.dirty} uncommitted file(s) in the working tree` : ''}`,
    `- WebGL renderer: \`${run.renderer || 'not read'}\``,
    `- Script: \`node docs/redesign-v4/${MARKER} ${summary.argv}\`; ran ${summary.seconds} s; exit code ${summary.exit}`,
    `- The stage (\`[data-nd-stage]\` on /): ${manifest.stage}`,
    `- Result: ${counts.captured} captured, ${counts.absent} absent, ${counts.missing} missing${counts.skipped ? `, ${counts.skipped} skipped by --only` : ''}. The same mapping, machine-readable: \`manifest.json\``,
    '- Files are `<ID>-<state>-<viewport>-<theme>.png` (V16 1920x1080, V21 3440x1440, V32 3840x1080), PNG, device scale factor 1. A page with no `<html data-theme>` has one rendering: it is filed once, in the dark slot, with `unthemed` in place of the theme, and its light slot is absent',
    '- The only thing hidden on a page is the Next.js dev indicator (`nextjs-portal`)',
    '',
    '## Missing: the view exists, the capture failed',
    '',
    ...(of('missing').length ? of('missing').map((it) => `- ${it.id}: ${it.why}`) : ['- none']),
    '',
    '## Absent: the build has no such view',
    '',
    ...(of('absent').length ? of('absent').map((it) => `- ${it.id}: ${it.why}${it.diagnosticFile ? `; old-view diagnostic: ${it.diagnosticFile}` : ''}`) : ['- none']),
    '',
    '## Captured',
    '',
    '| ID | File | State at the frame | How it was reached |',
    '|---|---|---|---|',
    ...of('captured').flatMap(it => [].concat(it.file).map(file => `| ${it.id} | ${cell(file)} | ${cell(state(run.scans[file] || it))} | ${cell(file.replace(/\.png$/, '').replace(/-/g, ' '))}: ${cell(it.how)} |`)),
    '',
    '## Checks over every DOM capture',
    '',
    `- H11 diagnostic (not a score): E3 idle cue nodes ${scans.filter(([id, d]) => /^E3-/.test(id) && d.idleCues).map(([id, d]) => `${id}=${d.idleCues}`).join(', ') || 'none'}; one [data-pointer] per captured view: ${scans.filter(([, d]) => d.pointers !== 1).map(([id, d]) => `${id}=${d.pointers}`).join(', ') || `yes (${scans.length} views)`}.`,
    `- Dark-default diagnostic (not a score): ${run.darkDefault ? `${run.darkDefault.pass ? 'PASS' : 'FAIL'}; empty storage=${run.darkDefault.stored === null}, data-theme=${run.darkDefault.theme}, colorScheme=dark` : 'not checked'}.`,
    `- Facts (H6, test 34): ${factNodes} \`data-fact\` node(s) read across ${scans.length} DOM frames, including diagnostics, logs and bars; each must exactly equal a string in PROJECTS or PROFILE from ${FILES.join(' or ')} (no whitespace or case normalization). ${factsBad.length ? 'NOT IN THE FACT FILES:' : factNodes ? 'All equal.' : 'No page carried a `data-fact` node, so nothing was tested.'}`,
    ...factsBad.flatMap((b) => b.strings.map((s) => `  - ${b.id} (${b.url}): "${s}"`)),
    `- Print-era nodes (H8, test 8: \`.sheet-edge\`, classes containing \`perf\`, \`bail\`, \`stub\`): ${printEra.length ? `found in ${printEra.length} capture(s):` : 'none found.'}`,
    ...printEra.map((p) => `  - ${p.id} (${p.url}): ${Object.entries(p.classes).map(([c, n]) => `${c} x ${n}`).join(', ')}`),
    '',
    '## Other files',
    '',
    ...(run.extras.length ? run.extras.map((e) => `- ${e.file}: ${e.what} (for ${e.of})`) : ['- none']),
    ...(lost.length ? [`- listed but not on disk: ${lost.join(', ')}`] : []),
    ...(stray.length ? [`- on disk but not listed: ${stray.join(', ')}`] : []),
    '',
    '## Reading notes',
    '',
    ...run.notes.map((n) => `- ${n}`),
    '- Stills are guarded before and after capture: busy stills are refused/discarded. Manifest transition frames (SEQ, E2, E5b and E11 part-risen) are explicitly exempt; their requested time and observed busy value are recorded, never silently delayed to idle.',
    '- "Real input" means Playwright page.mouse and page.keyboard at viewport coordinates. The weather extras and E3\'s CLEAR hold call `window.__nd.scene.setWeather`; E13 holds the lantern at its swing ends using holdLantern, at one frozen animation time; slab masks are read for L2/E13.',
    '- E3 explicitly moves the pointer to (-100, -100), then requires ten continuous seconds idle.',
    '',
    '## Console and page errors',
    '',
    ...(run.errors.length ? run.errors.map((e) => `- [${e.where}] ${e.type}: ${e.text}`) : ['- none']),
    '',
  ];
  fs.writeFileSync(path.join(run.out, 'INDEX.md'), lines.join('\n'));
  return counts;
}

function selfCheck() {
  assert.deepStrictEqual(cropGrid(1920, 1080, [{ x: 0, y: 0, w: 10, h: 10 }]), [{ x: 0, y: 0 }]);
  assert.deepStrictEqual(cropGrid(1920, 1080, [{ x: 450, y: 350, w: 10, h: 10 }]), [{ x: 200, y: 200 }, { x: 400, y: 200 }]);
  assert.deepStrictEqual(cropGrid(1920, 1080, [{ x: 1900, y: 1070, w: 20, h: 10 }]), [{ x: 1520, y: 780 }], 'the last window is clamped to the frame');
  assert.deepStrictEqual(cropGrid(1920, 1080, []), []);
}

if (require.main === module) { selfCheck(); console.log('sheets.cjs self-check passed'); }

module.exports = { tileSheet, follow, derive, small, contactSheet, sideBySides, l4Ids, factsDiff, cropSheet, t17Id, writeIndex, selfCheck };

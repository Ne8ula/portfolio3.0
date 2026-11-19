// capture-v4: everything made from the captures rather than from the browser. The 320 px and
// 200% derivatives of E3, the contact sheet, the L4 side-by-sides, L3 and the INDEX.md manifest.
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const { root, sharp, MARKER, record, miss } = require('./lib.cjs');

const BED = '#E9E5D6';
const INK = '#13251E';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** A small solid label chip as an SVG overlay (ink on bed, or bed on ink). */
const chip = (text, { size = 16, invert = false } = {}) => {
  const w = Math.ceil(text.length * size * 0.62 + 16);
  const h = size + 12;
  return { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${invert ? INK : BED}"/><text x="8" y="${size + 3}" font-family="Consolas, 'Courier New', monospace" font-size="${size}" fill="${invert ? BED : INK}">${esc(text)}</text></svg>`), w, h };
};

/** E3 at 320 px wide, and the desk region of the 3440 frame at 200%, nearest neighbour. */
async function derivatives(run, restFile, clipFile, clip) {
  await sharp(path.join(run.out, restFile)).resize({ width: 320 }).jpeg({ quality: 80 }).toFile(path.join(run.out, 'E3-320.jpg'));
  record(run, 'E3-320.jpg', 'E3', 'The E3 1920x1080 frame downscaled to 320 px wide (320 x 180)', `Resized from ${restFile} (Lanczos)`);
  if (!clipFile) return;
  await sharp(clipFile).resize({ width: clip.width * 2, height: clip.height * 2, kernel: 'nearest' }).png().toFile(path.join(run.out, 'E3-crop200-3440.png'));
  fs.rmSync(clipFile, { force: true });
  record(run, 'E3-crop200-3440.png', 'E3', `The desk region of E3 at 3440x1440 enlarged 200%, nearest neighbour, lossless (source region x ${clip.x}, y ${clip.y}, ${clip.width} x ${clip.height} px: the stage's plate box plus 24 px)`, 'Lossless clip taken in the same idle moment as E3-rest-3440x1440.jpg, then enlarged');
}

/** One image tiling every E1-E10 capture taken at 1920x1080, in ID order, IDs burned in. */
async function contactSheet(run) {
  const order = ['E1', 'E2', 'E3', 'E4', 'E5a', 'E5b', 'E5c', 'E5d', 'E6', 'E7', 'E8', 'E9', 'E10'];
  const rank = (f) => order.findIndex((id) => f.startsWith(id + '-'));
  const files = [];
  for (const { file } of run.files) {
    if (!/^E\d+[a-d]?-.*\.jpg$/.test(file) || !file.includes('1920x1080') || files.includes(file)) continue;
    const meta = await sharp(path.join(run.out, file)).metadata();
    if (meta.width === 1920 && meta.height === 1080) files.push(file); // first screens only: whole-page captures are taller
  }
  files.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  if (!files.length) return miss(run, 'contact-sheet.jpg', 'no 1920x1080 E captures were written');
  const [tw, th, gap, cols] = [640, 360, 8, 6];
  const rows = Math.ceil(files.length / cols);
  const layers = [];
  for (const [i, file] of files.entries()) {
    const left = gap + (i % cols) * (tw + gap);
    const top = gap + Math.floor(i / cols) * (th + gap);
    layers.push({ input: await sharp(path.join(run.out, file)).resize(tw, th).toBuffer(), left, top });
    layers.push({ input: chip(file.replace(/-1920x1080\.jpg$/, ''), { size: 13 }).input, left, top });
  }
  await sharp({ create: { width: gap + cols * (tw + gap), height: gap + rows * (th + gap), channels: 3, background: INK } }).composite(layers).jpeg({ quality: 80 }).toFile(path.join(run.out, 'contact-sheet.jpg'));
  record(run, 'contact-sheet.jpg', 'E1-E10', `Contact sheet: the ${files.length} E1-E10 first-screen captures at 1920x1080 in ID order, ${cols} per row at 640x360, each labelled with its file name (minus the size)`, `Tiled from: ${files.join(', ')}`);
}

/** L4: baseline (left) beside the candidate (right), same viewport, labelled. */
async function sideBySides(run, pairs) {
  const baseDir = path.join(__dirname, '..', 'captures', 'baseline');
  for (const { id, size, baseline, candidate } of pairs) {
    const out = `L4-${id}-${size}.jpg`;
    try {
      const [left, right] = [path.join(baseDir, baseline), path.join(run.out, candidate || 'not-captured')];
      if (!candidate || !fs.existsSync(right)) throw new Error(`the candidate ${id} ${size} frame was not captured`);
      if (!fs.existsSync(left)) throw new Error(`baseline file ${baseline} is missing`);
      const [a, b] = [await sharp(left).metadata(), await sharp(right).metadata()];
      if (a.width !== b.width || a.height !== b.height) throw new Error(`sizes differ: baseline ${a.width}x${a.height}, candidate ${b.width}x${b.height}`);
      const gap = 12;
      await sharp({ create: { width: a.width * 2 + gap, height: a.height, channels: 3, background: INK } })
        .composite([
          { input: left, left: 0, top: 0 },
          { input: right, left: a.width + gap, top: 0 },
          { input: chip(`BASELINE  ${baseline}`, { size: 20, invert: true }).input, left: 0, top: a.height - 32 },
          { input: chip(`CANDIDATE ${run.name}  ${candidate}`, { size: 20, invert: true }).input, left: a.width + gap, top: a.height - 32 },
        ])
        .jpeg({ quality: 80 })
        .toFile(path.join(run.out, out));
      record(run, out, `L4 (${id})`, `Baseline on the left, candidate on the right, both ${size} at 100% (the image is ${a.width * 2 + gap} x ${a.height} px), each labelled at its bottom-left corner`, `Composited from captures/baseline/${baseline} and ${candidate}`);
    } catch (e) {
      miss(run, out, e.message);
    }
  }
}

/** L3: the facts diff against main, by a read-only git command. */
function factsDiff(run) {
  const args = ['diff', 'main', '--', 'lib/projects/catalog.ts', 'lib/portfolio/profile.ts'];
  const diff = execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  const count = diff ? diff.replace(/\n$/, '').split('\n').length : 0;
  fs.writeFileSync(path.join(run.out, 'L3-facts-diff.txt'), `$ git ${args.join(' ')}\n${diff}\n[${count} line(s) of diff output${count ? '' : ': the two files are identical to main'}]\n`);
  record(run, 'L3-facts-diff.txt', 'L3', `Output of git ${args.join(' ')}: ${count} line(s)`, 'Read-only git command run in the working tree');
  return count;
}

/** The manifest. A claim to check against the pixels: it states only what the script read or did. */
function writeIndex(run, summary) {
  const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const listed = new Set(run.files.map((f) => f.file));
  const onDisk = fs.readdirSync(run.out).filter((f) => f !== 'INDEX.md');
  const stray = onDisk.filter((f) => !listed.has(f));
  const lost = [...listed].filter((f) => !onDisk.includes(f));
  const lines = [
    `# Captures: ${run.name}`,
    '',
    `- Taken: ${run.started.toISOString()} against http://localhost:3000 (dev server), branch ${summary.branch}, HEAD ${summary.head}${summary.dirty ? ` with ${summary.dirty} uncommitted file(s) in the working tree` : ''}`,
    `- WebGL renderer: \`${run.renderer || 'not read'}\``,
    `- Script: \`node docs/redesign-v4/capture-v4.cjs ${run.name}\` (${MARKER}); ran ${summary.seconds} s; exit code ${summary.exit}`,
    `- Files: ${onDisk.length + 1} including this one. JPEG quality 80, device scale factor 1; PNG where a measurement or an enlargement needs lossless pixels`,
    '- One theme: the build ships a single theme, so every "all themes" row of the rubric is this one',
    '- The only thing hidden on the page is the Next.js dev indicator (`nextjs-portal`)',
    `- Projects used: vinyl road ${summary.roadSlug}; second project ${summary.secondSlug}`,
    '',
    '## Files',
    '',
    '| File | Evidence | State shown | How it was reached |',
    '|---|---|---|---|',
    ...run.files.map((f) => `| ${f.file} | ${cell(f.id)} | ${cell(f.state)} | ${cell(f.how)} |`),
    '',
    '## Vinyl road, real mouse input',
    '',
    ...(run.steps.length ? run.steps.map((s) => `- ${s.ok ? 'WORKED' : 'FAILED'}: ${s.name} (${s.detail})`) : ['- not run']),
    `- Inputs from rest to project content: ${summary.inputs}`,
    '',
    '## Evidence not produced',
    '',
    ...(run.missing.length ? run.missing.map((m) => `- ${m.id}: ${m.why}`) : ['- none']),
    ...(lost.length ? [`- listed above but not on disk: ${lost.join(', ')}`] : []),
    ...(stray.length ? [`- on disk but not listed above: ${stray.join(', ')}`] : []),
    '',
    '## Optional probes not produced',
    '',
    'Amendment 03 (C5) probes: E9 at 1280x720, crop-E9-3 to -5, crop-E7-1, crop-E6-3 to -6 with E6-songofmaka-4-form05, M-offline.txt, the unheld entry timing in L1. Not counted in the exit code.',
    '',
    ...(run.optional.length ? run.optional.map((m) => `- ${m.id}: ${m.why}`) : ['- none']),
    '',
    '## Reading notes',
    '',
    ...run.notes.map((n) => `- ${n}`),
    '- "Real mouse" means Playwright page.mouse move and click at viewport coordinates; "direct load" means the URL was typed, with no input after it.',
    '- Timed frames (E2, E5b, E5d-1) are single screenshots of a running animation; the stated milliseconds are the script clock when the screenshot was requested.',
    '- Whole-page files (`*-full-*`) are taller than the viewport and are left out of the contact sheet.',
    '',
    '## Console and page errors',
    '',
    ...(run.errors.length ? run.errors.map((e) => `- [${e.where}] ${e.type}: ${e.text}`) : ['- none']),
    '',
  ];
  fs.writeFileSync(path.join(run.out, 'INDEX.md'), lines.join('\n'));
}

module.exports = { derivatives, contactSheet, sideBySides, factsDiff, writeIndex };

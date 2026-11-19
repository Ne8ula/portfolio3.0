// Redesign v4 round 3 — Engineer A: the harness's blank tape, `objects.carriage` and `anchors().head`.
//   node docs/redesign-v4/spikes/capture-a3-round3.cjs          harness stills, anchor probes and overlay
//   node docs/redesign-v4/spikes/capture-a3-round3.cjs join     the join from `/` (capture-a3-seq.cjs)
// Writes docs/redesign-v4/captures/stage6/a-*.jpg (JPEG q80, device scale factor 1).
// Reuses the dev server on http://localhost:3000. Exit 2 on a software renderer.
const path = require('path');
const fs = require('fs');
process.env.OUT = process.env.OUT || path.join(__dirname, '..', 'captures', 'stage6');
const { harness, jpg, OUT, sharp } = require('./capture-a3.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', '..', 'node_modules', 'playwright'));

const NAMES = { FAF8F0: '.', E9E5D6: 'o', '13251E': '#', C3D8C8: 't', '9DB8A5': 's', EEF2E6: 'r', B9C2B4: '|', '0E9F6E': 'j' };
const r1 = (k, v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v);

async function shot(browser, w, h, query, stem) {
  const { ctx, page, info } = await harness(browser, w, h, query);
  await page.screenshot(jpg(stem));
  const png = await page.screenshot({ type: 'png' });
  const anchors = await page.evaluate(() => window.__feedScene.scene.anchors());
  const { data, info: meta } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const code = (x, y) => {
    const i = (Math.round(y) * meta.width + Math.round(x)) * 3;
    return NAMES[[...data.subarray(i, i + 3)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()] || '?';
  };
  await ctx.close();
  return { info, anchors, png, code };
}

/**
 * Ink pixels on the head panel and on the floor run, sampled through each quad at about 1 px steps, clear of the
 * cut edges and the tear lines (the outer 5% each side, 3% at each end; holes and tear lines are the scene's).
 */
function inkOnPaper({ anchors: a, code }) {
  const { tl, tr, bl, br } = a.head;
  const count = (p00, p10, p01, p11) => {
    const seen = new Set();
    const [nu, nv] = [Math.ceil(Math.hypot(p10.x - p00.x, p10.y - p00.y)), Math.ceil(Math.hypot(p01.x - p00.x, p01.y - p00.y))];
    for (let j = Math.ceil(nv * 0.03); j < nv * 0.97; j++) for (let i = Math.ceil(nu * 0.05); i < nu * 0.95; i++) {
      const [s, t] = [i / nu, j / nv];
      const x = Math.round((p00.x * (1 - s) + p10.x * s) * (1 - t) + (p01.x * (1 - s) + p11.x * s) * t);
      const y = Math.round((p00.y * (1 - s) + p10.y * s) * (1 - t) + (p01.y * (1 - s) + p11.y * s) * t);
      if (code(x, y) === '#') seen.add(y * 8192 + x);
    }
    return seen.size;
  };
  return { head: count(tl, tr, bl, br), floor: count(bl, br, { x: a.sheetLeft, y: a.foldY }, { x: a.sheetRight, y: a.foldY }) };
}

function probe(tag, { info, anchors: a, code }) {
  const { w, u } = info.canvas;
  console.log(`${tag}: renderer ${info.renderer}; canvas ${JSON.stringify(info.canvas)}; camera ${info.camera ? 'yes' : 'MISSING'}; plate ${JSON.stringify(a.plate, r1)}`);
  console.log(`  state ${JSON.stringify(info.state)}; records on screen ${info.records.length}; rows ${JSON.stringify(a.rows)}`);
  console.log(`  anchors.head ${JSON.stringify(a.head, r1)}`);
  console.log(`  objects.carriage ${JSON.stringify(a.objects.carriage, r1)}; foldY ${a.foldY} sheet ${a.sheetLeft}..${a.sheetRight}`);
  // head against the debug shape the stage has been reading
  const s = info.sheetU;
  const want = { tl: s.lip[0], tr: s.lip[1], bl: s.perforation[0], br: s.perforation[1] };
  const off = Math.max(...Object.keys(want).flatMap((k) => [Math.abs(want[k].x * u + w / 2 - a.head[k].x), Math.abs(want[k].y * u - a.head[k].y)]));
  console.log(`  head vs info().sheetU lip / perforation: largest difference ${off.toFixed(4)} px`);
  // each head point: the frame's pixels 14 px either side of it, on the row 3 px inside the panel ('^' marks the anchor's column)
  for (const [k, dy] of [['tl', 3], ['tr', 3], ['bl', -3], ['br', -3]]) {
    const p = a.head[k], y = Math.round(p.y) + dy, x0 = Math.round(p.x);
    let row = '';
    for (let x = x0 - 14; x <= x0 + 14; x++) row += code(x, y);
    console.log(`  head.${k} (${p.x.toFixed(1)}, ${p.y.toFixed(1)}) row y ${y}: ${row}\n${' '.repeat(34 + String(y).length + p.x.toFixed(1).length + p.y.toFixed(1).length)}^`);
  }
  // the carriage: its top face carries one sheet stripe, 60 x 12, on its middle; the anchor should stand in the stripe's middle
  const c = a.objects.carriage, [cx, cy] = [Math.round(c.x), Math.round(c.y)];
  const run = (dx, dy) => { let n = 0; while (n < 200 && code(cx + dx * (n + 1), cy + dy * (n + 1)) === '.') n++; return n; };
  console.log(`  carriage (${c.x.toFixed(1)}, ${c.y.toFixed(1)}): pixel '${code(cx, cy)}' (want '.', the stripe); stripe runs left ${run(-1, 0)} right ${run(1, 0)} up ${run(0, -1)} down ${run(0, 1)} px`);
}

async function overlay(stem, { anchors: a, png }) {
  const dot = (p, label) => `<circle cx="${p.x}" cy="${p.y}" r="5" fill="none" stroke="#FF00C8" stroke-width="1"/><path d="M${p.x - 9} ${p.y}H${p.x + 9}M${p.x} ${p.y - 9}V${p.y + 9}" stroke="#FF00C8" stroke-width="1"/><text x="${p.x + 8}" y="${p.y - 8}" font-family="Consolas, monospace" font-size="12" fill="#FF00C8">${label}</text>`;
  const { tl, tr, bl, br } = a.head;
  const meta = await sharp(png).metadata();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${meta.width}" height="${meta.height}">${dot(tl, 'tl')}${dot(tr, 'tr')}${dot(bl, 'bl')}${dot(br, 'br')}${dot(a.objects.carriage, 'carriage')}</svg>`;
  const marked = await sharp(png).composite([{ input: Buffer.from(svg) }]).png().toBuffer();
  const pad = 60;
  const left = Math.max(0, Math.round(Math.min(tl.x, bl.x)) - pad), top = Math.max(0, Math.round(Math.min(tl.y, a.objects.carriage.y)) - pad);
  const box = { left, top, width: Math.min(meta.width - left, Math.round(Math.max(tr.x, br.x, a.objects.carriage.x)) + pad + 60 - left), height: Math.min(meta.height - top, Math.round(bl.y) + pad - top) };
  await sharp(marked).extract(box).jpeg({ quality: 80 }).toFile(path.join(OUT, `${stem}.jpg`));
  console.log(`  ${stem}.jpg: crop origin ${box.left},${box.top} ${box.width}x${box.height}`);
}

async function stills(browser) {
  const blank = await shot(browser, 1920, 1080, 'v=1&tape=blank', 'a-harness-blank-1920x1080');
  probe('blank 1920x1080', blank);
  console.log(`  ink px on the paper: ${JSON.stringify(inkOnPaper(blank))}`);
  await overlay('a-anchors-overlay-1920x1080', blank);
  const name = await shot(browser, 1920, 1080, 'v=1', 'a-harness-name-1920x1080');
  console.log(`name 1920x1080: state ${JSON.stringify(name.info.state)}; ink px on the paper: ${JSON.stringify(inkOnPaper(name))}`);
  const small = await shot(browser, 1280, 720, 'v=1&tape=blank', 'a-harness-blank-1280x720');
  probe('blank 1280x720', small);
  console.log(`  ink px on the paper: ${JSON.stringify(inkOnPaper(small))}`);
  await overlay('a-anchors-overlay-1280x720', small);
  // the carriage anchor follows the carriage
  const { ctx, page } = await harness(browser, 1920, 1080, 'v=1&tape=blank');
  const moved = await page.evaluate(() => { const s = window.__feedScene.scene; s.carriageAt(1); const left = s.anchors().objects.carriage; s.carriageAt(0); return { left, parked: s.anchors().objects.carriage }; });
  console.log(`carriageAt(1) -> ${JSON.stringify(moved.left, r1)}; carriageAt(0) -> ${JSON.stringify(moved.parked, r1)}`);
  await ctx.close();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  try {
    if (process.argv[2] === 'join') await require('./capture-a3-seq.cjs').join(browser);
    else await stills(browser);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });

// Redesign v4, stage 1b (frame recomposition): home captures for both variants.
//   node docs/redesign-v4/spikes/capture-1b.cjs            full set, v1 and v2
//   ONLY=v1 QUICK=1 node docs/redesign-v4/spikes/capture-1b.cjs   1920x1080 of one variant
// Writes docs/redesign-v4/captures/stage1b/<v1|v2>-*.jpg (JPEG q80, device scale
// factor 1). Reuses the dev server on http://localhost:3000. Exit 2 on a software renderer.
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..', '..', '..');
const { chromium } = require(path.join(root, 'node_modules', 'playwright'));
const sharp = require(path.join(root, 'node_modules', 'sharp'));

const BASE = 'http://localhost:3000';
const OUT = process.env.OUT || path.join(__dirname, '..', 'captures', 'stage1b');
const VARIANTS = ['v1', 'v2'].filter((v) => !process.env.ONLY || process.env.ONLY === v);
const VIEWPORTS = process.env.QUICK ? [[1920, 1080]] : [[1920, 1080], [3440, 1440], [3840, 1080], [1280, 720]];
const SOFTWARE = /swiftshader|software|llvmpipe|basic render|no webgl|no debug/i;
const jpg = (file) => ({ path: path.join(OUT, file), type: 'jpeg', quality: 80 });

async function open(browser, variant, w, h, query = '') {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  // Hidden: the Next.js dev indicator (tooling, not part of the page).
  await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    s.textContent = 'nextjs-portal{display:none!important}';
    document.head.appendChild(s);
  }));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('  pageerror:', e.message.slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('  console.' + m.type() + ':', m.text().slice(0, 300)); });
  await page.goto(`${BASE}/?v=${variant.slice(1)}${query}`, { waitUntil: 'load', timeout: 120000 });
  const ready = await page.waitForSelector('[data-feed-ready="true"]', { timeout: 30000 }).then(() => true, () => false);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  return { ctx, page, ready };
}

const measure = () => {
  const q = (s) => document.querySelector(s);
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
  const stage = q('[data-feed-stage]');
  const gl = document.createElement('canvas').getContext('webgl2');
  const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
  const tabs = [...document.querySelectorAll('nav[aria-label="Sheets"] a')];
  return {
    renderer: gl ? (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'no debug info') : 'no webgl',
    scene: stage && stage.dataset.scene, state: stage && stage.dataset.feedState, variant: stage && stage.dataset.feedVariant,
    anchors: stage && stage.dataset.anchors ? JSON.parse(stage.dataset.anchors) : null,
    sheet: r(q('[data-feed-sheet]')), lip: r(q('[data-feed-lip]')), h1: r(q('[data-feed-lip] h1')), h1Text: q('h1') && q('h1').textContent,
    cue: r(q('[data-feed-cue]')), cueText: q('[data-feed-cue]') && q('[data-feed-cue]').textContent, cues: document.querySelectorAll('[data-feed-cue]').length,
    tabs: tabs.map((t) => ({ ...r(t), text: t.textContent.trim(), overflow: t.scrollWidth > t.clientWidth })),
    bail: r(q('header')),
    doc: { w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight, vw: innerWidth, vh: innerHeight },
  };
};

// Pixel truth across J: the rows just above (3D) and just below (DOM), as a map of the palette, at both edges.
async function joinRows(page, m) {
  const { data, info } = await sharp(await page.screenshot({ type: 'png' })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const code = (x, y) => {
    const i = (y * info.width + x) * 3;
    const [r, g, b] = data.subarray(i, i + 3);
    const near = (h) => Math.abs(r - parseInt(h.slice(0, 2), 16)) + Math.abs(g - parseInt(h.slice(2, 4), 16)) + Math.abs(b - parseInt(h.slice(4, 6), 16)) <= 3;
    return near('FAF8F0') ? '.' : near('E9E5D6') ? 'o' : near('13251E') ? '#' : near('B9C2B4') ? '|' : near('DADDD2') ? ':' : '?';
  };
  const u = m.sheet.w / 760;
  const J = Math.round(m.sheet.y);
  const span = Math.ceil(34 * u) + 4;
  const rows = [];
  for (let y = J - Math.ceil(40 * u); y < J + Math.ceil(40 * u); y++) {
    let left = '', right = '';
    for (let x = Math.round(m.sheet.x) - 3; x < Math.round(m.sheet.x) + span; x++) left += code(x, y);
    for (let x = Math.round(m.sheet.r) - span; x < Math.round(m.sheet.r) + 3; x++) right += code(x, y);
    rows.push({ y, left, right });
  }
  // Continuity test: the marks repeat every lcm(24u hole pitch, 10 px dash) rows, so a 3D row just above J
  // must equal the DOM row one period below it, pixel class for pixel class.
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const pitch = Math.round(24 * u);
  const period = (pitch * 10) / gcd(pitch, 10);
  let bad = 0;
  const out = [];
  const N = Math.floor(13 * u); // the 3D sheet's flat run above J (30 mm, about 15u)
  const all = [];
  for (let y = J - N; y < J; y++) {
    const row = (yy) => { let left = '', right = ''; for (let x = Math.round(m.sheet.x); x < Math.round(m.sheet.x) + span; x++) left += code(x, yy); for (let x = Math.round(m.sheet.r) - span; x < Math.round(m.sheet.r); x++) right += code(x, yy); return { left, right }; };
    const a3 = row(y), dom = row(y + period);
    all.push(a3);
    if (a3.left !== dom.left || a3.right !== dom.right) { bad++; if (out.length < 4) out.push(`   row ${y} (3D) vs ${y + period} (DOM)
     3D  ${a3.left}   ${a3.right}
     DOM ${dom.left}   ${dom.right}`); }
  }
  return { bad, of: N, period, sample: out.join('\n'), rows };
}

async function capture(browser, variant) {
  for (const [w, h] of VIEWPORTS) {
    const { ctx, page, ready } = await open(browser, variant, w, h);
    const m = await page.evaluate(measure);
    if (SOFTWARE.test(m.renderer)) { console.error('Software/absent WebGL renderer:', m.renderer); process.exit(2); }
    const stem = `${variant}-home-${w}x${h}`;
    await page.screenshot(jpg(`${stem}.jpg`));
    const u = m.sheet.w / 760;
    console.log(`\n== ${stem}  ready=${ready} scene=${m.scene} state=${m.state} variant=${m.variant} u=${u.toFixed(4)}`);
    console.log('   renderer:', m.renderer);
    console.log(`   sheet x ${m.sheet.x}..${m.sheet.r} w ${m.sheet.w}; J y ${m.sheet.y} (${(m.sheet.y / u).toFixed(1)}u); anchors dY ${(m.anchors.foldY - m.sheet.y).toFixed(2)} dL ${(m.anchors.sheetLeft - m.sheet.x).toFixed(2)} dR ${(m.anchors.sheetRight - m.sheet.r).toFixed(2)}`);
    console.log(`   plate top ${m.anchors.plate.top.toFixed(1)}px (bail bottom ${m.bail.b}px), left ${m.anchors.plate.left.toFixed(1)}, right ${m.anchors.plate.right.toFixed(1)}, bottom ${m.anchors.plate.bottom.toFixed(1)}`);
    console.log(`   h1 "${m.h1Text}" ${m.h1 ? `${m.h1.w.toFixed(0)}x${m.h1.h.toFixed(0)} at y ${m.h1.y.toFixed(0)}` : ''}; lip h ${m.lip.h.toFixed(1)} bottom ${m.lip.b.toFixed(1)} (viewport ${h})`);
    console.log(`   cue x${m.cues} "${m.cueText}" x ${m.cue.x.toFixed(0)}..${m.cue.r.toFixed(0)} y ${m.cue.y.toFixed(0)}..${m.cue.b.toFixed(0)}`);
    console.log(`   tabs ${m.tabs.length}: x ${m.tabs[0].x.toFixed(1)}..${m.tabs[0].r.toFixed(1)}, y ${m.tabs[0].y.toFixed(1)}..${m.tabs[6].b.toFixed(1)}; below viewport: ${m.tabs.filter((t) => t.b > h).length}; text overflow: ${m.tabs.filter((t) => t.overflow).map((t) => t.text).join(' | ') || 'none'}`);
    console.log(`   doc ${m.doc.w}x${m.doc.h}, horizontal overflow: ${m.doc.w > m.doc.vw}`);
    const j = await joinRows(page, m);
    console.log(`   join continuity: ${j.bad} of the ${j.of} 3D rows above J differ from the DOM row one period (${j.period} px) below`);
    if (j.sample) console.log(j.sample);
    if (w === 1920) {
      await sharp(path.join(OUT, `${stem}.jpg`)).resize({ width: 320 }).jpeg({ quality: 80 }).toFile(path.join(OUT, `${variant}-home-320.jpg`));
      const png = await page.screenshot({ type: 'png' });
      // ~800x600 at 100% around crate, deck and print bridge
      const cx = Math.round((m.anchors.crate.x + m.anchors.deck.x) / 2 + 120), cy = Math.round(m.anchors.deck.y + 60);
      const c1 = { left: Math.max(0, cx - 400), top: Math.max(0, cy - 300), width: 800, height: 600 };
      await sharp(png).extract(c1).jpeg({ quality: 80 }).toFile(path.join(OUT, `${variant}-crop100.jpg`));
      // 200% nearest-neighbour crop of the join at the sheet's left edge (real pixels, not resampled)
      const c2 = { left: Math.max(0, Math.round(m.sheet.x) - 120), top: Math.max(0, Math.round(m.sheet.y) - 150), width: 400, height: 300 };
      await sharp(await sharp(png).extract(c2).toBuffer()).resize({ width: 800, kernel: 'nearest' }).jpeg({ quality: 80 }).toFile(path.join(OUT, `${variant}-join-crop200.jpg`));
      console.log(`   crop100 origin ${c1.left},${c1.top}; join-crop200 origin ${c2.left},${c2.top} (400x300 -> 800x600), J at crop y ${(Math.round(m.sheet.y) - c2.top) * 2}`);
      await page.screenshot({ ...jpg(`${variant}-fullpage-1920x1080.jpg`), fullPage: true });
      if (process.env.ROWS) for (const r of j.rows) console.log(String(r.y).padStart(6), r.left, '  ', r.right);
    }
    await ctx.close();
  }
  if (!process.env.QUICK) {
    // S2 must still render the project head in the lip
    const { ctx, page } = await open(browser, variant, 1920, 1080, '&record=tencentgames');
    const s2 = await page.evaluate(() => ({ state: document.querySelector('[data-feed-stage]').dataset.feedState, lip: document.querySelector('[data-feed-lip]').dataset.feedLip, h1: document.querySelector('[data-feed-lip] h1')?.textContent, cues: document.querySelectorAll('[data-feed-cue]').length, lipBottom: document.querySelector('[data-feed-lip]').getBoundingClientRect().bottom }));
    console.log(`\n== ${variant} /?record=tencentgames`, JSON.stringify(s2));
    await page.screenshot(jpg(`${variant}-record-1920x1080.jpg`));
    await ctx.close();
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  try { for (const v of VARIANTS) await capture(browser, v); } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exit(3); });

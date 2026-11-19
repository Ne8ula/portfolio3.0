// Redesign v4 build stage 3 — Engineer A captures (scene: the still, then states and motion).
//   node docs/redesign-v4/spikes/capture-a3.cjs rest      rest and loaded stills, all viewports, crops
//   node docs/redesign-v4/spikes/capture-a3.cjs quick     1920x1080 rest only (+ crop, numbers)
//   node docs/redesign-v4/spikes/capture-a3.cjs seq       ordered frames of the motion (see capture-a3-seq.cjs)
//   node docs/redesign-v4/spikes/capture-a3.cjs join      the join from `/` (the stage's real DOM sheet)
// Writes docs/redesign-v4/captures/stage3/a-*.jpg (JPEG q80, device scale factor 1) from the
// harness route /v4-scene with a mock lip. Reuses the dev server on http://localhost:3000.
// Exit 2 on a software renderer.
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..', '..', '..');
const { chromium } = require(path.join(root, 'node_modules', 'playwright'));
const sharp = require(path.join(root, 'node_modules', 'sharp'));

const BASE = 'http://localhost:3000';
const OUT = process.env.OUT || path.join(__dirname, '..', 'captures', 'stage3');
const SOFTWARE = /swiftshader|software|llvmpipe|basic render|no webgl|no debug/i;
const EXPECT = { top: 'C3D8C8', light: 'FAF8F0', jade: '0E9F6E', sheet: 'FAF8F0', ink: '13251E', bed: 'E9E5D6' };
const mode = process.argv[2] || 'rest';
const jpg = (stem) => ({ path: path.join(OUT, `${stem}.jpg`), type: 'jpeg', quality: 80 });
const r1 = (k, v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v);

async function open(browser, w, h, query = '', route = '/v4-scene') {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  // Hidden: Next.js dev tooling; it is not the page.
  await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    s.textContent = 'nextjs-portal{display:none!important}';
    document.head.appendChild(s);
  }));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('  pageerror:', e.message.slice(0, 400)));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('  console.' + m.type() + ':', m.text().slice(0, 400)); });
  await page.goto(`${BASE}${route}${query ? '?' + query : ''}`, { waitUntil: 'load', timeout: 120000 });
  return { ctx, page };
}

async function harness(browser, w, h, query = 'lip=1') {
  const { ctx, page } = await open(browser, w, h, query);
  await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
  await page.waitForTimeout(500);
  const info = await page.evaluate(() => window.__feedScene.info());
  if (SOFTWARE.test(info.renderer)) { console.error('Software/absent WebGL renderer:', info.renderer); process.exit(2); }
  return { ctx, page, info };
}

// largest distance of a polyline's points from the circle fitted to them (Kasa fit), px
function arcDeviation(points) {
  const n = points.length;
  const mx = points.reduce((s, p) => s + p.x, 0) / n, my = points.reduce((s, p) => s + p.y, 0) / n;
  let suu = 0, suv = 0, svv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0;
  for (const p of points) { const u = p.x - mx, v = p.y - my; suu += u * u; suv += u * v; svv += v * v; suuu += u * u * u; svvv += v * v * v; suvv += u * v * v; svuu += v * u * u; }
  const det = suu * svv - suv * suv;
  if (Math.abs(det) < 1e-9) return { r: Infinity, dev: 0 };
  const uc = (0.5 * (suuu + suvv) * svv - 0.5 * (svvv + svuu) * suv) / det, vc = (0.5 * (svvv + svuu) * suu - 0.5 * (suuu + suvv) * suv) / det;
  const r = Math.sqrt(uc * uc + vc * vc + (suu + svv) / n);
  return { r, dev: Math.max(...points.map((p) => Math.abs(Math.hypot(p.x - mx - uc, p.y - my - vc) - r))) };
}

function report(stem, info) {
  const s = info.sheetU;
  const near = arcDeviation(s.near), far = arcDeviation(s.far);
  console.log(`${stem}: rows H ${info.rows.H} F ${info.rows.F}; J ${info.fold.yU.toFixed(1)}u, sheet ${info.fold.widthU.toFixed(1)}u; desk top front edge ${info.deskTopFrontEdgeU.toFixed(1)}u at ${info.deskTopFrontEdgeDeg.toFixed(1)} deg; plate top ${info.plateU.top.toFixed(1)}u, left ${info.plateU.left.toFixed(0)}u, right ${info.plateU.right.toFixed(0)}u (from centre)`);
  console.log(`  name baseline ${info.nameBaselineDeg.toFixed(1)} deg, perforation ${info.perforationDeg.toFixed(1)} deg; single-arc deviation perforation->J: near edge ${near.dev.toFixed(1)}u (r ${near.r.toFixed(0)}u), far edge ${far.dev.toFixed(1)}u (r ${far.r.toFixed(0)}u); lift caps ${info.liftCapsMm.join(', ')} mm`);
}

async function hexCheck(page, info) {
  // one-print rule: flat spots must carry the palette hexes byte for byte (lossless PNG, not the JPEG)
  const { data, info: meta } = await sharp(await page.screenshot({ type: 'png' })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => { const i = (Math.round(y) * meta.width + Math.round(x)) * 3; return [...data.subarray(i, i + 3)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase(); };
  for (const [name, p] of Object.entries({ ...info.probes, bed: { x: 8, y: 8 } })) {
    const got = at(p.x, p.y);
    console.log(`  hex ${name.padEnd(6)} #${got} ${got === EXPECT[name] ? 'ok' : 'MISMATCH, want #' + EXPECT[name]}`);
  }
}

async function crops(page, info, stem) {
  const png = await page.screenshot({ type: 'png' });
  const o = info.anchors.objects;
  // ~800x600 at 100% around crate, deck and print bridge
  const cx = Math.round((o.crate.x + o.deck.x) / 2 + 120), cy = Math.round(o.deck.y + 90);
  await sharp(png).extract({ left: Math.max(0, cx - 400), top: Math.max(0, cy - 300), width: 800, height: 600 }).jpeg({ quality: 80 }).toFile(path.join(OUT, `${stem}-crop100.jpg`));
  // 200% nearest-neighbour: the landing and the roll at the sheet's near edge (real pixels, not resampled)
  const c2 = { left: Math.max(0, Math.round(info.anchors.sheetLeft) - 150), top: Math.max(0, Math.round(info.anchors.foldY) - 220), width: 400, height: 300 };
  await sharp(await sharp(png).extract(c2).toBuffer()).resize({ width: 800, kernel: 'nearest' }).jpeg({ quality: 80 }).toFile(path.join(OUT, `${stem}-landing-crop200.jpg`));
}

async function rest(browser, quick) {
  const views = quick ? [[1920, 1080]] : [[1920, 1080], [1280, 720], [3440, 1440], [3840, 1080]];
  let renderer = '';
  for (const [w, h] of views) {
    const { ctx, page, info } = await harness(browser, w, h);
    renderer = info.renderer;
    const stem = `a-rest-${w}x${h}`;
    await page.screenshot(jpg(stem));
    report(stem, info);
    if (w === 1920) {
      console.log(JSON.stringify({ camera: info.camera, sheetU: { lip: info.sheetU.lip, perforation: info.sheetU.perforation, roll: info.sheetU.roll }, plateU: info.plateU }, r1));
      await sharp(path.join(OUT, `${stem}.jpg`)).resize({ width: 320 }).jpeg({ quality: 80 }).toFile(path.join(OUT, 'a-rest-320.jpg'));
      await crops(page, info, 'a-rest');
      await hexCheck(page, info);
    }
    await ctx.close();
  }
  if (!quick || process.env.LOADED) {
    for (const [w, h] of [[1920, 1080], [1280, 720]]) {
      const { ctx, page, info } = await harness(browser, w, h, 'lip=1&record=2');
      await page.screenshot(jpg(`a-loaded-${w}x${h}`));
      if (w === 1920) await crops(page, info, 'a-loaded');
      await ctx.close();
    }
  }
  console.log('WebGL renderer:', renderer);
}

module.exports = { open, harness, jpg, OUT, SOFTWARE, sharp, path, report, crops, hexCheck };

if (require.main === module) (async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  try {
    if (mode === 'rest' || mode === 'quick') await rest(browser, mode === 'quick');
    else if (mode === 'seq') await require('./capture-a3-seq.cjs').seq(browser);
    else if (mode === 'join') await require('./capture-a3-seq.cjs').join(browser);
    else console.error('unknown mode', mode);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });

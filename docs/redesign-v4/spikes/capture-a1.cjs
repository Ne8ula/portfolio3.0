// Redesign v4 build stage 1 — Engineer A capture (A1: the rest-state still).
//   node docs/redesign-v4/spikes/capture-a1.cjs            full set
//   QUICK=1 node docs/redesign-v4/spikes/capture-a1.cjs    1920x1080 rest + crops only
//   ALT="pitch=30" node ...                                also writes a-alt-1920x1080.jpg
// Writes docs/redesign-v4/captures/stage1/a-*.jpg (JPEG q80, device scale factor 1).
// Reuses the dev server on http://localhost:3000. Exit 2 on a software renderer.
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..', '..', '..');
const { chromium } = require(path.join(root, 'node_modules', 'playwright'));
const sharp = require(path.join(root, 'node_modules', 'sharp'));

const BASE = 'http://localhost:3000/v4-scene';
const OUT = path.join(__dirname, '..', 'captures', 'stage1');
const SOFTWARE = /swiftshader|software|llvmpipe|basic render|no webgl|no debug/i;
const EXPECT = { top: 'C3D8C8', light: 'FAF8F0', jade: '0E9F6E', jadeShade: '0E9F6E', sheet: 'FAF8F0', topShade: '9DB8A5', ink: '13251E', bed: 'E9E5D6' };

// [file stem, query, width, height, extras]
const SHOTS = [
  ['a-rest-1920x1080', '', 1920, 1080, { small: 'a-rest-320', crops: 'a-rest', hex: true, log: true }],
  ...(process.env.QUICK ? [] : [
    ['a-rest-3440x1440', '', 3440, 1440, {}],
    ['a-rest-3840x1080', '', 3840, 1080, {}],
    ['a-rest-1280x720', '', 1280, 720, {}],
    ['a-debug-1920x1080', 'debug=1', 1920, 1080, {}],
    ['a-lip-1920x1080', 'lip=1', 1920, 1080, {}],
    ['a-yaw28-1920x1080', 'yaw=28', 1920, 1080, { small: 'a-yaw28-320' }],
  ]),
  ...(process.env.ALT ? [['a-alt-1920x1080', process.env.ALT, 1920, 1080, { small: 'a-alt-320' }]] : []),
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  let renderer = 'unknown';
  try {
    for (const [stem, query, w, h, extra] of SHOTS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      // Hidden: Next.js dev tooling and whatever chrome the root layout carries; neither is the scene.
      await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
        const s = document.createElement('style');
        s.textContent = 'nextjs-portal,[data-hud="accessibility-trigger"]{display:none!important}';
        document.head.appendChild(s);
      }));
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log('  pageerror:', e.message));
      page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('  console.' + m.type() + ':', m.text().slice(0, 600)); });
      await page.goto(`${BASE}${query ? '?' + query : ''}`, { waitUntil: 'load', timeout: 120000 });
      await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
      await page.waitForTimeout(400);
      const info = await page.evaluate(() => window.__feedScene.info);
      renderer = info.renderer;
      if (SOFTWARE.test(renderer)) { console.error('Software/absent WebGL renderer:', renderer); process.exit(2); }
      const file = path.join(OUT, `${stem}.jpg`);
      await page.screenshot({ path: file, type: 'jpeg', quality: 80 });
      console.log(`${stem}.jpg  edge ${info.frontEdge.spanU.toFixed(1)}u at y ${info.frontEdge.yU.toFixed(1)}u, fold y ${info.fold.yU.toFixed(1)}u, sheet ${info.sheet.widthAtFoldU.toFixed(1)}u`);
      if (extra.log) console.log(JSON.stringify({ ...info, anchors: undefined, probes: undefined }, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v), 1));
      if (extra.small) await sharp(file).resize({ width: 320 }).jpeg({ quality: 80 }).toFile(path.join(OUT, `${extra.small}.jpg`));
      if (extra.crops) {
        // ~800x600 at 100% around lamp, deck and gantry
        const o = info.anchors.objects;
        const left = Math.max(0, Math.min(w - 800, Math.round((o.deck.x + o.lamp.x) / 2 - 400)));
        const top = Math.max(0, Math.min(h - 600, Math.round(o.deck.y - 250)));
        const crop = await sharp(file).extract({ left, top, width: 800, height: 600 }).toBuffer();
        await sharp(crop).jpeg({ quality: 80 }).toFile(path.join(OUT, `${extra.crops}-crop100.jpg`));
        // nearest-neighbour so the 200% shows the real pixels, not a resampling of them
        await sharp(crop).resize({ width: 1600, kernel: 'nearest' }).jpeg({ quality: 80 }).toFile(path.join(OUT, `${extra.crops}-crop200.jpg`));
        console.log(`  crops at ${left},${top}`);
      }
      if (extra.hex) {
        // one-print rule: flat spots must carry the palette hexes byte for byte (lossless PNG, not the JPEG)
        const { data, info: meta } = await sharp(await page.screenshot({ type: 'png' })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        const at = (x, y) => { const i = (Math.round(y) * meta.width + Math.round(x)) * 3; return [...data.subarray(i, i + 3)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase(); };
        const probes = { ...info.probes, bed: { x: 8, y: 8 } };
        for (const [name, p] of Object.entries(probes)) {
          const got = at(p.x, p.y);
          console.log(`  hex ${name.padEnd(9)} #${got} ${got === EXPECT[name] ? 'ok' : 'MISMATCH, want #' + EXPECT[name]}`);
        }
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
  console.log('WebGL renderer:', renderer);
})().catch((e) => { console.error(e); process.exit(3); });

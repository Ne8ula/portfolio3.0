// Redesign v4 treatment spike capture.
//   node docs/redesign-v4/spikes/capture-spike.cjs [treatment ...]
// Writes docs/redesign-v4/captures/spike-b/<treatment>-<WxH|320|crop100|crop200>.jpg
// Reuses the dev server on http://localhost:3000. Exit 2 on a software renderer.
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..', '..', '..');
const { chromium } = require(path.join(root, 'node_modules', 'playwright'));
const sharp = require(path.join(root, 'node_modules', 'sharp'));

const BASE = 'http://localhost:3000';
const OUT = path.join(__dirname, '..', 'captures', 'spike-b');
const TREATMENTS = process.argv.slice(2).length ? process.argv.slice(2) : ['screen', 'line', 'hybrid'];
// QUICK=1 captures 1920x1080 only (for iterating)
const VIEWPORTS = process.env.DSF ? [[1920 / Number(process.env.DSF), 1080 / Number(process.env.DSF)]] : process.env.QUICK ? [[1920, 1080]] : [[1920, 1080], [3440, 1440], [3840, 1080]];
// DSF=1.5 re-runs the 1920x1080 device-pixel frame at a fractional device scale factor
// (supplementary evidence, written as <treatment>-dsf<DSF>-<device WxH>.jpg, no crops)
const DSF = Number(process.env.DSF || 1);
const SOFTWARE = /swiftshader|software|llvmpipe|basic render|no webgl|no debug/i;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  let renderer = 'unknown';
  try {
    for (const t of TREATMENTS) {
      for (const [w, h] of VIEWPORTS) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: DSF });
        // Hidden: the Next.js dev indicator (tooling) and the root layout's fixed
        // ACCESSIBILITY trigger (old chrome, not part of the treatment under test).
        await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
          const s = document.createElement('style');
          s.textContent = 'nextjs-portal,[data-hud="accessibility-trigger"]{display:none!important}';
          document.head.appendChild(s);
        }));
        const page = await ctx.newPage();
        page.on('pageerror', (e) => console.log('  pageerror:', e.message));
        page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('  console.' + m.type() + ':', m.text().slice(0, 400)); });
        await page.goto(`${BASE}/v4-spike?t=${t}`, { waitUntil: 'load', timeout: 120000 });
        await page.waitForFunction(() => window.__v4spike && window.__v4spike.ready, null, { timeout: 60000 });
        await page.waitForTimeout(400);
        const info = await page.evaluate(() => window.__v4spike);
        renderer = info.renderer;
        if (SOFTWARE.test(renderer)) { console.error('Software/absent WebGL renderer:', renderer); process.exit(2); }
        const file = path.join(OUT, DSF === 1 ? `${t}-${w}x${h}.jpg` : `${t}-dsf${DSF}-${Math.round(w * DSF)}x${Math.round(h * DSF)}.jpg`);
        await page.screenshot({ path: file, type: 'jpeg', quality: 80 });
        console.log(`${t}-${w}x${h}.jpg  desk ${info.desk.width.toFixed(0)}px wide, centre ${(info.desk.cx * 100).toFixed(1)}% x / ${(info.desk.cy * 100).toFixed(1)}% y`);
        if (w === 1920 && DSF === 1) {
          await sharp(file).resize({ width: 320 }).jpeg({ quality: 80 }).toFile(path.join(OUT, `${t}-320.jpg`));
          const left = Math.max(0, Math.min(w - 800, Math.round(info.items.cx - 400)));
          const top = Math.max(0, Math.min(h - 600, Math.round(info.items.cy - 300)));
          const crop = await sharp(file).extract({ left, top, width: 800, height: 600 }).toBuffer();
          await sharp(crop).jpeg({ quality: 80 }).toFile(path.join(OUT, `${t}-crop100.jpg`));
          // nearest-neighbour so the 200% shows the real pixels, not a resampling of them
          await sharp(crop).resize({ width: 1600, kernel: 'nearest' }).jpeg({ quality: 80 }).toFile(path.join(OUT, `${t}-crop200.jpg`));
          console.log(`  ${t}-320 / crop100 / crop200 (crop origin ${left},${top})`);
        }
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }
  console.log('WebGL renderer:', renderer);
})().catch((e) => { console.error(e); process.exit(3); });

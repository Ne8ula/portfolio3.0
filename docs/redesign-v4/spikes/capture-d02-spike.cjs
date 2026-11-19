// Redesign v4, direction 02 visual spike: captures and the §8 checks of direction-02-spike.md.
//   node docs/redesign-v4/spikes/capture-d02-spike.cjs
// Reuses the dev server on http://localhost:3000 (never starts one); real GPU only (ANGLE d3d11).
// Writes F0..F6 and checks.json into docs/redesign-v4/captures/d02-spike/ (git-ignored).
// Stills are taken under ?rm=1 (one steam phase, no leaf drift) so a frame and its desk-top mask
// are the same picture; motion is checked separately by differencing two frames without it.
const path = require('path');
const fs = require('fs');

const root = path.join(__dirname, '..', '..', '..');
const { chromium } = require(path.join(root, 'node_modules', 'playwright'));
const sharp = require(path.join(root, 'node_modules', 'sharp'));

const BASE = 'http://localhost:3000';
const OUT = path.join(__dirname, '..', 'captures', 'd02-spike');
const HIDE = 'nextjs-portal{display:none!important}'; // the Next.js dev indicator, nothing else
const SOFTWARE = /swiftshader|software|llvmpipe|basic render|no webgl|no debug/i;
const TOKENS = {
  dark: ['#0A1310', '#CFCBB8', '#435A4D', '#2F4439', '#1B2A24', '#040807', '#58D9A0', '#0F7F5A', '#F0622E'],
  light: ['#EAE5D6', '#FAF7EE', '#DDE5D9', '#C3D6C7', '#9DB6A5', '#13251E', '#0E9F6E', '#0A6B4B', '#D4502A'],
};
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lin = (v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const area = (b) => Math.round((b.right - b.left) * (b.bottom - b.top));
const round = (v, n = 2) => Math.round(v * 10 ** n) / 10 ** n;

async function load(browser, [w, h], query) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(`${BASE}/v4-scene${query}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900); // covers repainted at their drawn size, labels measured
  const info = await page.evaluate(() => window.__feedScene.info());
  if (SOFTWARE.test(info.renderer)) throw new Error(`software or absent WebGL renderer: ${info.renderer}`);
  // `bare`: without the DOM labels (the canvas alone, for the desk-top mask)
  const shot = (file, bare = false) => page.screenshot({ type: 'png', style: HIDE + (bare ? '[data-spike-labels]{display:none!important}' : ''), ...(file ? { path: path.join(OUT, file) } : {}) });
  return { ctx, page, info, shot, errors };
}

const raw = async (png) => {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
};

/** H3: brightest 5% of the visible desk top against its median, linear luminance. The mask is eroded 4 px, so no line counts as top. */
async function lampRatio(view) {
  const frame = await raw(await view.shot(null, true));
  await view.page.evaluate(() => window.__feedScene.scene.mask(true));
  const mask = await raw(await view.shot(null, true));
  await view.page.evaluate(() => window.__feedScene.scene.mask(false));
  const { w, h } = frame;
  const on = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) on[i] = mask.data[i * 3] > 127 ? 1 : 0;
  const E = 4;
  const rows = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = E; x < w - E; x++) {
    let ok = 1;
    for (let d = -E; d <= E && ok; d++) ok = on[y * w + x + d];
    rows[y * w + x] = ok;
  }
  const lums = [];
  for (let y = E; y < h - E; y++) for (let x = 0; x < w; x++) {
    let ok = 1;
    for (let d = -E; d <= E && ok; d++) ok = rows[(y + d) * w + x];
    if (ok) lums.push(lum(frame.data[(y * w + x) * 3], frame.data[(y * w + x) * 3 + 1], frame.data[(y * w + x) * 3 + 2]));
  }
  lums.sort((a, b) => a - b);
  const median = lums[Math.floor(lums.length / 2)];
  const top = lums.slice(Math.floor(lums.length * 0.95));
  const bright = top.reduce((a, b) => a + b, 0) / top.length;
  return { deskTopPixels: lums.length, medianLinear: round(median, 5), brightest5pctLinear: round(bright, 5), ratio: round(bright / median, 3) };
}

/** §8.2 on a grain-off frame: pixels that are a token, a mix of two tokens, a mix of three, or none; edges (a neighbour differs by more than 3) counted apart. */
async function tokenCount(png, theme) {
  const { data, w, h } = await raw(png);
  const T = TOKENS[theme].map(rgb);
  const TOL = 2.5;
  const seg = (p, a, b) => {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
    return Math.hypot(p[0] - a[0] - t * ab[0], p[1] - a[1] - t * ab[1], p[2] - a[2] - t * ab[2]);
  };
  // distance from p to triangle abc, by sampling its edges' fan (coarse, enough at this tolerance)
  const tri = (p, a, b, c) => {
    let best = Infinity;
    for (let k = 0; k <= 32; k++) {
      const m = [a[0] + ((b[0] - a[0]) * k) / 32, a[1] + ((b[1] - a[1]) * k) / 32, a[2] + ((b[2] - a[2]) * k) / 32];
      best = Math.min(best, seg(p, m, c));
    }
    return best;
  };
  const cache = new Map();
  const classify = (r, g, b) => {
    const key = (r << 16) | (g << 8) | b;
    if (cache.has(key)) return cache.get(key);
    const p = [r, g, b];
    let cls = 3;
    if (T.some((t) => Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]) <= TOL)) cls = 0;
    else {
      for (let i = 0; i < T.length && cls === 3; i++) for (let j = i + 1; j < T.length; j++) if (seg(p, T[i], T[j]) <= TOL) { cls = 1; break; }
      if (cls === 3) for (let i = 0; i < T.length && cls === 3; i++) for (let j = i + 1; j < T.length && cls === 3; j++) for (let k = j + 1; k < T.length; k++) if (tri(p, T[i], T[j], T[k]) <= TOL) { cls = 2; break; }
    }
    cache.set(key, cls);
    return cls;
  };
  const counts = { interior: [0, 0, 0, 0], edge: [0, 0, 0, 0] };
  const worst = new Map();
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const i = (y * w + x) * 3;
    let flat = true;
    for (const j of [i + 3, i + w * 3]) for (let c = 0; c < 3; c++) if (Math.abs(data[i + c] - data[j + c]) > 3) flat = false;
    const cls = classify(data[i], data[i + 1], data[i + 2]);
    counts[flat ? 'interior' : 'edge'][cls]++;
    if (flat && cls === 3) {
      const hex = '#' + [data[i], data[i + 1], data[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
      worst.set(hex, (worst.get(hex) || 0) + 1);
    }
  }
  const name = (c) => ({ token: c[0], mixOfTwoTokens: c[1], mixOfThreeTokens: c[2], none: c[3] });
  return { tolerance: TOL, interior: name(counts.interior), edges: name(counts.edge), commonestOffToken: [...worst].sort((a, b) => b[1] - a[1]).slice(0, 5) };
}

const hue = (r, g, b) => {
  const [mx, mn] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (mx === mn) return 0;
  const d = mx - mn;
  const hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return Math.round((hh * 60 + 360) % 360);
};

async function probes(png, info) {
  const { data, w } = await raw(png);
  const out = {};
  for (const [name, p] of Object.entries(info.look.probes)) {
    const i = (Math.round(p.y) * w + Math.round(p.x)) * 3;
    out[name] = { rgb: [data[i], data[i + 1], data[i + 2]], hueDeg: hue(data[i], data[i + 1], data[i + 2]) };
  }
  return out;
}

async function maxChannel(png) {
  const { data } = await raw(png);
  let m = 0;
  for (let i = 0; i < data.length; i++) if (data[i] > m) m = data[i];
  return m;
}

/** A 100% crop of a saved frame around a point, kept inside the frame. */
async function crop(from, to, cw, ch, cx, cy) {
  const meta = await sharp(path.join(OUT, from)).metadata();
  const left = Math.round(Math.min(Math.max(0, cx - cw / 2), meta.width - cw));
  const top = Math.round(Math.min(Math.max(0, cy - ch / 2), meta.height - ch));
  await sharp(path.join(OUT, from)).extract({ left, top, width: cw, height: ch }).toFile(path.join(OUT, to));
  return { left, top, width: cw, height: ch };
}
const union = (...boxes) => ({ left: Math.min(...boxes.map((b) => b.left)), top: Math.min(...boxes.map((b) => b.top)), right: Math.max(...boxes.map((b) => b.right)), bottom: Math.max(...boxes.map((b) => b.bottom)) });

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const checks = { at: new Date().toISOString(), errors: [] };
  try {
    // F0: the present look, option off
    const old = await load(browser, [1920, 1080], '');
    await old.shot('F0-old-look-1920x1080.png');
    checks.renderer = old.info.renderer;
    checks.oldLook = { hasLookInfo: Boolean(old.info.look), camera: old.info.camera };
    checks.errors.push(...old.errors.map((e) => `F0: ${e}`));
    await old.ctx.close();
    console.log(`WebGL renderer: ${checks.renderer}`);

    // the home page, which never passes the option: its stage must still come up live, with no page error
    {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      await page.goto(`${BASE}/`, { waitUntil: 'load', timeout: 120000 });
      const live = await page.waitForSelector('[data-feed-stage][data-feed-entered][data-print="live"]', { timeout: 45000 }).then(() => true, () => false);
      checks.home = { stageLiveAfterEntry: live, errors };
      await ctx.close();
    }

    const frames = [
      ['F1', 'F1-dark-rest-1920x1080.png', [1920, 1080], '?look=ink&rm=1', 'dark'],
      ['F2', 'F2-light-rest-1920x1080.png', [1920, 1080], '?look=ink&theme=light&rm=1', 'light'],
      ['F3', 'F3-dark-playing-chuyuhong-1920x1080.png', [1920, 1080], '?look=ink&record=1&rm=1', 'dark'],
      ['F4', 'F4-dark-rest-3440x1440.png', [3440, 1440], '?look=ink&rm=1', 'dark'],
    ];
    const infos = {};
    for (const [id, file, size, query, theme] of frames) {
      const view = await load(browser, size, query);
      const png = await view.shot(file);
      const { look, camera } = view.info;
      infos[id] = view.info;
      checks[id] = {
        file,
        query,
        lamp: await lampRatio(view),
        camera: { yawDeg: camera.yawDeg, pitchDeg: camera.pitchDeg, fovDeg: camera.fovDeg, positionMm: look.poseMm.pos.map((v) => round(v, 3)), depthMm: round(look.poseMm.d, 2) },
        deskWidthU: round(look.deskWidthU),
        slabCentreBlockU: { x: round(look.slabCentreBlockU.x), y: round(look.slabCentreBlockU.y) },
        lowestFootU: round(look.lowestFootU),
        plateU: Object.fromEntries(Object.entries(view.info.plateU).map(([k, v]) => [k, round(v)])),
        lantern: look.lantern,
        removed: { sheetHidden: look.hidden.sheet, bridgeHidden: look.hidden.bridge, printUniforms: look.printUniforms, uPeriodInPrintProgram: look.printUniforms.includes('uPeriod') },
        boxesPx: Object.fromEntries(Object.entries(look.boxes).map(([k, b]) => [k, { left: Math.round(b.left), top: Math.round(b.top), right: Math.round(b.right), bottom: Math.round(b.bottom), area: area(b) }])),
        maxChannel: await maxChannel(png),
        jade: await probes(png, view.info),
        labels: await view.page.evaluate(() => ({ han: document.querySelector('[data-spike-han]')?.textContent ?? null, loop: document.querySelector('[data-spike-loop] g g')?.textContent ?? null, hanFontLoaded: [...document.fonts].some((f) => /Noto Serif SC/i.test(f.family) && f.status === 'loaded') })),
      };
      const b = checks[id].boxesPx;
      checks[id].deckOver = { screen: round(b.deck.area / b.screen.area), lantern: round(b.deck.area / b.lantern.area), teapot: round(b.deck.area / b.teapot.area) };
      checks.errors.push(...view.errors.map((e) => `${id}: ${e}`));
      await view.ctx.close();
      // §8.2: the same frame with the grain off
      if (id === 'F1' || id === 'F2') {
        const plain = await load(browser, size, `${query}&grain=0`);
        checks[id].tokens = await tokenCount(await plain.shot(), theme);
        await plain.ctx.close();
      }
      console.log(`${id} ${file}`);
    }

    // crops at 100%, and F1 at 320 wide (§8.5)
    const f1 = infos.F1.look.boxes;
    const lt = union(f1.lantern, f1.teapot);
    checks.F5 = { file: 'F5-crop-lamp-tea-steam.png', from: 'F1', clip: await crop('F1-dark-rest-1920x1080.png', 'F5-crop-lamp-tea-steam.png', 800, 800, (lt.left + lt.right) / 2, (lt.top + lt.bottom) / 2) };
    const dk = infos.F3.look.boxes.deck;
    checks.F6 = { file: 'F6-crop-deck-record.png', from: 'F3', clip: await crop('F3-dark-playing-chuyuhong-1920x1080.png', 'F6-crop-deck-record.png', 800, 600, (dk.left + dk.right) / 2, (dk.top + dk.bottom) / 2) };
    await sharp(path.join(OUT, 'F1-dark-rest-1920x1080.png')).resize({ width: 320 }).toFile(path.join(OUT, 'F1-320w.png'));

    // motion (steam, leaf drift, platter, loop label), without ?rm=1: two frames 600 ms apart must differ
    const live = await load(browser, [1920, 1080], '?look=ink&record=1');
    const a = await raw(await live.shot());
    await live.page.waitForTimeout(600);
    const b = await raw(await live.shot());
    let changed = 0;
    for (let i = 0; i < a.data.length; i += 3) if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 24) changed++;
    checks.motion = { pixelsChangedIn600ms: changed };
    await live.ctx.close();

    checks.cameraSamePoseF1F4 = JSON.stringify(checks.F1.camera) === JSON.stringify(checks.F4.camera);
    fs.writeFileSync(path.join(OUT, 'checks.json'), JSON.stringify(checks, null, 1));
    console.log(JSON.stringify(checks, null, 1));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

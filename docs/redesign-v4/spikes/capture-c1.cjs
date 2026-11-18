// Redesign v4, stage 1, Engineer C: home stage captures and the §14 pushState check.
//   node docs/redesign-v4/spikes/capture-c1.cjs          captures + measurements
//   node docs/redesign-v4/spikes/capture-c1.cjs push     pushState / back / forward mount test only
// Writes docs/redesign-v4/captures/stage1/c-*.jpg. Reuses the dev server on
// http://localhost:3000. Exit 2 on a software renderer.
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..', '..', '..');
const { chromium } = require(path.join(root, 'node_modules', 'playwright'));
const sharp = require(path.join(root, 'node_modules', 'sharp'));

const BASE = 'http://localhost:3000';
const OUT = path.join(__dirname, '..', 'captures', 'stage1');
const VIEWPORTS = [[1920, 1080], [3440, 1440], [3840, 1080], [1280, 720]];
const SOFTWARE = /swiftshader|software|llvmpipe|basic render|no webgl|no debug/i;
const MODE = process.argv[2] || 'capture';

async function open(browser, w, h) {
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
  await page.goto(`${BASE}/`, { waitUntil: 'load', timeout: 120000 });
  const ready = await page.waitForSelector('[data-feed-ready="true"]', { timeout: 30000 }).then(() => true, () => false);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  return { ctx, page, ready };
}

// Everything the report needs, read from the live page (CSS px; u-values in brackets).
const measure = () => {
  const q = (s) => document.querySelector(s);
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.left.toFixed(2), y: +b.top.toFixed(2), w: +b.width.toFixed(2), h: +b.height.toFixed(2), r: +b.right.toFixed(2), b: +b.bottom.toFixed(2) }; };
  const stage = q('[data-feed-stage]');
  const sheet = q('[data-feed-sheet]');
  const u = sheet ? sheet.getBoundingClientRect().width / 760 : NaN;
  const gl = document.createElement('canvas').getContext('webgl2');
  const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
  const tabs = [...document.querySelectorAll('nav[aria-label="Sheets"] > *')];
  const bail = q('header');
  const kids = bail ? [...bail.children] : [];
  return {
    renderer: gl ? (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'no debug info') : 'no webgl',
    scene: stage ? stage.dataset.scene || 'none' : 'no stage',
    state: stage && stage.dataset.feedState,
    placeholders: [...document.querySelectorAll('[data-placeholder]')].map((el) => el.dataset.placeholder),
    u: +u.toFixed(4),
    anchors: stage && stage.dataset.anchors ? JSON.parse(stage.dataset.anchors) : null,
    canvas: r(q('[data-feed-stage] canvas')),
    sheet: r(sheet), lip: r(q('[data-feed-lip]')), name: r(q('[data-feed-lip] h1')),
    nameFont: q('[data-feed-lip] h1') && getComputedStyle(q('[data-feed-lip] h1')).fontSize,
    role: r(q('[data-feed-lip] h1 + p')), cue: r(q('[data-feed-cue]')),
    tabs: tabs.map((t) => ({ ...r(t), text: t.textContent.trim(), tag: t.tagName, href: t.getAttribute('href'), overflow: t.scrollWidth > t.clientWidth })),
    bail: r(bail), bailLeft: r(kids[0] && kids[0].firstElementChild), bailRight: r(kids[kids.length - 1] && kids[kids.length - 1].lastElementChild),
    doc: { w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight, vw: innerWidth, vh: innerHeight },
  };
};

// Pixel truth at fold J: x of the first ink pixel on the rows just above J (3D
// sheet edge) and just below J (DOM cut edge), near the sheet's left edge.
async function foldPixels(page, m) {
  const x0 = Math.round(m.sheet.x) - 40, y0 = Math.round(m.sheet.y) - 8, W = 80, H = 16;
  const png = await page.screenshot({ type: 'png', clip: { x: x0, y: y0, width: W, height: H } });
  const { data, info } = await sharp(png).greyscale().raw().toBuffer({ resolveWithObject: true });
  const firstInk = (row) => { for (let x = 0; x < W; x++) if (data[(row * W + x) * info.channels] < 90) return x0 + x; return null; };
  return { above: [2, 4, 6].map(firstInk), below: [10, 12, 14].map(firstInk), rowsAbove: [2, 4, 6].map((v) => y0 + v), rowsBelow: [10, 12, 14].map((v) => y0 + v) };
}

async function capture(browser) {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [w, h] of VIEWPORTS) {
    const { ctx, page, ready } = await open(browser, w, h);
    const m = await page.evaluate(measure);
    if (SOFTWARE.test(m.renderer)) { console.error('Software/absent WebGL renderer:', m.renderer); process.exit(2); }
    const file = path.join(OUT, `c-home-${w}x${h}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 80 });
    const U = (v) => (v / m.u).toFixed(1) + 'u';
    console.log(`\n== ${w}x${h}  ready=${ready} scene=${m.scene} state=${m.state} u=${m.u} placeholders=[${m.placeholders}]`);
    console.log('   renderer:', m.renderer);
    if (!m.sheet) { console.log('   NO STAGE'); await ctx.close(); continue; }
    console.log(`   canvas ${JSON.stringify(m.canvas)}`);
    console.log(`   sheet x ${m.sheet.x}..${m.sheet.r} w ${m.sheet.w} (${U(m.sheet.w)}), J y ${m.sheet.y} (${U(m.sheet.y)}); centre offset ${(m.sheet.x + m.sheet.w / 2 - w / 2).toFixed(2)}px`);
    console.log(`   lip h ${m.lip.h} (${U(m.lip.h)}), bottom ${m.lip.b} vs viewport ${h}`);
    console.log(`   name font ${m.nameFont}, x ${U(m.name.x - m.sheet.x)} in, top ${U(m.name.y - m.sheet.y)} below J, w ${U(m.name.w)}, h ${U(m.name.h)}`);
    console.log(`   role top ${U(m.role.y - m.name.b)} under name box, h ${m.role.h}px; cue bottom ${U(h - m.cue.b)} above viewport bottom, h ${m.cue.h}px, x ${U(m.cue.x - m.sheet.x)} in`);
    console.log(`   tabs ${m.tabs.length}: first top ${U(m.tabs[0].y - m.sheet.y)} below J, left ${(m.tabs[0].x - m.sheet.r).toFixed(2)}px from the cut edge, each ${m.tabs[0].w}x${m.tabs[0].h}px (${U(m.tabs[0].w)} x ${U(m.tabs[0].h)}), last bottom ${U(m.tabs[6].b - m.sheet.y)}; overflow: ${m.tabs.filter((t) => t.overflow).map((t) => t.text).join(' | ') || 'none'}`);
    console.log(`   bail h ${m.bail.h}, left inset ${m.bailLeft && m.bailLeft.x}px, right inset ${m.bailRight && (w - m.bailRight.r).toFixed(2)}px`);
    console.log(`   doc ${m.doc.w}x${m.doc.h}, horizontal overflow: ${m.doc.w > m.doc.vw}`);
    if (m.anchors) console.log(`   anchors foldY ${m.anchors.foldY} sheetLeft ${m.anchors.sheetLeft} sheetRight ${m.anchors.sheetRight}  ->  vs DOM: dY ${(m.anchors.foldY - m.sheet.y).toFixed(2)} dL ${(m.anchors.sheetLeft - m.sheet.x).toFixed(2)} dR ${(m.anchors.sheetRight - m.sheet.r).toFixed(2)} px`);
    console.log('   fold pixels (first ink x):', JSON.stringify(await foldPixels(page, m)));
    if (w === 1920) {
      console.log('   tabs:', m.tabs.map((t) => `${t.tag}:${t.text}->${t.href}`).join(' ; '));
      await sharp(file).resize({ width: 320 }).jpeg({ quality: 80 }).toFile(path.join(OUT, 'c-home-320.jpg'));
      // 200% nearest-neighbour crop of fold J at the sheet's left edge (real pixels, not resampled)
      const left = Math.max(0, Math.round(m.sheet.x) - 120), top = Math.max(0, Math.round(m.sheet.y) - 150);
      const crop = await sharp(await page.screenshot({ type: 'png' })).extract({ left, top, width: 400, height: 300 }).toBuffer();
      await sharp(crop).resize({ width: 800, kernel: 'nearest' }).jpeg({ quality: 80 }).toFile(path.join(OUT, 'c-fold-crop200.jpg'));
      console.log(`   c-fold-crop200 origin ${left},${top} (400x300 -> 800x600)`);
      await page.screenshot({ path: path.join(OUT, 'c-home-fullpage-1920x1080.jpg'), type: 'jpeg', quality: 80, fullPage: true });
    }
    await ctx.close();
  }
}

// §14: does native history.pushState to /projects/<slug> and back keep the home tree mounted?
async function push(browser) {
  const { ctx, page } = await open(browser, 1920, 1080);
  let navigations = 0, loads = 0;
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) navigations++; });
  page.on('load', () => loads++);
  const probe = (label) => page.evaluate((l) => {
    const c = document.querySelector('[data-feed-stage] canvas');
    return { step: l, url: location.pathname + location.search, canvasTag: c ? c.__tag || null : 'no canvas', stageTag: (document.querySelector('[data-feed-stage]') || {}).__tag || null, h1: (document.querySelector('h1') || {}).textContent, cue: (document.querySelector('[data-feed-cue]') || {}).textContent, feedState: (document.querySelector('[data-feed-stage]') || {}).dataset?.feedState, currentTab: (document.querySelector('nav[aria-label="Sheets"] [aria-current]') || {}).textContent, historyLength: history.length, nextState: Boolean(history.state && history.state.__NA) };
  }, label);
  await page.evaluate(() => { document.querySelector('[data-feed-stage] canvas').__tag = 'canvas-A'; document.querySelector('[data-feed-stage]').__tag = 'stage-A'; });
  const steps = [await probe('home')];
  const act = async (label, fn) => { await page.evaluate(fn); await page.waitForTimeout(1500); steps.push(await probe(label)); };
  // the stage's own path: a plain click on tab 03 (S0 -> S2, push), then browser back (-> S0)
  await act('click tab 03', () => document.querySelectorAll('nav[aria-label="Sheets"] a')[3].click());
  await act('history.back() to S0', () => history.back());
  await act('click tab 03 again', () => document.querySelectorAll('nav[aria-label="Sheets"] a')[3].click());
  await act('click tab 05 (replace)', () => document.querySelectorAll('nav[aria-label="Sheets"] a')[5].click());
  await act('pushState /projects/tencentgames', () => history.pushState(null, '', '/projects/tencentgames'));
  await act('history.back()', () => history.back());
  await act('history.forward()', () => history.forward());
  await act('history.go(-2) to S0', () => history.go(-2));
  // §7 direct loads: an unknown slug -> S0; ?view=crate -> S1; ?record=<slug> -> S2
  for (const [query, want] of [['?record=nope', 'S0'], ['?view=crate', 'S1'], ['?view=crate&record=chuyuhong', 'S1'], ['?record=procgendungeon', 'S2']]) {
    await page.goto(`${BASE}/${query}`, { waitUntil: 'load' });
    await page.waitForSelector('[data-feed-ready="true"]', { timeout: 30000 }).catch(() => {});
    const got = (await probe(`direct ${query}`));
    steps.push({ ...got, expected: want, ok: got.feedState === want });
  }
  for (const s of steps) console.log(JSON.stringify(s));
  console.log(`main-frame navigations (same-document included) ${navigations}, load events after first ${loads}`);
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  try { await (MODE === 'push' ? push(browser) : capture(browser)); } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exit(3); });

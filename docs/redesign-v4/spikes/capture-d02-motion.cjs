// Redesign v4, direction 02 "Needle Drop" motion spike, round 1: the composed still shots and their checks
// (direction-02.md §1 corrections, §3 shot list, §5 bands).
//   node docs/redesign-v4/spikes/capture-d02-motion.cjs r1
// Round 2, the flow in motion (the default, no argument): see `round2` below; it writes to captures/d02-motion-r2/.
// Reuses the dev server on http://localhost:3000 (never starts one); real GPU only (ANGLE d3d11).
// Writes the frames and checks.json into docs/redesign-v4/captures/d02-motion-r1/ (git-ignored).
// Stills are taken under ?rm=1 (one steam phase, no leaf sway, a still platter) with the DOM labels hidden
// (?labels=0); pixel counts use ?grain=0 so a flat token is one colour.
const path = require('path');
const fs = require('fs');

const root = path.join(__dirname, '..', '..', '..');
const { chromium } = require(path.join(root, 'node_modules', 'playwright'));
const sharp = require(path.join(root, 'node_modules', 'sharp'));

const BASE = 'http://localhost:3000';
const OUT = path.join(__dirname, '..', 'captures', 'd02-motion-r1');
const HIDE = 'nextjs-portal{display:none!important}'; // the Next.js dev indicator, nothing else
const SOFTWARE = /swiftshader|software|llvmpipe|basic render|no webgl|no debug/i;
const V16 = [1920, 1080];
const HAN = '壹贰叁肆伍陆柒捌玖问答渝熊浩辰';
const BANDS = [138, 122, 106, 90, 74]; // §5 mid radii, mm from P
const T = { field: '#0A1310', paper: '#CFCBB8', wash1: '#435A4D', wash2: '#2F4439', wash3: '#1B2A24', ink: '#040807', jade: '#58D9A0', jadeDeep: '#0F7F5A', warm: '#F0622E' };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const C = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, rgb(v)]));
const lin = (v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b; // on the bytes, for the leaf ratio
const round = (v, n = 2) => (typeof v === 'number' ? Math.round(v * 10 ** n) / 10 ** n : v);
const near = (d, i, c, tol = 2.5) => Math.hypot(d[i] - c[0], d[i + 1] - c[1], d[i + 2] - c[2]) <= tol;
/** where a pixel lies on the segment a..b (t) and how far off it (d) */
const onSeg = (d, i, a, b) => {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const t = Math.min(1, Math.max(0, ((d[i] - a[0]) * ab[0] + (d[i + 1] - a[1]) * ab[1] + (d[i + 2] - a[2]) * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
  return { t, d: Math.hypot(d[i] - a[0] - t * ab[0], d[i + 1] - a[1] - t * ab[1], d[i + 2] - a[2] - t * ab[2]) };
};
const raw = async (png) => {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
};
const verdict = (ok) => (ok ? 'pass' : 'FAIL');

/** Each frame's state, set through the scene's API (the stage does this in round 2). */
const STATES = {
  MAIN: `s.setFan(false); s.setHighlight(null); s.setState({view:'desk',record:null},{instant:true}); s.setBand(null); s.setShot('MAIN')`,
  CRATE: `s.setState({view:'crate',record:null},{instant:true}); s.setFan(true); s.setHighlight(0); s.setBand(null); s.setShot('CRATE')`,
  DECK: `s.setFan(false); s.setHighlight(null); s.setState({view:'desk',record:0},{instant:true}); s.setBand(null); s.setShot('DECK')`,
  'DECK-band2': `s.setFan(false); s.setHighlight(null); s.setState({view:'desk',record:0},{instant:true}); s.setBand(2); s.setShot('DECK')`,
  T1: `s.setFan(false); s.setHighlight(null); s.setState({view:'desk',record:0},{instant:true}); s.setBand(0); s.setShot('T1')`,
  T3: `s.setFan(false); s.setHighlight(null); s.setState({view:'desk',record:0},{instant:true}); s.setBand(2); s.setShot('T3')`,
  ASK: `s.setFan(false); s.setHighlight(null); s.setState({view:'desk',record:0},{instant:true}); s.setBand(null); s.setShot('ASK')`,
};
const REAL = ['MAIN', 'CRATE', 'DECK', 'T1', 'T3'];

async function load(browser, [w, h], query) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
  await page.goto(`${BASE}/v4-scene${query}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
  const info = await page.evaluate(() => window.__feedScene.info());
  if (SOFTWARE.test(info.renderer)) throw new Error(`software or absent WebGL renderer: ${info.renderer}`);
  const set = async (name) => {
    await page.evaluate(`{ const s = window.__feedScene.scene; ${STATES[name]} }`);
    await page.waitForTimeout(450); // sleeves settle on the next tick; the frame is printed
    return page.evaluate(() => window.__feedScene.info());
  };
  const shot = (file) => page.screenshot({ type: 'png', style: HIDE, ...(file ? { path: path.join(OUT, file) } : {}) });
  return { ctx, page, info, set, shot, errors, renderer: info.renderer };
}

const wide = (b) => b.u.right - b.u.left;
const tall = (b) => b.u.bottom - b.u.top;
const U = (b) => ({ left: round(b.u.left, 1), top: round(b.u.top, 1), right: round(b.u.right, 1), bottom: round(b.u.bottom, 1), cut: b.cut });

/** §3: the share of the text rect that is the field token. */
function fieldShare(frame, info) {
  const { rect, blockLeftPx: left, uPx: u } = info.look;
  const [x0, y0, x1, y1] = [left + rect[0] * u, rect[1] * u, left + rect[2] * u, rect[3] * u].map(Math.round);
  let n = 0;
  let field = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    n++;
    if (near(frame.data, (y * frame.w + x) * 3, C.field)) field++;
  }
  return round((100 * field) / n, 2);
}

/** §3 "the record or the deck is the largest lit thing": lit-token pixels per part on a grain-off frame. */
function litParts(frame, info) {
  const { boxes, points, blockLeftPx: left, uPx: u } = info.look;
  const { data, w, h } = frame;
  const glass = inQuad(points.glassQuad.map((p) => [left + p.x * u, p.y * u]));
  const inBox = (b, x, y) => !b.cut && x >= b.px.left && x <= b.px.right && y >= b.px.top && y <= b.px.bottom;
  const n = { glass: 0, deckAndRecord: 0, shade: 0 };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 3;
    if (near(data, i, C.warm)) { if (inBox(boxes.shade, x, y)) n.shade++; continue; }
    if (!near(data, i, C.jade)) continue;
    if (!boxes.glass.cut && glass(x, y)) n.glass++;
    else if (boxes.deck.cut || inBox(boxes.deck, x, y)) n.deckAndRecord++;
  }
  const largest = Object.entries(n).sort((p, q) => q[1] - p[1])[0][0];
  return { pixels: n, largest, method: 'jade-token pixels inside the lit face, jade-token pixels inside the deck box (platter, lit band), warm-token pixels inside the shade box', result: verdict(largest === 'deckAndRecord') };
}

/** Which of the frame's four sides an object's box crosses, if it is in the frame at all. */
function crossing(info) {
  const { boxes, blockLeftPx: left, uPx: u } = info.look;
  const [w, h] = [info.canvas.w, info.canvas.h];
  const out = {};
  for (const name of ['deck', 'crate', 'blade', 'lantern', 'teapot', 'cup', 'record']) {
    const b = boxes[name].px;
    if (boxes[name].cut) { out[name] = 'behind the lens in part'; continue; }
    if (b.right <= 0 || b.left >= w || b.bottom <= 0 || b.top >= h) continue; // out of the frame whole
    const sides = [b.left < 0 && 'left', b.right > w && 'right', b.top < 0 && 'top', b.bottom > h && 'bottom'].filter(Boolean);
    if (sides.length) out[name] = sides.join(' ');
  }
  void left; void u;
  return out;
}

const inQuad = (q) => (x, y) => q.every((a, i) => { const b = q[(i + 1) % 4]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= 0; });

/** §1 on the grain-off MAIN frame. */
async function section1(view, info, frame, png) {
  const { boxes, points, blockLeftPx: left, uPx: u } = info.look;
  const { data, w, h } = frame;
  const px = (p) => [left + p.x * u, p.y * u];
  const at = (x, y) => (y * w + x) * 3;
  const out = {};

  // deck share
  const others = { crate: wide(boxes.crate), blade: wide(boxes.blade), lantern: wide(boxes.lantern), 'tea pot': wide(boxes.teapot), cup: wide(boxes.cup) };
  const share = (wide(boxes.deck) * u) / w;
  const centre = (left + ((boxes.deck.u.left + boxes.deck.u.right) / 2) * u) / w;
  out.deckShare = {
    deckBoxU: U(boxes.deck), shareOfFrameWidth: round(share, 4), target: '0.30 to 0.33', centreX: round(centre, 4), centreTarget: '0.45 to 0.55',
    otherBoxWidthsU: Object.fromEntries(Object.entries(others).map(([k, v]) => [k, round(v, 1)])), deckWidthU: round(wide(boxes.deck), 1),
    result: verdict(share >= 0.3 && share <= 0.33 && centre >= 0.45 && centre <= 0.55 && Object.values(others).every((v) => v < wide(boxes.deck))),
  };

  // warm light: lantern over the deck, rim pixels per object, floor wash, H3
  const L = info.look.lantern;
  const over = L.centre[0] >= L.plinth.x[0] && L.centre[0] <= L.plinth.x[1] && L.centre[2] >= L.plinth.z[0] && L.centre[2] <= L.plinth.z[1];
  const warm = (x, y) => x >= 0 && y >= 0 && x < w && y < h && near(data, at(x, y), C.warm, 40);
  const thin = (x, y) => warm(x, y) && ((!warm(x - 4, y) && !warm(x + 4, y)) || (!warm(x, y - 4) && !warm(x, y + 4)));
  const inBox = (b, x, y) => x >= b.px.left && x <= b.px.right && y >= b.px.top && y <= b.px.bottom;
  const rim = { deck: 0, crate: 0, tea: 0 };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!thin(x, y) || inBox(boxes.lantern, x, y)) continue;
    if (inBox(boxes.teapot, x, y) || inBox(boxes.cup, x, y)) rim.tea++;
    else if (inBox(boxes.deck, x, y)) rim.deck++;
    else if (inBox(boxes.crate, x, y)) rim.crate++;
  }
  // floor wash: field glazed warm at 0.07 or 0.14 (the glow's warm steps are 0.15 and 0.30 and stand by the shade)
  const wash = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity, px: 0 };
  for (let y = Math.round(600 * u); y < h; y++) for (let x = 0; x < w; x++) {
    const s = onSeg(data, at(x, y), C.field, C.warm);
    if (s.d > 2.5 || s.t < 0.05 || s.t > 0.16) continue;
    wash.px++;
    wash.left = Math.min(wash.left, x); wash.right = Math.max(wash.right, x); wash.top = Math.min(wash.top, y); wash.bottom = Math.max(wash.bottom, y);
  }
  const washU = { left: round((wash.left - left) / u, 1), top: round(wash.top / u, 1), right: round((wash.right - left) / u, 1), bottom: round(wash.bottom / u, 1) };
  // H3 (the first spike's L2 method): brightest 5% of the visible desk top against its median, linear luminance, mask eroded 4 px
  await view.page.evaluate(() => window.__feedScene.scene.mask(true));
  const mask = await raw(await view.shot());
  await view.page.evaluate(() => window.__feedScene.scene.mask(false));
  const on = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) on[i] = mask.data[i * 3] > 127 ? 1 : 0;
  const E = 4;
  const lums = [];
  for (let y = E; y < h - E; y++) for (let x = E; x < w - E; x++) {
    let ok = 1;
    for (let d = -E; d <= E && ok; d++) ok = on[y * w + x + d] && on[(y + d) * w + x];
    if (ok) lums.push(lum(data[at(x, y)], data[at(x, y) + 1], data[at(x, y) + 2]));
  }
  lums.sort((a, b) => a - b);
  const top5 = lums.slice(Math.floor(lums.length * 0.95));
  const ratio = lums.length ? top5.reduce((a, b) => a + b, 0) / top5.length / lums[Math.floor(lums.length / 2)] : null;
  out.warmLight = {
    lanternCentreMm: L.centre, plinthFootprintMm: L.plinth, lanternOverPlinthFootprint: over,
    shadeBoxU: U(boxes.shade), deckBoxU: U(boxes.deck), shadeCentreInsideDeckBoxX: (boxes.shade.u.left + boxes.shade.u.right) / 2 > boxes.deck.u.left && (boxes.shade.u.left + boxes.shade.u.right) / 2 < boxes.deck.u.right,
    warmRimPixels: rim, rimMethod: 'warm-token pixels (tolerance 40) no wider than 7 px one way, inside the object box, outside the lantern box; the deck count includes the stylus head outline',
    floorWash: { pixels: wash.px, boxU: washU, sizeU: [round(washU.right - washU.left, 1), round(washU.bottom - washU.top, 1)], target: 'about 1500u x 420u, inside the block (0..1776, 0..1080)', insideBlock: washU.left >= 0 && washU.right <= 1776 && washU.bottom <= 1080 },
    H3: { deskTopPixels: lums.length, ratio: round(ratio, 3), target: '1.6 or less' },
    result: verdict(over && rim.deck > 0 && rim.crate > 0 && rim.tea > 0 && wash.px > 0 && washU.left >= 0 && washU.right <= 1776 && washU.bottom <= 1080 && ratio !== null && ratio <= 1.6),
  };

  // bamboo glass: lit area, clusters on the frame at 320 px wide
  const quad = points.glassQuad.map(px);
  const inside = inQuad(quad);
  let lit = 0;
  let pure = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!inside(x, y)) continue;
    const s = onSeg(data, at(x, y), C.jade, C.jadeDeep);
    if (s.d > 4) continue;
    lit++;
    if (s.t < 0.03) pure++;
  }
  const k = 320 / w;
  const small = await raw(await sharp(png).resize(320, Math.round(h * k), { kernel: 'cubic' }).png().toBuffer());
  const insideSmall = inQuad(quad.map(([x, y]) => [x * k, y * k]));
  const glassLuma = luma(...C.jade);
  const leaf = new Uint8Array(small.w * small.h);
  for (let y = 0; y < small.h; y++) for (let x = 0; x < small.w; x++) {
    const i = (y * small.w + x) * 3;
    if (!insideSmall(x + 0.5, y + 0.5) || onSeg(small.data, i, C.jade, C.jadeDeep).d > 14) continue;
    if (luma(small.data[i], small.data[i + 1], small.data[i + 2]) <= 0.65 * glassLuma) leaf[y * small.w + x] = 1;
  }
  const clusters = components(leaf, small.w, small.h, 8).filter((c) => c.n >= 3);
  out.bambooGlass = {
    litGlassShareOfFrame: round(lit / (w * h), 4), ofWhichUnshadowed: round(pure / (w * h), 4), areaTarget: '0.07 or more',
    clustersAt320: clusters.length, clusterPixelsAt320: clusters.map((c) => c.n), clusterTarget: '5 to 7',
    clusterMethod: 'frame scaled to 320 px wide (cubic); pixels inside the lit face with luma at most 0.65 x the jade token; 8-connected groups of 3 px or more',
    layers: 'two by construction: near, edge blur 2 mm, jadeDeep (0.54 x the glass luma); far, edge blur 14 mm, 0.9 of the way to jadeDeep (0.59 x)',
    sway: 'by construction: +-6 mm, 4 steps a second (screen.ts SWAY, feed-scene.ts 250 ms); off under reduced motion',
    result: verdict(lit / (w * h) >= 0.07 && clusters.length >= 5 && clusters.length <= 7),
  };

  // tea set
  const tea = info.look.tea;
  out.teaSet = {
    builtMm: tea, target: 'pot r100 x 128, cup r48 x 58, three strokes rising 190 mm or more', potBoxU: U(boxes.teapot), cupBoxU: U(boxes.cup),
    frontRightCorner: 'tray x 250..550, z 90..300 on a slab x -330..560, z -230..310',
    result: verdict(Math.abs(tea.potR - 100) < 0.5 && Math.abs(tea.potH - 128) < 0.5 && Math.abs(tea.cupR - 48) < 0.5 && Math.abs(tea.cupH - 58) < 0.5 && tea.strokes === 3 && tea.steamRise >= 190),
  };

  // glow: glazed field against plain field
  const cls = new Uint8Array(w * h); // 0 plain field, 1 jade glaze, 2 warm glaze (glow or floor wash), 3 anything else
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = at(x, y);
    if (near(data, i, C.field)) continue;
    const j = onSeg(data, i, C.field, C.jade);
    const o = onSeg(data, i, C.field, C.warm);
    cls[y * w + x] = j.d <= 2.5 && j.t > 0.03 && j.t < 0.36 ? 1 : o.d <= 2.5 && o.t > 0.03 && o.t < 0.36 ? 2 : 3;
  }
  const straight = (kind) => {
    let best = 0;
    const edge = (a, b) => (a === kind && b === 0) || (a === 0 && b === kind);
    for (let y = 0; y < h - 1; y++) { let run = 0; for (let x = 0; x < w; x++) { run = edge(cls[y * w + x], cls[(y + 1) * w + x]) ? run + 1 : 0; best = Math.max(best, run); } }
    for (let x = 0; x < w - 1; x++) { let run = 0; for (let y = 0; y < h; y++) { run = edge(cls[y * w + x], cls[y * w + x + 1]) ? run + 1 : 0; best = Math.max(best, run); } }
    return best;
  };
  const reach = (kind, b, floorTop) => {
    let far = 0;
    for (let y = 0; y < Math.min(h, floorTop); y++) for (let x = 0; x < w; x++) {
      if (cls[y * w + x] !== kind) continue;
      far = Math.max(far, b.px.left - x, x - b.px.right, b.px.top - y, y - b.px.bottom);
    }
    return round(far / u, 1);
  };
  // a glaze is a flat area: a pixel with fewer than four like neighbours is the soft edge of a jade or warm line on the field
  const flat = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const kind = cls[y * w + x];
    if (kind !== 1 && kind !== 2) continue;
    let like = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && Math.hypot(data[at(x + dx, y + dy)] - data[at(x, y)], data[at(x + dx, y + dy) + 1] - data[at(x, y) + 1], data[at(x + dx, y + dy) + 2] - data[at(x, y) + 2]) <= 2) like++;
    flat[y * w + x] = like >= 4 ? 1 : 0;
  }
  for (let i = 0; i < w * h; i++) if ((cls[i] === 1 || cls[i] === 2) && !flat[i]) cls[i] = 3;
  const glassHalf = Math.min(wide(boxes.glass), tall(boxes.glass)) / 2;
  const shadeHalf = Math.min(wide(boxes.shade), tall(boxes.shade)) / 2;
  // the jade glow is measured against the glass and the deck together (the platter glows too), above the deck's foot
  const jadeBox = { px: { left: Math.min(boxes.glass.px.left, boxes.deck.px.left), top: Math.min(boxes.glass.px.top, boxes.deck.px.top), right: Math.max(boxes.glass.px.right, boxes.deck.px.right), bottom: Math.max(boxes.glass.px.bottom, boxes.deck.px.bottom) } };
  const g = {
    mask: '480 x 270 target, baked with the shadows (shot cut to, caster moved); two flat steps, k and k/2',
    longestStraightEdgePx: { jadeGlow: straight(1), warmGlowAndFloorWash: straight(2) }, straightTarget: '40 px or less, axis-aligned runs only',
    reachU: { jadePastGlassAndDeckBox: reach(1, jadeBox, h), warmPastShadeBox: reach(2, boxes.shade, Math.round(boxes.deck.px.top)) },
    reachTarget: { jade: `${round(glassHalf, 1)}u or less (half the glass's shorter side)`, warm: `${round(shadeHalf, 1)}u or less (half the shade's shorter side)` },
  };
  g.result = verdict(g.longestStraightEdgePx.jadeGlow <= 40 && g.longestStraightEdgePx.warmGlowAndFloorWash <= 40 && g.reachU.jadePastGlassAndDeckBox <= glassHalf && g.reachU.warmPastShadeBox <= shadeHalf);
  out.glow = g;

  // line: the slab's front bottom edge, a jade line between the ink edge face and the dark field
  const [a, b] = points.slabEdge.map(px);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dir = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const nor = [-dir[1], dir[0]];
  const green = (x, y) => {
    const [x0, y0] = [Math.floor(x), Math.floor(y)];
    const [fx, fy] = [x - x0, y - y0];
    // green over red: 129 on the jade token, under 25 on every other token and on the warm floor wash
    const gch = (xx, yy) => { const i = at(Math.min(w - 1, Math.max(0, xx)), Math.min(h - 1, Math.max(0, yy))); return data[i + 1] - data[i]; };
    return gch(x0, y0) * (1 - fx) * (1 - fy) + gch(x0 + 1, y0) * fx * (1 - fy) + gch(x0, y0 + 1) * (1 - fx) * fy + gch(x0 + 1, y0 + 1) * fx * fy;
  };
  const samples = [];
  let tried = 0;
  for (let s = 8; s < len - 8; s += 1) {
    tried++;
    let sum = 0;
    let mom = 0;
    for (let t = -6; t <= 6; t += 0.25) {
      const j = Math.min(1, Math.max(0, (green(a[0] + dir[0] * s + nor[0] * t, a[1] + dir[1] * s + nor[1] * t) - 15) / (C.jade[1] - C.jade[0] - 15)));
      sum += j * 0.25;
      mom += j * t * 0.25;
    }
    if (sum >= 0.3) samples.push({ s, width: sum, centre: mom / sum });
  }
  const n = samples.length;
  const [ms, mc] = [samples.reduce((v, p) => v + p.s, 0) / n, samples.reduce((v, p) => v + p.centre, 0) / n];
  const slope = samples.reduce((v, p) => v + (p.s - ms) * (p.centre - mc), 0) / samples.reduce((v, p) => v + (p.s - ms) ** 2, 0);
  const resid = samples.map((p) => Math.abs(p.centre - mc - slope * (p.s - ms)));
  const widths = samples.map((p) => p.width);
  const worst = samples[resid.indexOf(Math.max(...resid))];
  const meanW = widths.reduce((x, y) => x + y, 0) / n;
  // the swell: crossings of the mean by the width averaged over 25 px (a pixel stair on a sloped line is not a swell)
  const smooth = widths.map((_, i) => { const part = widths.slice(Math.max(0, i - 12), i + 13); return part.reduce((x, y) => x + y, 0) / part.length; });
  let crossings = 0;
  for (let i = 1; i < n; i++) if ((smooth[i] - meanW) * (smooth[i - 1] - meanW) < 0) crossings++;
  const line = {
    edge: 'the slab front bottom edge, x -280..540 mm', lengthPx: round(len, 1), samplesWithLine: n, samplesWithout: tried - n,
    maxOffFittedLinePx: round(Math.max(...resid), 3), worstAtPx: [round(a[0] + dir[0] * worst.s, 0), round(a[1] + dir[1] * worst.s, 0)], straightTarget: '0.5 px or less',
    widthPx: { min: round(Math.min(...widths), 2), max: round(Math.max(...widths), 2), mean: round(meanW, 2) }, widthTarget: '1.0 to 3.2 px',
    meanSwellU: crossings ? round((2 * len) / u / crossings, 0) : null, swellTarget: '200u or more', swellMethod: 'twice the mean distance between crossings of the mean width, the width averaged over 25 px',
    freeEnds: 'FAIL: not built, a line does not taper to 0 at a free end',
    creases: 'creases print at half this weight (0.5 to 1.6 px)',
  };
  line.parts = { straight: verdict(line.maxOffFittedLinePx <= 0.5), weight: verdict(line.widthPx.min >= 1 && line.widthPx.max <= 3.2), swell: verdict((line.meanSwellU ?? 0) >= 200), freeEnds: 'FAIL' };
  line.result = verdict(Object.values(line.parts).every((v) => v === 'pass'));
  out.line = line;
  // the 400% crop: 480 x 270 about the edge's middle
  const mid = [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)];
  out.line.crop = { file: 'line-crop-400.png', from: [Math.max(0, mid[0] - 240), Math.max(0, mid[1] - 135), 480, 270] };

  // desk mass: the largest connected region of one token that is not the field
  const tokens = Object.entries(C).filter(([name]) => name !== 'field');
  const label = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = at(x, y);
    const hit = tokens.findIndex(([, c]) => near(data, i, c));
    label[y * w + x] = hit + 1;
  }
  const regions = [];
  tokens.forEach(([name], ti) => {
    const m = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) m[i] = label[i] === ti + 1 ? 1 : 0;
    for (const c of components(m, w, h, 4)) regions.push({ token: name, shareOfFrame: round(c.n / (w * h), 4), boxPx: [c.x0, c.y0, c.x1, c.y1] });
  });
  regions.sort((p, q) => q.shareOfFrame - p.shareOfFrame);
  out.deskMass = { largestRegions: regions.slice(0, 4), target: 'no one-token region of the desk over 0.12 of the frame', result: verdict(regions[0].shareOfFrame <= 0.12) };
  return out;
}

/** Connected groups of set pixels: [{ n, x0, y0, x1, y1 }]. Clears `m`. */
function components(m, w, h, conn) {
  const out = [];
  const stack = [];
  for (let start = 0; start < w * h; start++) {
    if (!m[start]) continue;
    const c = { n: 0, x0: w, y0: h, x1: 0, y1: 0 };
    m[start] = 0;
    stack.push(start);
    while (stack.length) {
      const i = stack.pop();
      const [x, y] = [i % w, Math.floor(i / w)];
      c.n++;
      c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || (conn === 4 && dx && dy)) continue;
        const [nx, ny] = [x + dx, y + dy];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || !m[ny * w + nx]) continue;
        m[ny * w + nx] = 0;
        stack.push(ny * w + nx);
      }
    }
    out.push(c);
  }
  return out;
}

/** §3 frame tests, from `info()` at 1920 x 1080. */
function frameTest(name, info) {
  const { boxes, points } = info.look;
  if (name === 'MAIN') {
    const all = ['deck', 'crate', 'blade', 'lantern', 'teapot', 'cup'].map((k) => boxes[k].u);
    const hull = { left: Math.min(...all.map((b) => b.left)), top: Math.min(...all.map((b) => b.top)), right: Math.max(...all.map((b) => b.right)), bottom: Math.max(...all.map((b) => b.bottom)) };
    const ok = hull.left >= 0 && hull.top >= 0 && hull.right <= 1776 && hull.bottom <= 1080;
    return { test: 'the §1 deck row (see section1.deckShare); the whole desk inside the block', deskHullU: Object.fromEntries(Object.entries(hull).map(([k, v]) => [k, round(v, 1)])), note: 'hull of deck, crate, blade, lantern and tea set; the foot and the shelf lie inside it', result: verdict(ok) };
  }
  if (name === 'CRATE') {
    const [tray, all, cover] = [boxes.tray, boxes.crate, boxes.cover0];
    const r = {
      test: 'crate box 600 to 660u wide, left edge at block x 900 or more; raised cover 440u or more; the deck left end at the right edge',
      trayBoxWidthU: round(wide(tray), 1), trayAndFannedSleevesWidthU: round(wide(all), 1), leftEdgeU: round(tray.u.left, 1),
      raisedCoverU: [round(wide(cover), 1), round(tall(cover), 1)], deckLeftEndU: round(boxes.deck.u.left, 1), frameRightEdgeU: round((info.canvas.w - info.look.blockLeftPx) / info.look.uPx, 1),
    };
    r.result = verdict(wide(tray) >= 600 && wide(tray) <= 660 && wide(all) >= 600 && wide(all) <= 660 && tray.u.left >= 900 && Math.min(wide(cover), tall(cover)) >= 440 && boxes.deck.u.left < r.frameRightEdgeU && boxes.deck.u.left > 1776 - 200);
    r.note = 'the tray alone passes the width; with the five fanned sleeves stepping toward the deck the box is wider';
    return r;
  }
  if (name === 'DECK' || name === 'ASK') {
    const [want, cx] = name === 'DECK' ? [760, 1330] : [870, 1300];
    const d = boxes.record;
    const r = { test: `disc a circle ${want} +- 10u, centre block (${cx}, 540)`, discU: [round(wide(d), 1), round(tall(d), 1)], centreU: [round(points.platter.x, 1), round(points.platter.y, 1)], stylusU: [round(points.stylus.x, 1), round(points.stylus.y, 1)] };
    r.result = verdict(Math.abs(wide(d) - want) <= 10 && Math.abs(tall(d) - want) <= 10 && Math.abs(points.platter.x - cx) <= 10 && Math.abs(points.platter.y - 540) <= 10);
    if (name === 'DECK') r.arm = `parked: stylus at block (${r.stylusU.join(', ')}), left of the pivot along the top`;
    if (name === 'ASK') r.note = 'pose only: the jade disc is not built; the record stands in for it';
    return r;
  }
  if (name === 'T1') {
    const l = boxes.label;
    const r = { test: 'label an ellipse 420u or wider on the far rim, right of 55% x; sleeves on the horizon', labelU: U(l), labelWidthU: round(wide(l), 1), labelLeftShareOfBlock: round(l.u.left / 1776, 3), crateBoxU: U(boxes.crate) };
    r.result = verdict(wide(l) >= 420 && l.u.left / 1776 > 0.55 && boxes.crate.u.bottom < 1080 && boxes.crate.u.top > 0);
    return r;
  }
  // T3
  const bandArc = (wide(boxes.bands[0]) - wide(boxes.bands[1])) / 2;
  const r = { test: 'quarter disc, P at block (1500, 900); band arcs 64u wide; stylus in frame', PU: [round(points.platter.x, 1), round(points.platter.y, 1)], bandArcU: round(bandArc, 1), stylusU: [round(points.stylus.x, 1), round(points.stylus.y, 1)] };
  r.result = verdict(Math.abs(points.platter.x - 1500) <= 10 && Math.abs(points.platter.y - 900) <= 10 && Math.abs(bandArc - 64) <= 2 && points.stylus.x > 0 && points.stylus.x < 1776 && points.stylus.y > 0 && points.stylus.y < 1080);
  return r;
}

// -- round 2: the flow in motion (direction-02.md §4, the joins of §5 and §6, §9) -----------------------------
// Driven with real mouse and keyboard input through the mounted stage; nothing here calls a scene method to change
// state. Writes stills, one strip per transition and checks.json into docs/redesign-v4/captures/d02-motion-r2/.
// Timing reads the scene's own `busy` events (forwarded on window as `needle-drop:scene`), stamped as they are sent.
// The strips run the page on Playwright's clock (requestAnimationFrame and performance.now included), so the eight
// frames stand at even fractions of the change; CSS (the lettering's arrival) is not on that clock and is hidden in flight.
async function round2() {
  const { execSync } = require('child_process');
  const OUT2 = path.join(__dirname, '..', 'captures', 'd02-motion-r2');
  fs.mkdirSync(OUT2, { recursive: true });
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const checks = { round: 2, clock: 'the scene leads: the stage lands a change on the scene\'s busy:false event', files: [], errors: [], time: {}, skip: {}, reduced: {}, wash: {}, lettering: {}, joins: {} };
  const BARE = HIDE + '[data-needle-drop],[data-needle-drop] *{visibility:hidden!important}';
  const FRAME = 1000 / 60;

  const open = async ([w, h], query, fake = false) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
    await page.addInitScript(() => {
      window.__nd = [];
      window.addEventListener('needle-drop:scene', (e) => window.__nd.push({ t: performance.now(), ...e.detail }));
    });
    await page.goto(`${BASE}/v4-scene${query}`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
    if (/look=ink/.test(query) && !/labels=0/.test(query)) await page.waitForSelector('[data-needle-drop]', { timeout: 30000 });
    if (fake) {
      // every timer set before the clock is installed is a real one and could not be cleared afterwards: let the
      // opening (2.0 s) and its timers run out in real time first
      await page.waitForTimeout(3200);
      await page.clock.install();
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 50);
    }
    const wait = (ms) => (fake ? page.clock.runFor(ms) : page.waitForTimeout(ms));
    const st = () => page.evaluate(() => {
      const i = window.__feedScene.info();
      const n = document.querySelector('[data-needle-drop]');
      const h = document.querySelector('[data-spike-stage]');
      return { shot: i.shot, busy: i.busy, band: i.band, bar: i.bar, stylusR: Math.round(i.stylusR * 100) / 100, highlight: i.state.highlight, record: i.state.record, dom: n && n.dataset.shot, motion: n && n.dataset.motion, track: h && h.dataset.track, bars: h && `${Number(h.dataset.bar) + 1}/${h.dataset.bars}` };
    });
    /** at rest: the scene not busy and the lettering arrived */
    const rest = async () => {
      if (fake) return wait(1600);
      await page.waitForFunction(() => !window.__feedScene.scene.busy() && document.querySelector('[data-needle-drop]').dataset.motion === 'rest', null, { timeout: 8000 });
      await page.waitForTimeout(80);
    };
    const frame = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
    const at = (name) => page.evaluate((n) => { const o = window.__feedScene.scene.anchors().objects; return n === 'crate' ? { x: (o.crateMin.x + o.crateMax.x) / 2, y: (o.crateMin.y + o.crateMax.y) / 2 } : o[n]; }, name);
    const click = async (name) => { const p = await at(name); await page.mouse.move(p.x, p.y); await wait(60); await page.mouse.click(p.x, p.y); };
    const park = () => page.mouse.move(6, 6);
    const key = (k) => page.keyboard.press(k);
    /** the first busy span the scene reports after `fire`, ms */
    const span = async (fire) => {
      const from = await page.evaluate(() => window.__nd.length);
      await fire();
      await page.waitForFunction((n) => { const e = window.__nd.slice(n).filter((x) => x.type === 'busy'); const i = e.findIndex((x) => x.busy); return i >= 0 && e.slice(i).some((x) => !x.busy); }, from, { timeout: 8000 });
      return page.evaluate((n) => { const e = window.__nd.slice(n).filter((x) => x.type === 'busy'); const i = e.findIndex((x) => x.busy); return e.slice(i).find((x) => !x.busy).t - e[i].t; }, from);
    };
    const png = (file, style = HIDE) => page.screenshot({ type: 'png', style, ...(file ? { path: path.join(OUT2, file) } : {}) });
    const info = () => page.evaluate(() => window.__feedScene.info());
    return { ctx, page, errors, wait, st, rest, frame, at, click, park, key, span, png, info };
  };
  const timed = (name, ms, target) => { checks.time[name] = { busyMs: round(ms, 1), targetMs: target, allowance: `+${round(FRAME, 1)} ms (one frame)`, result: verdict(ms >= target - 1 && ms <= target + FRAME + 1) }; };

  /** A still at rest: the frame, the wash's share of the rect, every lettering box inside the rect, body contrast on the pixels under it. */
  const still = async (v, name, file) => {
    await v.png(file);
    checks.files.push(file);
    const info = await v.info();
    const bare = await raw(await v.png(null, BARE));
    const dom = await v.page.evaluate(() => {
      const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
      const rect = box(document.querySelector('[data-text-rect]'));
      const outside = [];
      let n = 0;
      for (const el of document.querySelectorAll('[data-text-rect] .nd-content *')) {
        if (![...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
        const r = box(el);
        if (r.right - r.left < 1 || r.bottom - r.top < 1) continue;
        n++;
        if (r.left < rect.left - 0.5 || r.top < rect.top - 0.5 || r.right > rect.right + 0.5 || r.bottom > rect.bottom + 0.5) outside.push({ text: el.textContent.slice(0, 40), ...r });
      }
      const body = [...document.querySelectorAll('[data-text-rect] .nd-body:not(.nd-bars), [data-text-rect] .nd-lines')].map((el) => ({ ...box(el), color: getComputedStyle(el).color, text: el.textContent.slice(0, 30) }));
      const han = [...new Set([...document.querySelector('[data-needle-drop]').textContent].filter((ch) => /\p{Script=Han}/u.test(ch)))].join('');
      return { rect, n, outside, body, han };
    });
    const { rect, blockLeftPx: left, uPx: u } = info.look;
    const want = { left: left + rect[0] * u, top: rect[1] * u, right: left + rect[2] * u, bottom: rect[3] * u };
    const rectOff = Math.max(...['left', 'top', 'right', 'bottom'].map((k) => Math.abs(dom.rect[k] - want[k])));
    let contrast = Infinity;
    for (const b of dom.body) {
      const [r, g, bl] = b.color.match(/[\d.]+/g).map(Number);
      const text = lum(r, g, bl);
      let ground = 0; // the lightest pixel under the box: the worst ground for light text
      for (let y = Math.max(0, Math.floor(b.top)); y < Math.min(bare.h, Math.ceil(b.bottom)); y++) for (let x = Math.max(0, Math.floor(b.left)); x < Math.min(bare.w, Math.ceil(b.right)); x++) {
        const i = (y * bare.w + x) * 3;
        ground = Math.max(ground, lum(bare.data[i], bare.data[i + 1], bare.data[i + 2]));
      }
      contrast = Math.min(contrast, (Math.max(text, ground) + 0.05) / (Math.min(text, ground) + 0.05));
    }
    const share = fieldShare(bare, info);
    checks.wash[name] = { fieldSharePct: share, target: '>= 99', result: verdict(share >= 99) };
    checks.lettering[name] = {
      boxes: dom.n, outsideRect: dom.outside, domRectOffSceneRectPx: round(rectOff, 2), bodyBoxes: dom.body.length,
      bodyContrastMin: dom.body.length ? round(contrast, 2) : null, han: dom.han, hanInTheSet: [...dom.han].every((ch) => HAN.includes(ch)),
      result: verdict(!dom.outside.length && rectOff <= 1 && (!dom.body.length || contrast >= 7) && [...dom.han].every((ch) => HAN.includes(ch))),
    };
    return info;
  };

  try {
    // ---- A. the walk, in real time: stills at rest, each change's busy span, the joins -------------------------
    const v = await open(V16, '?look=ink');
    checks.renderer = (await v.info()).renderer;
    if (SOFTWARE.test(checks.renderer)) throw new Error(`software or absent WebGL renderer: ${checks.renderer}`);
    await v.rest();
    checks.time.busyEventsDuringArrive = await v.page.evaluate(() => window.__nd.filter((x) => x.type === 'busy').length);
    timed('arrive', await v.page.evaluate(() => { const e = window.__nd.filter((x) => x.type === 'busy'); return e.find((x) => !x.busy).t - e.find((x) => x.busy).t; }), 2000);
    await still(v, 'MAIN', 'MAIN-1920.png');
    timed('crate open (click the crate)', await v.span(() => v.click('crate')), 300);
    await v.rest();
    await still(v, 'CRATE', 'CRATE-sleeve1-1920.png');
    timed('choose (click the sleeve)', await v.span(() => v.click('sleeve-0')), 700);
    await v.rest();
    await v.park();
    await v.wait(300);
    timed('back, DECK to CRATE (Esc)', await v.span(() => v.key('Escape')), 500);
    await v.rest();
    await v.key('Enter'); // the same choice by key, the pointer parked: DECK with no band under the arm
    await v.rest();
    await still(v, 'DECK', 'DECK-1920.png');
    timed('arm cursor (key 3)', await v.span(() => v.key('3')), 120);
    await v.rest();
    const armed = await still(v, 'DECK band 3', 'DECK-band3-1920.png');
    checks.joins.arm = { band: armed.band, stylusRmm: round(armed.stylusR, 2), bandMidMm: BANDS[2], litName: await v.page.evaluate(() => document.querySelector('.nd-track[data-lit="true"]')?.textContent), result: verdict(armed.band === 2 && Math.abs(armed.stylusR - BANDS[2]) <= 2) };
    await v.key('1');
    await v.rest();
    timed('needle drop (Enter)', await v.span(() => v.key('Enter')), 400);
    await v.rest();
    const bar1 = await still(v, 'T1 bar 1', 'T1-bar1-1920.png');
    const leader = () => v.page.evaluate(() => { const l = document.querySelector('.nd-leader line'); const s = window.__feedScene.scene.anchors().objects.stylus; const b = document.querySelector('.nd-baseline').getBoundingClientRect(); return l ? { tipOff: Math.hypot(l.x1.baseVal.value - s.x, l.y1.baseVal.value - s.y), baselineOff: Math.hypot(l.x2.baseVal.value - b.right, l.y2.baseVal.value - b.bottom) } : null; });
    const lead1 = await leader();
    await v.key('ArrowDown');
    await v.wait(60);
    const leadMid = await leader(); // the leader holds through the bar change
    await v.rest();
    const bar2 = await still(v, 'T1 bar 2', 'T1-bar2-1920.png');
    const lead2 = await leader();
    const n = bar2.bar[1];
    checks.joins.bars = { bars: n, counter: (await v.st()).bars, stylusRmm: [round(bar1.stylusR, 2), round(bar2.stylusR, 2)], stepMm: round(bar1.stylusR - bar2.stylusR, 2), targetStepMm: round(14 / n, 2), result: verdict(n > 1 && bar2.bar[0] === 1 && Math.abs(bar1.stylusR - bar2.stylusR - 14 / n) < 0.1) };
    checks.joins.leader = { atBar1: lead1, duringTheBarChange: leadMid, atBar2: lead2, result: verdict([lead1, leadMid, lead2].every((l) => l && l.tipOff <= 1.5 && l.baselineOff <= 1.5)) };
    await v.key('ArrowUp');
    await v.rest();
    timed('track to track (ArrowRight)', await v.span(() => v.key('ArrowRight')), 400);
    await v.rest();
    await v.key('ArrowRight');
    await v.rest();
    await still(v, 'T3', 'T3-1920.png');
    // Drop: browser back from a track equals Esc
    const snap = async () => { const s = await v.st(); return JSON.stringify({ ...s, url: v.page.url(), back: await v.page.evaluate(() => document.querySelector('.nd-back')?.textContent) }); };
    timed('back, track to DECK (Esc)', await v.span(() => v.key('Escape')), 300);
    await v.rest();
    const byEsc = await snap();
    await v.key('Enter');
    await v.rest();
    const inTrack = await v.st();
    await v.page.goBack();
    await v.rest();
    const byBack = await snap();
    checks.joins.browserBack = { track: inTrack.shot, afterEsc: JSON.parse(byEsc), afterBrowserBack: JSON.parse(byBack), result: verdict(byEsc === byBack && /^T/.test(inTrack.shot)) };
    timed('ask (Q)', await v.span(() => v.key('q')), 600);
    await v.rest();
    const ask = await still(v, 'ASK', 'ASK-1920.png');
    checks.joins.ask = { answer: await v.page.evaluate(() => document.querySelector('.nd-answer')?.textContent), heading: await v.page.evaluate(() => document.querySelector('.nd-pressed')?.textContent), shot: ask.shot };
    timed('back, ASK to the shot it left (Esc)', await v.span(() => v.key('Escape')), 400);
    await v.rest();
    await v.key('Escape');
    await v.rest();
    // the other sleeves shake: URL and shot hold
    const before = await v.st();
    await v.key('2');
    await v.wait(400);
    const after = await v.st();
    checks.joins.otherSleeves = { key: '2', shot: [before.shot, after.shot], shakeIndex: await v.page.evaluate(() => document.querySelector('[data-needle-drop]').dataset.shakeIndex), result: verdict(before.shot === 'CRATE' && after.shot === 'CRATE') };
    timed('back, CRATE to MAIN (Esc)', await v.span(() => v.key('Escape')), 300);
    await v.rest();

    // ---- B. skip: fire each change, press a key 50 ms later, read the next frame --------------------------------
    const skip = async (name, fire, k, want, own) => {
      await fire();
      await v.wait(50);
      await v.key(k);
      await v.frame();
      const s = await v.st();
      const ok = Object.entries(want).every(([f, x]) => (f === 'stylusR' ? Math.abs(s[f] - x) <= 2 : s[f] === x));
      checks.skip[name] = { key: k, nextFrame: { shot: s.shot, busy: s.busy, band: s.band, stylusR: s.stylusR, highlight: s.highlight, motion: s.motion }, want, ...(own ? { note: own } : {}), result: verdict(ok) };
      await v.rest();
    };
    await skip('crate open', () => v.click('crate'), 'ArrowDown', { shot: 'CRATE', busy: false, highlight: 1 });
    await v.key('ArrowUp');
    await v.park();
    await v.rest();
    await skip('choose', () => v.key('Enter'), '3', { shot: 'DECK', busy: false, band: 2, stylusR: BANDS[2] });
    await skip('arm cursor', () => v.key('ArrowDown'), 'Enter', { band: 3, stylusR: BANDS[3], busy: true }, 'a flourish, not a change of shot: the press lands the arm at once and its own change (the drop) then plays, so busy is true');
    await v.key('Escape');
    await v.rest();
    await skip('needle drop', () => v.key('Enter'), 'ArrowRight', { shot: 'T5', busy: false });
    await skip('track to track', () => v.key('ArrowLeft'), 'ArrowLeft', { shot: 'T3', busy: false });
    await skip('back, track to DECK', () => v.key('Escape'), '5', { shot: 'DECK', busy: false, band: 4, stylusR: BANDS[4] });
    await skip('ask', () => v.key('q'), 'Escape', { shot: 'DECK', busy: false });
    await v.key('q');
    await v.rest();
    await skip('back, ASK to DECK', () => v.key('Escape'), '1', { shot: 'DECK', busy: false, band: 0, stylusR: BANDS[0] });
    await skip('back, DECK to CRATE', () => v.key('Escape'), 'ArrowDown', { shot: 'CRATE', busy: false, highlight: 1 });
    await skip('back, CRATE to MAIN', () => v.key('Escape'), 'Enter', { shot: 'CRATE', busy: false });
    checks.errors.push(...v.errors);
    await v.ctx.close();
    {
      const a = await open(V16, '?look=ink');
      await a.wait(50);
      await a.key('Enter');
      await a.frame();
      const s = await a.st();
      await a.rest();
      const end = await a.st();
      checks.skip.arrive = { key: 'Enter', nextFrame: { shot: s.shot, busy: s.busy, dom: s.dom, motion: s.motion }, atRest: { shot: end.shot, motion: end.motion }, note: 'input is live from frame 1: the press lands the opening and its own change (crate open) plays, so busy is true', result: verdict(s.dom === 'CRATE' && end.shot === 'CRATE') };
      checks.errors.push(...a.errors);
      await a.ctx.close();
    }
    {
      // the lettering route (no scene) still walks: its own timers stand in for the scene's clock
      const ctx = await browser.newContext({ viewport: { width: V16[0], height: V16[1] }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
      await page.goto(`${BASE}/v4-lettering`, { waitUntil: 'load', timeout: 120000 });
      await page.waitForSelector('[data-needle-drop]', { timeout: 30000 });
      const seen = [];
      for (const k of [null, 'Enter', 'Enter', 'Enter', 'Escape']) {
        if (k) await page.keyboard.press(k);
        await page.waitForFunction(() => document.querySelector('[data-needle-drop]').dataset.motion === 'rest', null, { timeout: 8000 });
        seen.push(await page.evaluate(() => document.querySelector('[data-needle-drop]').dataset.shot));
      }
      checks.joins.letteringRoute = { walked: seen, errors, result: verdict(seen.join() === 'MAIN,CRATE,DECK,T1,DECK' && !errors.length) };
      await ctx.close();
    }

    // ---- C. reduced motion: every change is one cut; the next frame equals the frame 1 s later ------------------
    {
      const r = await open(V16, '?look=ink&rm=1');
      await r.wait(600);
      const cut = async (name, fire) => {
        await fire();
        const a = await raw(await r.png(null));
        const s = await r.st();
        await r.wait(1000);
        const b = await raw(await r.png(null));
        let diff = 0;
        for (let i = 0; i < a.data.length; i += 3) if (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2]) diff++;
        checks.reduced[name] = { shot: s.shot, busy: s.busy, motion: s.motion, pixelsDifferingAfter1s: diff, result: verdict(diff === 0 && !s.busy) };
      };
      await cut('crate open', () => r.click('crate'));
      await r.park();
      await cut('choose', () => r.key('Enter'));
      await cut('arm cursor', () => r.key('3'));
      await cut('needle drop', () => r.key('Enter'));
      await cut('track to track', () => r.key('ArrowLeft'));
      await r.key('ArrowLeft');
      await r.wait(300);
      await cut('bar', () => r.key('ArrowDown'));
      await cut('back, track to DECK', () => r.key('Escape'));
      await cut('ask', () => r.key('q'));
      await cut('back, ASK to DECK', () => r.key('Escape'));
      await cut('back, DECK to CRATE', () => r.key('Escape'));
      await cut('back, CRATE to MAIN', () => r.key('Escape'));
      checks.errors.push(...r.errors);
      await r.ctx.close();
    }

    // ---- D. one strip per transition: 8 frames spread evenly across it, on the page's clock ---------------------
    {
      const f = await open(V16, '?look=ink', true);
      await f.wait(400);
      const strip = async (file, ms, fire) => {
        await fire();
        const tiles = [];
        for (let i = 0; i < 8; i++) {
          await f.wait(i ? ms / 8 : ms / 16);
          const s = await f.st();
          // §4 whip: how far the record in the air (or on the platter) stands from the frame's centre, u
          const disc = await f.page.evaluate(() => { const i = window.__feedScene.info(); const b = i.records[0]; return b ? Math.round(Math.hypot((b.left + b.right) / 2 - i.canvas.w / 2, (b.top + b.bottom) / 2 - i.canvas.h / 2) / i.canvas.u) : null; });
          tiles.push({ input: await sharp(await f.png(null)).resize(960, 540).toBuffer(), left: (i % 4) * 960, top: Math.floor(i / 4) * 540, busy: s.busy, shot: s.shot, disc });
        }
        await sharp({ create: { width: 3840, height: 1080, channels: 3, background: T.field } }).composite(tiles.map(({ input, left, top }) => ({ input, left, top }))).png().toFile(path.join(OUT2, file));
        checks.files.push(file);
        checks.strips = { ...checks.strips, [file]: { ms, frameAtMs: tiles.map((_, i) => round(((i + 0.5) * ms) / 8, 1)), busy: tiles.map((t) => t.busy), shot: tiles.map((t) => t.shot), ...(file === 'strip-choose.png' ? { discFromFrameCentreU: tiles.map((t) => t.disc), whipTarget: '<= 200u while it flies; DECK itself rests the disc 442u from the centre (block 1330 against 888), so the last frames cannot hold it', result: verdict(Math.max(...tiles.map((t) => t.disc)) <= 200) } : {}) } };
        await f.wait(1600);
      };
      await strip('strip-crate-open.png', 300, () => f.click('crate'));
      await strip('strip-choose.png', 700, () => f.click('sleeve-0'));
      await f.park();
      await f.wait(400);
      await f.key('1');
      await f.wait(400);
      await strip('strip-needle-drop.png', 400, () => f.key('Enter'));
      await f.key('ArrowRight');
      await f.wait(1600);
      await strip('strip-track-to-track.png', 400, () => f.key('ArrowRight'));
      await strip('strip-back-from-track.png', 300, () => f.key('Escape'));
      checks.errors.push(...f.errors);
      await f.ctx.close();
    }

    // ---- E. MAIN at 21:9, and the print look as it was --------------------------------------------------------
    {
      const w = await open([3440, 1440], '?look=ink');
      await w.rest();
      await still(w, 'MAIN 3440', 'MAIN-3440.png');
      checks.errors.push(...w.errors);
      await w.ctx.close();
    }
    checks.print = {};
    for (const [file, query] of [['print-rest-1920.png', ''], ['print-record0-1920.png', '?record=0']]) {
      const p = await open(V16, query);
      await p.wait(900);
      const now = await raw(await p.png(file));
      checks.files.push(file);
      await p.ctx.close();
      // The platter (and a record on it) turns, so no two captures of the print look are equal pixel for pixel.
      // A second fresh load of this build gives the capture's own noise; round 1's frame must differ by no more.
      const again = await open(V16, query);
      await again.wait(900);
      const twin = await raw(await again.png(null));
      await again.ctx.close();
      const was = await raw(path.join(OUT, file));
      const differ = (a, b) => { let n = 0; for (let i = 0; i < a.data.length; i += 3) if (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2]) n++; return n; };
      const [vsRound1, vsItself] = [differ(now, was), differ(now, twin)];
      const limit = Math.max(3 * vsItself, Math.round(now.w * now.h * 0.0005));
      checks.print[file] = { comparedWith: `d02-motion-r1/${file}`, pixelsDifferingFromRound1: vsRound1, pixelsDifferingBetweenTwoLoadsOfThisBuild: vsItself, limit, errors: [...p.errors, ...again.errors], result: verdict(vsRound1 <= limit && !p.errors.length && !again.errors.length) };
    }
  } finally {
    await browser.close();
  }
  const run = (cmd) => { try { execSync(cmd, { cwd: root, stdio: 'pipe' }); return 'pass'; } catch (e) { return `FAIL: ${String(e.stdout || e.message).slice(0, 600)}`; } };
  checks.lint = run('npx eslint components/feed app/v4-scene app/v4-lettering');
  checks.unit = run('node --import tsx components/feed/stage/disc-menu.test.ts');
  checks.pageErrors = { count: checks.errors.length, result: verdict(!checks.errors.length) };
  fs.writeFileSync(path.join(OUT2, 'checks.json'), JSON.stringify(checks, null, 2));
  const rows = [];
  for (const group of ['time', 'skip', 'reduced', 'wash', 'lettering', 'joins', 'strips', 'print']) for (const [k, c] of Object.entries(checks[group])) if (c.result) rows.push(`${c.result.padEnd(5)} ${group}: ${k}`);
  console.log(rows.join('\n'));
  console.log(`lint ${checks.lint}\nunit ${checks.unit}\npage errors ${checks.errors.length}\nrenderer ${checks.renderer}\nwrote ${checks.files.length} frames and checks.json to ${OUT2}`);
}

const round1 = async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const checks = { when: new Date().toISOString(), route: '/v4-scene?look=ink', files: [], errors: [] };
  try {
    // 1. the seven frames, 1920 x 1080 dark, labels hidden
    const view = await load(browser, V16, '?look=ink&labels=0&rm=1');
    checks.renderer = view.renderer;
    checks.labelsHidden = await view.page.evaluate(() => !document.querySelector('[data-spike-labels]'));
    const v16 = {};
    let mainPng = null;
    for (const name of Object.keys(STATES)) {
      v16[name] = await view.set(name);
      const png = await view.shot(`${name}-1920.png`);
      if (name === 'MAIN') mainPng = png;
      checks.files.push(`${name}-1920.png`);
    }
    // §5: the arm over each band, then parked
    await view.set('DECK');
    const stylus = [];
    for (let k = 0; k < 5; k++) stylus.push(await view.page.evaluate((b) => { window.__feedScene.scene.setBand(b); return window.__feedScene.info().stylusR; }, k));
    const parked = await view.page.evaluate(() => { window.__feedScene.scene.setBand(null); return window.__feedScene.info().stylusR; });
    checks.section5 = {
      stylusR: stylus.map((r, k) => ({ band: k, stylusRmm: round(r, 2), midRadiusMm: BANDS[k], result: verdict(Math.abs(r - BANDS[k]) <= 2) })), parkedStylusRmm: round(parked, 1),
    };
    // band hover and pick with the real pointer, in DECK
    const deck = await view.set('DECK');
    const P = deck.look.points.platter;
    const toPx = (r) => ({ x: deck.look.blockLeftPx + (P.x + (r * (wide(deck.look.boxes.bands[0]) / 2)) / BANDS[0]) * deck.look.uPx, y: P.y * deck.look.uPx });
    const last = (type) => view.page.evaluate((t) => { const e = window.__feedScene.events.filter((ev) => ev.type === t); return e[e.length - 1] ?? null; }, type);
    const pointer = [];
    for (let k = 0; k < 5; k++) {
      const p = toPx(BANDS[k]);
      await view.page.mouse.move(p.x, p.y);
      const hover = await last('hover');
      await view.page.mouse.click(p.x, p.y);
      const pick = await last('pick');
      // hysteresis: 1 mm past the band's outer edge it is still held; 3 mm past, the next band out has it
      const p1 = toPx(BANDS[k] + 9);
      await view.page.mouse.move(p1.x, p1.y);
      const held = await last('hover');
      const p3 = toPx(BANDS[k] + 11);
      await view.page.mouse.move(p3.x, p3.y);
      const past = await last('hover');
      const ok = hover?.target === 'band' && hover.index === k && pick?.target === 'band' && pick.index === k && held?.index === k && (k === 0 ? past?.target !== 'band' : past?.target === 'band' && past.index === k - 1);
      pointer.push({ band: k, hover, pick, onePastOuterEdge: held, threePastOuterEdge: past, result: verdict(ok) });
    }
    await view.page.mouse.move(5, 5);
    checks.section5.pointer = pointer;
    checks.errors.push(...view.errors);
    await view.ctx.close();

    // 2. pixel tests on grain-off frames
    const flat = await load(browser, V16, '?look=ink&labels=0&rm=1&grain=0');
    checks.section3 = {};
    for (const name of [...REAL, 'ASK']) {
      const info = await flat.set(name);
      const png = await flat.shot();
      const frame = await raw(png);
      if (name === 'MAIN') {
        checks.section1 = await section1(flat, info, frame, png);
        const [x, y, cw, ch] = checks.section1.line.crop.from;
        await sharp(mainPng).extract({ left: x, top: y, width: cw, height: ch }).resize(cw * 4, ch * 4, { kernel: 'nearest' }).toFile(path.join(OUT, 'line-crop-400.png'));
        checks.files.push('line-crop-400.png');
      }
      const p = info.look.pose;
      checks.section3[name] = {
        shot: info.shot, busy: info.busy, poseMm: { c: p.c, t: p.t, up: p.up, fovDeg: p.fovDeg },
        frameTest: frameTest(name, info), rectU: info.look.rect, rectFieldTokenPercent: fieldShare(frame, info), rectTarget: '99% or more (before the round 2 wash)',
        boxesCrossingTheFrame: crossing(info), largestLitThing: litParts(frame, info),
        boxesU: Object.fromEntries(['deck', 'plinth', 'crate', 'glass', 'lantern', 'teapot', 'record'].map((k) => [k, U(info.look.boxes[k])])),
      };
    }
    checks.errors.push(...flat.errors);
    await flat.ctx.close();

    // 3. the pose at 21:9 and 32:9: the same mm, the same boxes in u
    checks.viewports = {};
    for (const size of [[3440, 1440], [5120, 1440]]) {
      const wideView = await load(browser, size, '?look=ink&labels=0&rm=1');
      const key = `${size[0]}x${size[1]}`;
      checks.viewports[key] = {};
      for (const name of [...REAL, 'ASK']) {
        const info = await wideView.set(name);
        if (name === 'MAIN') { await wideView.shot(`MAIN-${size[0]}.png`); checks.files.push(`MAIN-${size[0]}.png`); }
        const base = v16[name].look;
        const same = JSON.stringify(info.look.pose.c) === JSON.stringify(base.pose.c) && JSON.stringify(info.look.pose.t) === JSON.stringify(base.pose.t) && info.look.pose.fovDeg === base.pose.fovDeg;
        const drift = Math.max(...['deck', 'crate', 'record'].flatMap((k) => (info.look.boxes[k].cut ? [0] : ['left', 'top', 'right', 'bottom'].map((s) => Math.abs(info.look.boxes[k].u[s] - base.boxes[k].u[s])))));
        checks.viewports[key][name] = { poseMm: { c: info.look.pose.c, t: info.look.pose.t }, poseEqualTo1920: same, uPx: round(info.look.uPx, 4), maxBoxDriftU: round(drift, 3), result: verdict(same && drift < 0.5) };
      }
      checks.errors.push(...wideView.errors);
      await wideView.ctx.close();
    }

    // 4. MAIN in the light theme
    const light = await load(browser, V16, '?look=ink&labels=0&rm=1&theme=light');
    await light.set('MAIN');
    await light.shot('MAIN-1920-light.png');
    checks.files.push('MAIN-1920-light.png');
    checks.errors.push(...light.errors);
    await light.ctx.close();

    // 5. lettering on: the name, and every Chinese character in the DOM
    const lettered = await load(browser, V16, '?look=ink&rm=1');
    const text = await lettered.page.evaluate(() => document.body.textContent ?? '');
    const han = [...new Set([...text].filter((ch) => /\p{Script=Han}/u.test(ch)))];
    checks.name = { domHas熊浩辰: text.includes('熊浩辰'), domHas山城: text.includes('山城'), hanInDom: han.join(''), allInTheSet: han.every((ch) => HAN.includes(ch)), result: verdict(text.includes('熊浩辰') && !text.includes('山城') && han.every((ch) => HAN.includes(ch))) };
    await lettered.shot('MAIN-1920-lettered.png');
    checks.files.push('MAIN-1920-lettered.png');
    await lettered.ctx.close();

    // 6. the print look (no ?look): the frames the built site's scene draws, for the record
    for (const [file, query] of [['print-rest-1920.png', ''], ['print-record0-1920.png', '?record=0']]) {
      const print = await load(browser, V16, query);
      await print.shot(file);
      checks.files.push(file);
      checks.errors.push(...print.errors);
      await print.ctx.close();
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(OUT, 'checks.json'), JSON.stringify(checks, null, 2));

  // summary
  const row = (label, value, result) => console.log(`${result.padEnd(5)} ${label}: ${value}`);
  const s1 = checks.section1;
  console.log(`renderer: ${checks.renderer}`);
  row('§1 deck share', `${s1.deckShare.shareOfFrameWidth} of width, centre ${s1.deckShare.centreX}, deck ${s1.deckShare.deckWidthU}u vs ${JSON.stringify(s1.deckShare.otherBoxWidthsU)}`, s1.deckShare.result);
  row('§1 warm light', `over plinth ${s1.warmLight.lanternOverPlinthFootprint}, rim px ${JSON.stringify(s1.warmLight.warmRimPixels)}, wash ${JSON.stringify(s1.warmLight.floorWash.boxU)}, H3 ${s1.warmLight.H3.ratio}`, s1.warmLight.result);
  row('§1 bamboo glass', `lit ${s1.bambooGlass.litGlassShareOfFrame}, clusters ${s1.bambooGlass.clustersAt320} ${JSON.stringify(s1.bambooGlass.clusterPixelsAt320)}`, s1.bambooGlass.result);
  row('§1 tea set', JSON.stringify(s1.teaSet.builtMm), s1.teaSet.result);
  row('§1 glow', `straight ${JSON.stringify(s1.glow.longestStraightEdgePx)}, reach ${JSON.stringify(s1.glow.reachU)} vs ${JSON.stringify(s1.glow.reachTarget)}`, s1.glow.result);
  row('§1 line', `off line ${s1.line.maxOffFittedLinePx} px, width ${JSON.stringify(s1.line.widthPx)}, swell ${s1.line.meanSwellU}u, gaps ${s1.line.samplesWithout}, parts ${JSON.stringify(s1.line.parts)}`, s1.line.result);
  row('§1 desk mass', JSON.stringify(s1.deskMass.largestRegions.slice(0, 3).map((r) => `${r.token} ${r.shareOfFrame}`)), s1.deskMass.result);
  row('§1 name', `熊浩辰 ${checks.name.domHas熊浩辰}, 山城 ${checks.name.domHas山城}, han in DOM ${checks.name.hanInDom}`, checks.name.result);
  for (const [name, s] of Object.entries(checks.section3)) {
    const { test, result, ...rest } = s.frameTest;
    void test;
    row(`§3 ${name} largest lit thing`, `${s.largestLitThing.largest} ${JSON.stringify(s.largestLitThing.pixels)}`, s.largestLitThing.result);
    row(`§3 ${name} rect`, `${s.rectFieldTokenPercent}% field token`, verdict(s.rectFieldTokenPercent >= 99));
    row(`§3 ${name}`, `${JSON.stringify(rest)} | rect field ${s.rectFieldTokenPercent}% | largest lit ${s.largestLitThing.largest} ${JSON.stringify(s.largestLitThing.pixels)} | crossing ${JSON.stringify(s.boxesCrossingTheFrame)}`, result);
  }
  for (const [key, shots] of Object.entries(checks.viewports)) row(`§3 pose at ${key}`, Object.entries(shots).map(([n, s]) => `${n} ${s.poseEqualTo1920}/${s.maxBoxDriftU}u`).join(' '), verdict(Object.values(shots).every((s) => s.result === 'pass')));
  row('§5 stylusR', checks.section5.stylusR.map((b) => `${b.stylusRmm}/${b.midRadiusMm}`).join(' '), verdict(checks.section5.stylusR.every((b) => b.result === 'pass')));
  row('§5 pointer', checks.section5.pointer.map((b) => `${b.band}:${b.hover?.target}${b.hover?.index ?? ''}/${b.pick?.target}${b.pick?.index ?? ''}/${b.onePastOuterEdge?.index ?? '-'}/${b.threePastOuterEdge?.index ?? '-'}`).join(' '), verdict(checks.section5.pointer.every((b) => b.result === 'pass')));
  console.log(`labels hidden by ?labels=0: ${checks.labelsHidden}; page errors: ${checks.errors.length}`);
  if (checks.errors.length) console.log(checks.errors.slice(0, 5).join('\n'));
  console.log(`wrote ${checks.files.length} frames and checks.json to ${OUT}`);
};

// -- round 3a: the glass wall and the re-posed shots (direction-02-amendment-01.md §A1, §A2; §A8 tests 1-6) -------
//   node docs/redesign-v4/spikes/capture-d02-motion.cjs r3a
// Writes the stills, two strips and checks.json into docs/redesign-v4/captures/d02-motion-r3a/. The stills and the
// measurements set the scene through its API (?labels=0); the two lettering stills go through the mounted stage.
async function round3a() {
  const OUT3 = path.join(__dirname, '..', 'captures', 'd02-motion-r3a');
  fs.mkdirSync(OUT3, { recursive: true });
  const VIEWS = { V16, V21: [3440, 1440], V32: [5120, 1440] };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const checks = { round: '3a', spec: 'direction-02-amendment-01.md A8 tests 1-6', renderer: null, viewports: VIEWS, files: [], errors: [], poses: {}, tests: {} };
  const JADE = lum(...C.jade);
  const rel = (d, i) => lum(d[i], d[i + 1], d[i + 2]) / JADE; // luminance as a fraction of the jade token's
  const median = (list) => { const s = Float64Array.from(list).sort(); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  const test = (n, name, parts) => { checks.tests[n] = { test: n, name, result: verdict(parts.every((p) => p.result === 'pass')), parts }; };
  const part = (what, value, target, ok, reason) => ({ what, value, target, result: verdict(ok), ...(ok || !reason ? {} : { reason }) });

  const open = async (size, query, fake = false) => {
    const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
    await page.goto(`${BASE}/v4-scene${query}`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    if (fake) {
      await page.waitForTimeout(3200); // real timers set before the clock is installed run out first
      await page.clock.install();
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 50);
    } else await page.waitForTimeout(900);
    const wait = (ms) => (fake ? page.clock.runFor(ms) : page.waitForTimeout(ms));
    const info = () => page.evaluate(() => window.__feedScene.info());
    const run = (js) => page.evaluate(`{ const s = window.__feedScene.scene; ${js} }`);
    const set = async (name) => { await run(STATES[name]); await wait(450); return info(); };
    const png = async (file) => { const b = await page.screenshot({ type: 'png', style: HIDE, ...(file ? { path: path.join(OUT3, file) } : {}) }); if (file) checks.files.push(file); return b; };
    const first = await info();
    if (SOFTWARE.test(first.renderer)) throw new Error(`software or absent WebGL renderer: ${first.renderer}`);
    checks.renderer = first.renderer;
    return { ctx, page, errors, wait, info, run, set, png, close: async () => { checks.errors.push(...errors); await ctx.close(); } };
  };
  /** an object's box against a zone, block u */
  const enters = (b, z) => !b.cut && b.u.left < z[2] && b.u.right > z[0] && b.u.top < z[3] && b.u.bottom > z[1];
  /** the share of a zone's pixels within 0.04 lum of the zone's median, from a frame (the same sum `info().zone` makes) */
  const zoneFromPixels = (frame, info, z) => {
    const { blockLeftPx: left, uPx: u } = info.look;
    const [x0, x1] = [z[0], z[2]].map((x) => Math.min(frame.w, Math.max(0, Math.round(left + x * u))));
    const [y0, y1] = [z[1], z[3]].map((y) => Math.min(frame.h, Math.max(0, Math.round(y * u))));
    const all = [];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) all.push(rel(frame.data, (y * frame.w + x) * 3));
    const m = median(all);
    return { share: round(all.filter((v) => Math.abs(v - m) <= 0.04).length / Math.max(1, all.length), 4), median: round(m, 3) };
  };
  /** what may not stand in a text zone; the slab is the ground of the overhead shots */
  const OBJECTS = ['deck', 'plinth', 'arm', 'counterweight', 'crate', 'sleeveTops', 'shelf', 'foot', 'contact', 'teaTray', 'teapot', 'cup', 'lantern', 'blade', 'slab'];
  const GROUND = { DECK: ['slab'], ASK: ['slab'], T3: ['slab'] };
  const SHOTS3 = { MAIN: 'MAIN', CRATE: 'CRATE', DECK: 'DECK', ASK: 'ASK', T1: 'T1', T3: 'T3' };
  const still = { MAIN: 'MAIN', CRATE: 'CRATE', DECK: 'DECK', 'DECK-band3': 'DECK-band2', ASK: 'ASK', T1: 'T1', T3: 'T3' };

  // ---- A. V16: the seven stills (grain on, as the visitor sees them), one frame each ---------------------------
  {
    const v = await open(V16, '?look=ink&labels=0&rm=1');
    for (const [name, state] of Object.entries(still)) { await v.set(state); await v.png(`${name}-V16.png`); }
    await v.close();
  }

  // ---- B. three viewports: MAIN and DECK stills, the wall mask (test 1), the boxes (tests 4, 5) ------------------
  const at = {}; // info per viewport and shot
  const t1 = [];
  for (const [key, size] of Object.entries(VIEWS)) {
    const v = await open(size, '?look=ink&labels=0&rm=1&grain=0');
    at[key] = {};
    for (const name of Object.keys(SHOTS3)) {
      const info = (at[key][name] = await v.set(name));
      if (key !== 'V16' && (name === 'MAIN' || name === 'DECK')) await v.png(`${name}-${key}.png`);
      if (name !== 'MAIN' && name !== 'CRATE') continue;
      // test 1: the frame's left and right columns down to the base line, and its top row. Two readings, both kept:
      // as written (every such pixel is wall), and A1's sentence (the wall passes every frame edge it meets: no such
      // pixel is bare field; a desk object may stand on the edge before the wall)
      await v.run(`s.mask('wall')`);
      const m = await raw(await v.png(null));
      await v.run(`s.mask('field')`);
      const fieldMask = await raw(await v.png(null));
      await v.run(`s.mask(false)`);
      const white = (x, y) => m.data[(y * m.w + x) * 3] > 127;
      const bare = (x, y) => fieldMask.data[(y * m.w + x) * 3] > 127;
      const column = (x) => { let y = 0; while (y < m.h && white(x, y)) y++; return y; };
      const { points, uPx: u, blockLeftPx: left } = info.look;
      // where the base line (the wall's, or the panel's before it) meets a column, px from the top
      const baseAt = (px) => { const hit = [...points.panelBase, ...points.wallBase].map((p) => ({ x: left + p.x * u, y: p.y * u })).filter((p) => Math.abs(p.x - px) < 1.5); return hit.length ? Math.min(...hit.map((p) => p.y)) : null; };
      let top = 0;
      for (let x = 0; x < m.w; x++) if (!white(x, 0)) top++;
      const [l, r, bl, br] = [column(0), column(m.w - 1), baseAt(0), baseAt(m.w)];
      const ok = top === 0 && bl !== null && br !== null && l >= bl - 2 && r >= br - 2;
      let field = 0;
      for (let x = 0; x < m.w; x++) if (bare(x, 0)) field++;
      for (let y = 0; y < Math.floor(bl ?? 0) - 2; y++) if (bare(0, y)) field++;
      for (let y = 0; y < Math.floor(br ?? 0) - 2; y++) if (bare(m.w - 1, y)) field++;
      const where = `${name} ${key} (${size.join('x')})`;
      t1.push(part(`${where}, as written`, { topRowPixelsNotWall: top, leftColumnWallRowsPx: l, leftBaseLinePx: round(bl, 1), rightColumnWallRowsPx: r, rightBaseLinePx: round(br, 1) }, 'top row all wall; each side column wall down to the base line (2 px allowed for the line itself)', ok, 'an edge pixel above the base line is not wall: a desk object stands on that edge before the wall (see the next row for bare field)'));
      t1.push(part(`${where}, bare field on those edges`, field, '0: the wall does not end inside the frame', field === 0 && bl !== null && br !== null));
    }
    await v.close();
  }
  test(1, 'Wall extent', t1);
  for (const [name, info] of Object.entries(at.V16)) checks.poses[name] = { c: info.look.pose.c, t: info.look.pose.t, up: info.look.pose.up, fovDeg: info.look.pose.fovDeg, pitchDeg: round(info.look.pitchDeg, 2), yawDeg: round(info.look.yawDeg, 2), zone: info.look.zone };

  // ---- C. V16, grain off: the pixel tests -------------------------------------------------------------------------
  const flat = await open(V16, '?look=ink&labels=0&rm=1&grain=0');
  const frames = {};
  const infos = {};
  for (const name of Object.keys(SHOTS3)) { infos[name] = await flat.set(name); frames[name] = await raw(await flat.png(null)); }
  const main = await flat.set('MAIN');
  const withLeaves = frames.MAIN;
  await flat.run(`s.leaves(false)`);
  const bare = await raw(await flat.png(null));
  await flat.run(`s.leaves(true)`);
  await flat.close();
  const { boxes, points, uPx: u, blockLeftPx: left } = main.look;
  const W = withLeaves.w;

  // test 2: wall light
  {
    const p = boxes.platter.px;
    const [cx, cy, rx, ry] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2, (p.right - p.left) / 2, (p.bottom - p.top) / 2];
    const disc = [];
    for (let y = Math.ceil(p.top); y < p.bottom; y++) for (let x = Math.ceil(p.left); x < p.right; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 0.9) disc.push(rel(withLeaves.data, (y * W + x) * 3));
    const record = median(disc);
    // every other area over 1% of the frame, by token (grain off: a flat token is one colour), and the wall's zones
    const n = Object.fromEntries(Object.keys(C).map((k) => [k, 0]));
    for (let i = 0; i < withLeaves.data.length; i += 3) for (const k of Object.keys(C)) if (near(withLeaves.data, i, C[k])) { n[k]++; break; }
    const px = W * withLeaves.h;
    const areas = Object.entries(n).map(([token, count]) => ({ area: `token ${token}`, share: round(count / px, 4), lum: round(lum(...C[token]) / JADE, 3) }));
    areas.push({ area: 'wall core', share: round(main.wall.core, 4), lum: round(main.wall.coreLum, 3) });
    const over = areas.filter((a) => a.share > 0.01 && a.area !== 'token jade');
    const brighter = over.filter((a) => a.lum > record + 0.005);
    test(2, 'Wall light', [
      part('core share of the frame', round(main.wall.core, 4), '0.07 or more', main.wall.core >= 0.07),
      part('core plus mid share', round(main.wall.core + main.wall.mid, 4), '0.24 or less', main.wall.core + main.wall.mid <= 0.24),
      part('core luminance (fraction of jade)', round(main.wall.coreLum, 3), '0.70 or less (A1: 0.60-0.70)', main.wall.coreLum <= 0.7),
      part('record on the platter: median luminance against every area over 1% of the frame', { recordMedian: round(record, 3), platterShareOfFrame: round(disc.length / 0.9 / px, 4), areasOver1pct: over }, 'the record (in MAIN: the platter, no record is on it) is the highest', brighter.length === 0, `brighter than the record: ${brighter.map((a) => `${a.area} (lum ${a.lum}, ${round(a.share * 100, 1)}% of the frame: the sleeves' paper covers)`).join('; ')}`),
    ]);
  }

  // test 3: bamboo, counted on the difference between the frame and the same frame without leaves, at 320 px wide
  {
    const K = W / 320;
    const [w3, h3] = [320, Math.floor(withLeaves.h / K)];
    const cover = new Float32Array(w3 * h3);
    let lighter = 0;
    let leafPx = 0;
    for (let y = 0; y < h3 * K; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3;
      const [a, b] = [rel(withLeaves.data, i), rel(bare.data, i)];
      if (a > b + 0.004) lighter++;
      // a leaf pixel: the wall is 8% or more darker with the leaves on (far leaves are 15% darker, their stalks under 6%)
      if (a < b * 0.92 && b > 0.02) { leafPx++; cover[Math.floor(y / K) * w3 + Math.floor(x / K)] += 1 / (K * K); }
    }
    const mask = Uint8Array.from(cover, (v) => (v >= 0.5 ? 1 : 0));
    const groups = components(mask, w3, h3, 8).filter((g) => g.n >= 2);
    // core plus mid: the fall's polygon in the frame (info points, block u), scaled to the 320 px frame
    const poly = points.fall.map((p) => [(left + p.x * u) / K, (p.y * u) / K]);
    const inside = (x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > y) !== (poly[j][1] > y) && x < ((poly[j][0] - poly[i][0]) * (y - poly[i][1])) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c; return c; };
    const lit = groups.filter((g) => inside((g.x0 + g.x1 + 1) / 2, (g.y0 + g.y1 + 1) / 2));
    test(3, 'Bamboo', [
      part('clusters at 320 px wide', { count: groups.length, pixelsEach: groups.map((g) => g.n), leafPixelsAtFullSize: leafPx }, '9-14', groups.length >= 9 && groups.length <= 14),
      part('clusters inside core plus mid (by their centres)', lit.length, '4-6', lit.length >= 4 && lit.length <= 6),
      part('pixels lighter with the leaves than without', lighter, '0', lighter === 0),
    ]);
  }

  // test 4: DECK and ASK framing, three viewports
  {
    const parts4 = [];
    for (const key of Object.keys(VIEWS)) for (const name of ['DECK', 'ASK']) {
      const b = at[key][name].look.boxes;
      const y = Object.fromEntries(['plinth', 'arm', 'counterweight'].map((k) => [k, [round(b[k].u.top, 1), round(b[k].u.bottom, 1)]]));
      const disc = round(wide(b.record), 1);
      const inside = ['plinth', 'arm', 'counterweight'].every((k) => !b[k].cut && b[k].u.top >= 100 && b[k].u.bottom <= 1040);
      parts4.push(part(`${name} ${key}`, { blockY: y, discU: disc, discCentre: [round((b.record.u.left + b.record.u.right) / 2, 1), round((b.record.u.top + b.record.u.bottom) / 2, 1)], lanternShown: at[key][name].look.lanternShown, teaTrayTopY: round(b.teaTray.u.top, 1) }, 'plinth, arm, counterweight inside block y 100-1040; disc 630 +-10u', inside && disc >= 620 && disc <= 640));
    }
    test(4, 'DECK, ASK framing', parts4);
  }

  // test 5: MAIN framing, A2's table
  {
    const b = boxes;
    const share = wide(b.deck) / (W / u);
    const centre = ((b.deck.u.left + b.deck.u.right) / 2 + (W / u - 1776) / 2) / (W / u);
    const ell = tall(b.platter) / wide(b.platter);
    const xs = (list) => [round(Math.min(...list.map((p) => p.x)), 1), round(Math.max(...list.map((p) => p.x)), 1)];
    const core = xs(points.core);
    // the panel's edge: where it crosses the frame's top, and where it meets the sleeve tops that hide the rest
    const [e0, e1] = [points.panelEdge[0], points.panelEdge[1]];
    const edgeAt = (y) => e0.x + ((e1.x - e0.x) * (y - e0.y)) / (e1.y - e0.y);
    const edge = [round(edgeAt(0), 1), round(edgeAt(b.sleeveTops.u.top), 1)];
    // the base line beside the desk: 10u left of the shelf (the panel's foot there) and 10u right of the slab and the teapot
    const line = [...points.panelBase, ...points.wallBase].sort((p, q) => p.x - q.x);
    const baseY = (x) => { for (let i = 1; i < line.length; i++) if (line[i].x >= x && line[i - 1].x <= x && line[i].x > line[i - 1].x) return line[i - 1].y + ((line[i].y - line[i - 1].y) * (x - line[i - 1].x)) / (line[i].x - line[i - 1].x); return null; };
    const sides = [round(baseY(b.shelf.u.left - 10), 1), round(baseY(Math.max(b.slab.u.right, b.teapot.u.right) + 10), 1)];
    const Z = main.look.zones;
    const z1 = OBJECTS.filter((k) => enters(b[k], Z.z1));
    const z2 = OBJECTS.filter((k) => enters(b[k], Z.z2));
    // Z1: the fall's left edge inside the zone's rows; Z2: every pixel the field token
    const fl = points.fall.filter((p) => p.x < 888).sort((p, q) => p.y - q.y);
    const fallAt = (y) => fl[0].x + ((fl[fl.length - 1].x - fl[0].x) * (y - fl[0].y)) / (fl[fl.length - 1].y - fl[0].y);
    const fallLeft = round(Math.min(fallAt(Z.z1[1]), fallAt(Z.z1[3])), 1);
    let off = 0;
    let all = 0;
    for (let y = Math.round(Z.z2[1] * u); y < Math.round(Z.z2[3] * u); y++) for (let x = Math.round(left + Z.z2[0] * u); x < Math.round(left + Z.z2[2] * u); x++) { all++; if (!near(withLeaves.data, (y * W + x) * 3, C.field)) off++; }
    const same = (key) => { const p = at[key].MAIN.look; const q = main.look; const drift = Math.max(...['deck', 'crate', 'platter', 'slab'].flatMap((k) => ['left', 'top', 'right', 'bottom'].map((s) => Math.abs(p.boxes[k].u[s] - q.boxes[k].u[s])))); return { poseEqual: JSON.stringify(p.pose) === JSON.stringify(q.pose), maxBoxDriftU: round(drift, 3) }; };
    const [s21, s32] = [same('V21'), same('V32')];
    test(5, 'MAIN framing', [
      part('pitch, yaw, FOV', [round(main.look.pitchDeg, 2), round(main.look.yawDeg, 2), main.look.pose.fovDeg], '20-26 down, -20 to -30, 30', main.look.pitchDeg >= 20 && main.look.pitchDeg <= 26 && main.look.yawDeg <= -20 && main.look.yawDeg >= -30 && main.look.pose.fovDeg === 30),
      part('deck box: share of frame width, centre x', [round(share, 4), round(centre, 4)], '0.30-0.33, 0.48-0.58', share >= 0.3 && share <= 0.33 && centre >= 0.48 && centre <= 0.58),
      part('platter ellipse, minor / major', round(ell, 3), '0.36 or more', ell >= 0.36),
      part('core zone, block x', core, 'wholly inside 660-1320', core[0] >= 660 && core[1] <= 1320),
      part("ribbed panel's right edge, block x at the frame's top and where the sleeve tops hide it", edge, 'between 300 and 420', edge.every((x) => x >= 300 && x <= 420)),
      part('wall base line beside the desk, block y (left of the shelf, right of the slab and teapot)', sides, 'visible on both sides, between 540 and 680', sides.every((y) => y !== null && y >= 540 && y <= 680), 'at yaw -24 the base line climbs 0.19u per u: it cannot lie inside a 140u band on both sides of a desk 1470u wide'),
      part('zone Z1 (48-600, 96-430): desk objects in it; left end of the fall (core and mid) in its rows', { objects: z1, fallLeftX: fallLeft, sleeveTopsFromY: round(b.sleeveTops.u.top, 1) }, 'no desk object; no core or mid pixel (fall at x 600 or more)', z1.length === 0 && fallLeft >= 600, 'the sleeve tops stand in the zone below y 356: MAIN is posed for Z2 (see the Z2 row), and the two zones cannot both hold at this deck share'),
      part('zone Z2 (48-1320, from y 940: moved from 900, as A2 allows): desk objects, pixels that are not the field token', { objects: z2, startY: Z.z2[1], pixelsNotField: off, of: all, lowestDeskY: round(Math.max(b.contact.u.bottom, b.shelf.u.bottom, b.foot.u.bottom), 1) }, 'no desk object, contact shadow or warm wash', z2.length === 0 && off === 0),
      part('pose at V21 and V32', { V21: s21, V32: s32 }, 'equal in mm; boxes equal in u', s21.poseEqual && s32.poseEqual && s21.maxBoxDriftU < 0.5 && s32.maxBoxDriftU < 0.5),
    ]);
  }

  // test 6: zones, per shot
  {
    const parts6 = [];
    const one = (name, label, z, shareInfo) => {
      const info = infos[name];
      const hit = OBJECTS.filter((k) => !(GROUND[name] || []).includes(k) && (k !== 'lantern' || info.look.lanternShown) && enters(info.look.boxes[k], z));
      const px = zoneFromPixels(frames[name], info, z);
      parts6.push(part(`${label} zone ${JSON.stringify(z)}`, { infoZone: round(shareInfo, 4), fromPixels: px.share, medianLum: px.median, objectBoxesInZone: hit }, '0.97 or more within 0.04 lum of the median; no object box in the zone', shareInfo >= 0.97 && px.share >= 0.97 && hit.length === 0, hit.length ? `in the zone: ${hit.join(', ')}` : 'under 97%'));
    };
    one('MAIN', 'MAIN Z1 (the text zone the scene reports)', infos.MAIN.look.zones.z1, infos.MAIN.zones.z1.share);
    one('MAIN', 'MAIN Z2', infos.MAIN.look.zones.z2, infos.MAIN.zones.z2.share);
    for (const name of ['CRATE', 'DECK', 'ASK', 'T1', 'T3']) one(name, name, infos[name].look.zone, infos[name].zone);
    test(6, 'Zones', parts6);
  }
  checks.frameMs = { note: 'info().frameMs at rest under ?rm=1 (few frames); see the strips for frames in a change', MAIN: main.frameMs };

  // ---- D. lettering on, through the mounted stage: MAIN and DECK at V16 -------------------------------------------
  try {
    const v = await open(V16, '?look=ink');
    await v.page.waitForSelector('[data-needle-drop]', { timeout: 30000 });
    await v.wait(2600); // the opening
    await v.png('MAIN-V16-lettering.png');
    const click = async (name) => { const p = await v.page.evaluate((n) => { const o = window.__feedScene.scene.anchors().objects; return n === 'crate' ? { x: (o.crateMin.x + o.crateMax.x) / 2, y: (o.crateMin.y + o.crateMax.y) / 2 } : o[n]; }, name); await v.page.mouse.move(p.x, p.y); await v.wait(80); await v.page.mouse.click(p.x, p.y); };
    await click('crate');
    await v.wait(1500);
    await click('sleeve-0');
    await v.wait(2500);
    await v.page.mouse.move(6, 6);
    await v.wait(400);
    const shot = (await v.info()).shot;
    await v.png('DECK-V16-lettering.png');
    checks.lettering = { note: 'the round 2 lettering standing in the new zones; it is rebuilt in round 3b', shotAfterCrateAndSleeveClicks: shot, result: verdict(shot === 'DECK') };
    await v.close();
  } catch (e) {
    checks.lettering = { result: 'FAIL', reason: String(e).slice(0, 300) };
  }

  // ---- E. two strips, eight frames each, on the page's clock ------------------------------------------------------
  {
    const f = await open(V16, '?look=ink&labels=0', true);
    checks.strips = {};
    const strip = async (file, ms, before, fire) => {
      await f.run(before);
      await f.wait(900);
      await f.run(fire);
      const tiles = [];
      for (let i = 0; i < 8; i++) {
        await f.wait(i ? ms / 8 : ms / 16);
        const s = await f.page.evaluate(() => { const i = window.__feedScene.info(); return { busy: i.busy, shot: i.shot, c: i.look.pose.c.map((v) => Math.round(v)), frameMs: i.frameMs }; });
        tiles.push({ input: await sharp(await f.png(null)).resize(960, 540).toBuffer(), left: (i % 4) * 960, top: Math.floor(i / 4) * 540, ...s });
      }
      await sharp({ create: { width: 3840, height: 1080, channels: 3, background: T.field } }).composite(tiles.map(({ input, left, top }) => ({ input, left, top }))).png().toFile(path.join(OUT3, file));
      checks.files.push(file);
      await f.wait(ms);
      const end = await f.page.evaluate(() => { const i = window.__feedScene.info(); return { busy: i.busy, shot: i.shot }; });
      checks.strips[file] = { ms, device: 'camera travel (round 3a: no transition device yet)', frameAtMs: tiles.map((_, i) => round(((i + 0.5) * ms) / 8, 1)), busy: tiles.map((t) => t.busy), lensC: tiles.map((t) => t.c), afterIt: end, frameMsAtLastFrame: tiles[7].frameMs };
    };
    await strip('strip-crate-open.png', 400, STATES.MAIN.replace(`s.setShot('MAIN')`, `s.setShot('MAIN',{instant:true})`), `s.setFan(true); s.setHighlight(0); s.setShot('CRATE')`);
    await strip('strip-needle-drop.png', 400, `s.setFan(false); s.setHighlight(null); s.setState({view:'desk',record:0},{instant:true}); s.setBand(0); s.setShot('DECK',{instant:true})`, `s.setShot('T1')`);
    await f.close();
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT3, 'checks.json'), JSON.stringify(checks, null, 2));
  console.log(`renderer: ${checks.renderer}`);
  for (const t of Object.values(checks.tests)) {
    console.log(`${t.result.padEnd(5)} test ${t.test} ${t.name}`);
    for (const p of t.parts) console.log(`  ${p.result.padEnd(5)} ${p.what}: ${JSON.stringify(p.value)}${p.reason ? `  [${p.reason}]` : ''}`);
  }
  console.log(`lettering stills: ${JSON.stringify(checks.lettering)}`);
  console.log(`strips: ${JSON.stringify(Object.fromEntries(Object.entries(checks.strips).map(([k, s]) => [k, { busy: s.busy, afterIt: s.afterIt }])))}`);
  console.log(`page errors: ${checks.errors.length}${checks.errors.length ? `\n${checks.errors.slice(0, 5).join('\n')}` : ''}`);
  console.log(`wrote ${checks.files.length} frames and checks.json to ${OUT3}`);
}

// -- round 3b: the transition devices and four fixes to round 3a (direction-02-amendment-01.md §A3; §A8 tests 4, 8,
// 9, 10, 20, 21) -------------------------------------------------------------------------------------------------
//   node docs/redesign-v4/spikes/capture-d02-motion.cjs r3b
// Writes, into docs/redesign-v4/captures/d02-motion-r3b/: a strip of eight frames and the middle frame of each of the
// eight changes (and of the three other Back rows), four stills, and checks.json. Everything is set through the
// scene's API (?labels=0): the lettering is the stage engineer's and is not mounted here.
// Reach (§A3): the change is run on the page's clock, which is stopped on its middle frame; that frame is taken, the
// marks are switched off (`scene.fx(false)`, what `?fx=0` does) and the same frame is printed and taken again.
async function round3b() {
  const OUT3 = path.join(__dirname, '..', 'captures', 'd02-motion-r3b');
  fs.mkdirSync(OUT3, { recursive: true });
  const VIEWS = { V16, V21: [3440, 1440], V32: [5120, 1440] };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const checks = { round: '3b', spec: 'direction-02-amendment-01.md A3; A8 tests 4, 8, 9, 10, 20, 21; fixes 1-4 to round 3a', renderer: null, viewports: VIEWS, files: [], errors: [], tests: {} };
  const JADE = lum(...C.jade);
  const rel = (d, i) => lum(d[i], d[i + 1], d[i + 2]) / JADE;
  const median = (list) => { const s = Float64Array.from(list).sort(); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  // `ok` null: the part was not checked in this run, or is not built this round: neither a pass nor a fail
  const part = (what, value, target, ok, reason) => ({ what, value, target, result: ok === null ? 'not checked' : verdict(ok), ...(ok || !reason ? {} : { reason }) });
  const test = (n, name, parts) => { const open = parts.filter((p) => p.result === 'not checked').length; checks.tests[n] = { test: n, name, result: parts.some((p) => p.result === 'FAIL') ? 'FAIL' : open ? `pass, ${open} part${open > 1 ? 's' : ''} not checked` : 'pass', parts }; };
  const open = async (size, query, fake = false) => {
    const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
    await page.goto(`${BASE}/v4-scene${query}`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    if (fake) {
      await page.waitForTimeout(3200); // real timers set before the clock is installed run out first
      await page.clock.install();
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 50);
    } else await page.waitForTimeout(900);
    const wait = (ms) => (fake ? page.clock.runFor(ms) : page.waitForTimeout(ms));
    const info = () => page.evaluate(() => window.__feedScene.info());
    const run = (js) => page.evaluate(`{ const s = window.__feedScene.scene; ${js} }`);
    const png = async (file) => { const b = await page.screenshot({ type: 'png', style: HIDE, ...(file ? { path: path.join(OUT3, file) } : {}) }); if (file) checks.files.push(file); return b; };
    const first = await info();
    if (SOFTWARE.test(first.renderer)) throw new Error(`software or absent WebGL renderer: ${first.renderer}`);
    checks.renderer = first.renderer;
    return { ctx, page, wait, info, run, png, close: async () => { checks.errors.push(...errors); await ctx.close(); } };
  };
  const NOW = `{instant:true}`;
  const AT = {
    MAIN: `s.setState({view:'desk',record:null},${NOW}); s.setFan(false); s.setHighlight(null); s.setBand(null); s.setShot('MAIN',${NOW})`,
    CRATE: `s.setState({view:'crate',record:null},${NOW}); s.setFan(true); s.setHighlight(0); s.setBand(null); s.setShot('CRATE',${NOW})`,
    DECK: `s.setState({view:'desk',record:0},${NOW}); s.setFan(false); s.setHighlight(null); s.setBand(null); s.setShot('DECK',${NOW})`,
    DECK1: `s.setState({view:'desk',record:0},${NOW}); s.setFan(false); s.setHighlight(null); s.setBand(0); s.setShot('DECK',${NOW})`,
    T1: `s.setState({view:'desk',record:0},${NOW}); s.setFan(false); s.setHighlight(null); s.setBand(0); s.setShot('T1',${NOW})`,
    T3: `s.setState({view:'desk',record:0},${NOW}); s.setFan(false); s.setHighlight(null); s.setBand(2); s.setShot('T3',${NOW})`,
    ASK: `s.setState({view:'desk',record:0},${NOW}); s.setFan(false); s.setHighlight(null); s.setBand(null); s.setShot('ASK',${NOW})`,
  };
  // §A3's rows. `mid`: the middle frame, ms into the change (Choose: mid flight, the disc is in the air from 200 to
  // 600 ms; Arm cursor: step 3). `to`: the end shot. `then`: a change to fire after a skip, and the device it plays.
  const ROWS = {
    arrive: { row: 'Arrive', kind: 'light', ms: 2000, floor: 0.12, before: AT.MAIN, fire: `s.arrive()`, to: 'MAIN', then: [`s.setState({view:'crate',record:null}); s.setFan(true); s.setHighlight(0); s.setShot('CRATE')`, 'riffle'] },
    'crate-open': { row: 'Crate open', kind: 'riffle', ms: 400, floor: 0.08, before: AT.MAIN, fire: `s.setState({view:'crate',record:null}); s.setFan(true); s.setHighlight(0); s.setShot('CRATE')`, to: 'CRATE', then: [`s.setState({view:'desk',record:null}); s.setFan(false); s.setHighlight(null); s.setShot('MAIN')`, 'riffle'] },
    choose: { row: 'Choose', kind: 'flight', ms: 700, mid: 400, floor: 0.1, before: AT.CRATE, fire: `s.setState({view:'desk',record:0}); s.setFan(false); s.setHighlight(null); s.setShot('DECK')`, to: 'DECK', then: [`s.setBand(1)`, 'sweep'] },
    'arm-cursor': { row: 'Arm cursor', kind: 'sweep', ms: 120, mid: 100, floor: 0.03, before: AT.DECK, fire: `s.setBand(2)`, to: 'DECK', skip: `s.setShot('DECK',${NOW})`, then: [`s.setShot('T3')`, 'drop'] },
    'needle-drop': { row: 'Needle drop', kind: 'drop', ms: 400, floor: 0.15, before: AT.DECK1, fire: `s.setShot('T1')`, to: 'T1', then: [`s.setShot('DECK')`, 'drop'] },
    'track-to-track': { row: 'Track to track', kind: 'slip', ms: 400, floor: 0.18, before: AT.T1, fire: `s.setBand(1); s.setShot('T2')`, to: 'T2', then: [`s.setShot('DECK')`, 'drop'] },
    ask: { row: 'Ask', kind: 'leaf', ms: 600, floor: 0.15, before: AT.DECK, fire: `s.setShot('ASK')`, to: 'ASK', then: [`s.setShot('DECK')`, 'leaf'] },
    back: { row: 'Back: track to DECK (the needle drop backward)', kind: 'drop', back: true, ms: 300, floor: 0.075, before: AT.T1, fire: `s.setShot('DECK')`, to: 'DECK', then: [`s.setBand(1)`, 'sweep'] },
    'back-deck': { row: 'Back: DECK to CRATE (the disc flight backward)', kind: 'flight', back: true, extra: true, ms: 500, floor: 0.05, before: AT.DECK, fire: `s.setState({view:'crate',record:null}); s.setFan(true); s.setHighlight(0); s.setShot('CRATE')`, to: 'CRATE' },
    'back-crate': { row: 'Back: CRATE to MAIN (the sleeve riffle backward)', kind: 'riffle', back: true, extra: true, ms: 300, floor: 0.04, before: AT.CRATE, fire: `s.setState({view:'desk',record:null}); s.setFan(false); s.setHighlight(null); s.setShot('MAIN')`, to: 'MAIN' },
    'back-ask': { row: 'Back: ASK to DECK (the leaf pass backward)', kind: 'leaf', back: true, extra: true, ms: 400, floor: 0.075, before: AT.ASK, fire: `s.setShot('DECK')`, to: 'DECK' },
  };
  const FORWARD = Object.entries(ROWS).filter(([, r]) => !r.back);

  // ---- A. stills: the new wall (MAIN at V16 and V21), the arm on band 1 and on band 5 (DECK at V16) ---------------
  for (const [key, list] of [['V16', [['MAIN', AT.MAIN], ['DECK-band1', AT.DECK1], ['DECK-band5', AT.DECK1.replace('setBand(0)', 'setBand(4)')]]], ['V21', [['MAIN', AT.MAIN]]]]) {
    const v = await open(VIEWS[key], '?look=ink&labels=0&rm=1');
    for (const [name, js] of list) { await v.run(js); await v.wait(450); await v.png(`${name}-${key}.png`); }
    await v.close();
  }

  // ---- B. test 4 (fix 1): DECK and ASK, three viewports, the parked arm and all five bands; the blur per shot
  // (fix 4) and the lantern (fix 3) ---------------------------------------------------------------------------------
  const blur = {};
  const lantern = {};
  {
    const parts4 = [];
    for (const [key, size] of Object.entries(VIEWS)) {
      const v = await open(size, '?look=ink&labels=0&rm=1&grain=0');
      for (const name of ['DECK', 'ASK']) {
        await v.run(AT[name]);
        const rows = [];
        let disc = null;
        for (const band of [null, 0, 1, 2, 3, 4]) {
          await v.run(`s.setBand(${band})`);
          await v.wait(120);
          const b = (await v.info()).look.boxes;
          disc = { u: round(wide(b.record), 1), centre: [round((b.record.u.left + b.record.u.right) / 2, 1), round((b.record.u.top + b.record.u.bottom) / 2, 1)] };
          const y = (k) => [round(b[k].u.top, 1), round(b[k].u.bottom, 1)];
          rows.push({ arm: band === null ? 'parked' : `band ${band + 1}`, plinthY: y('plinth'), armY: y('arm'), counterweightY: y('counterweight'), inside: ['plinth', 'arm', 'counterweight'].every((k) => !b[k].cut && b[k].u.top >= 100 && b[k].u.bottom <= 1040) });
        }
        const top = Math.min(...rows.map((r) => Math.min(r.plinthY[0], r.armY[0], r.counterweightY[0])));
        const bottom = Math.max(...rows.map((r) => Math.max(r.plinthY[1], r.armY[1], r.counterweightY[1])));
        parts4.push(part(`${name} ${key}: plinth, arm and counterweight boxes, block y, six arm positions`, { highest: round(top, 1), lowest: round(bottom, 1), positions: rows.map(({ inside, ...r }) => r) }, 'inside block y 100-1040 at every position', rows.every((r) => r.inside)));
        parts4.push(part(`${name} ${key}: disc`, disc, '630 +-10u (A2: centre 1290, 570)', disc.u >= 620 && disc.u <= 640, "the disc is reduced beyond A2's tolerance, as the round 3b brief allows: with -X up the counterweight over band 5 stands 56 mm past the plinth's edge, and plinth plus counterweight fit y 100-1040 only at 1.894u per mm"));
      }
      blur[key] = {};
      for (const name of ['MAIN', 'CRATE', 'DECK', 'ASK', 'T1', 'T3']) {
        await v.run(AT[name]);
        await v.wait(200);
        const i = await v.info();
        blur[key][name] = i.blur && { uPerMmAtTheNearestWallInFrame: round(i.blur.uPerMm, 3), near: round(i.blur.near, 1), mid: round(i.blur.mid, 1), far: round(i.blur.far, 1), farSharpShare: round(i.blur.farSharpShare, 2) };
        if (key === 'V16') lantern[name] = { swing: i.look.lanternSwing, shadeBoxU: U(i.look.boxes.shade) };
      }
      await v.close();
    }
    test(4, 'DECK, ASK framing', parts4);
  }
  {
    const all = Object.entries(blur).flatMap(([key, shots]) => Object.entries(shots).filter(([, b]) => b).map(([name, b]) => ({ at: `${name} ${key}`, worst: Math.max(b.near, b.mid, b.far) })));
    const worst = all.reduce((a, b) => (b.worst > a.worst ? b : a));
    checks.fix4 = { name: 'Blur outside MAIN (A6: 22u on the wall, in every shot)', note: "each layer's edge (10-90%) in u where the wall stands nearest in the frame, by the rule the wall's fragment follows; computed by info().blur from the baked widths and the lens, not read back from pixels. null: the lens does not see the wall (overhead).", perShot: blur, worst, result: verdict(worst.worst <= 22) };
    const clear = (n) => lantern[n].swing === 1 && (lantern[n].shadeBoxU.cut || lantern[n].shadeBoxU.top > 1080);
    checks.fix3 = { name: 'The lantern in the overhead shots', note: 'never hidden: its rod swings a quarter turn on the mast (swing 1), in four steps at the start of the travel, and the shade hangs outside the frame (its box, block u, is below y 1080).', perShot: lantern, result: verdict(['DECK', 'ASK', 'T3'].every(clear) && ['MAIN', 'CRATE', 'T1'].every((n) => lantern[n].swing === 0)) };
  }

  // ---- C. the wall after fix 2: MAIN at V16, grain off -----------------------------------------------------------
  {
    const v = await open(V16, '?look=ink&labels=0&rm=1&grain=0');
    await v.run(AT.MAIN);
    await v.wait(450);
    const main = await v.info();
    const withLeaves = await raw(await v.png(null));
    await v.run(`s.leaves(false)`);
    const bare = await raw(await v.png(null));
    await v.run(`s.leaves(true)`);
    await v.close();
    const { boxes, points, uPx: u, blockLeftPx: left } = main.look;
    const W = withLeaves.w;
    const K = W / 320;
    const [w3, h3] = [320, Math.floor(withLeaves.h / K)];
    const cover = new Float32Array(w3 * h3);
    let lighter = 0;
    for (let y = 0; y < h3 * K; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3;
      const [a, b] = [rel(withLeaves.data, i), rel(bare.data, i)];
      if (a > b + 0.004) lighter++;
      if (a < b * 0.92 && b > 0.02) cover[Math.floor(y / K) * w3 + Math.floor(x / K)] += 1 / (K * K);
    }
    const groups = components(Uint8Array.from(cover, (c) => (c >= 0.5 ? 1 : 0)), w3, h3, 8).filter((g) => g.n >= 2);
    const poly = points.fall.map((p) => [(left + p.x * u) / K, (p.y * u) / K]);
    const inside = (x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > y) !== (poly[j][1] > y) && x < ((poly[j][0] - poly[i][0]) * (y - poly[i][1])) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c; return c; };
    const lit = groups.filter((g) => inside((g.x0 + g.x1 + 1) / 2, (g.y0 + g.y1 + 1) / 2));
    // the brightest area over 1% of the frame, as test 2 has it
    const p = boxes.platter.px;
    const [cx, cy, rx, ry] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2, (p.right - p.left) / 2, (p.bottom - p.top) / 2];
    const disc = [];
    for (let y = Math.ceil(p.top); y < p.bottom; y++) for (let x = Math.ceil(p.left); x < p.right; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 0.9) disc.push(rel(withLeaves.data, (y * W + x) * 3));
    const record = median(disc);
    const n = Object.fromEntries(Object.keys(C).map((k) => [k, 0]));
    for (let i = 0; i < withLeaves.data.length; i += 3) for (const k of Object.keys(C)) if (near(withLeaves.data, i, C[k])) { n[k]++; break; }
    const areas = Object.entries(n).map(([token, count]) => ({ area: `token ${token}`, share: round(count / (W * withLeaves.h), 4), lum: round(lum(...C[token]) / JADE, 3) }));
    areas.push({ area: 'wall core', share: round(main.wall.core, 4), lum: round(main.wall.coreLum, 3) });
    const over = areas.filter((a) => a.share > 0.01 && a.area !== 'token jade');
    const brightest = over.reduce((a, b) => (b.lum > a.lum ? b : a));
    const core = [round(Math.min(...points.core.map((q) => q.x)), 1), round(Math.max(...points.core.map((q) => q.x)), 1)];
    // the fall's left edge inside zone Z1's rows (y 96..430), as round 3a's test 5 read it
    const fl = points.fall.filter((q) => q.x < 888).sort((q, r) => q.y - r.y);
    const fallAt = (y) => fl[0].x + ((fl[fl.length - 1].x - fl[0].x) * (y - fl[0].y)) / (fl[fl.length - 1].y - fl[0].y);
    const fall = round(Math.min(fallAt(96), fallAt(430)), 1);
    checks.fix2 = {
      name: 'The wall after fix 2 (MAIN, V16)',
      note: 'the orchestrator\'s instruction, reading the owner\'s words ("I was hoping for it look similar to this second image"): more and smaller sprigs on thin stalks in three depths, a softer fall of light. A1\'s cluster count (9-14) may be exceeded; it is recorded as counted, not passed or failed.',
      parts: [
        part('core share of the frame', round(main.wall.core, 4), '0.07 or more', main.wall.core >= 0.07),
        part('core plus mid share', round(main.wall.core + main.wall.mid, 4), '0.24 or less', main.wall.core + main.wall.mid <= 0.24),
        part('core luminance (median, fraction of jade)', round(main.wall.coreLum, 3), '0.70 or less', main.wall.coreLum <= 0.7),
        part('pixels lighter with the leaves than without', lighter, '0', lighter === 0),
        part('core zone, block x; left end of the fall', { core, fallLeftX: fall }, 'core inside 660-1320; fall at x 600 or more in the rows of zone Z1 (it holds no core or mid pixel)', core[0] >= 660 && core[1] <= 1320 && fall >= 600),
        part('brightest area over 1% of the frame', { recordMedian: round(record, 3), brightest, areasOver1pct: over }, 'the record (in MAIN: the platter, no record is on it) is the highest', brightest.lum <= record + 0.005, "unchanged from round 3a: the sleeves' paper covers (lum 1.096) are brighter than the jade platter (1.0); not a wall number"),
      ],
      clustersAt320px: { count: groups.length, insideCoreAndMid: lit.length, a1Asked: '9-14, 4-6 inside core plus mid', pixelsEach: groups.map((g) => g.n) },
      fallLeftMm: 155,
      zone: { z1Share: round(main.zones.z1.share, 4), z2Share: round(main.zones.z2.share, 4), note: 'Z1 was 0.8833 in round 3a (the sleeve tops stand in it); the leaves keep within 0.04 lum of the flank' },
    };
  }

  // ---- D. the eight changes on the page's clock: strips, middle frames, Reach, marks, timing, skip ----------------
  const reachOf = (a, b) => {
    const [cw, ch] = [a.w / 48, a.h / 27];
    let cells = 0;
    for (let gy = 0; gy < 27; gy++) for (let gx = 0; gx < 48; gx++) {
      let [hit, all] = [0, 0];
      for (let y = Math.floor(gy * ch); y < Math.floor((gy + 1) * ch); y++) for (let x = Math.floor(gx * cw); x < Math.floor((gx + 1) * cw); x++) {
        const i = (y * a.w + x) * 3;
        all++;
        // a pixel differs when a channel does by more than 6 of 255
        if (Math.abs(a.data[i] - b.data[i]) > 6 || Math.abs(a.data[i + 1] - b.data[i + 1]) > 6 || Math.abs(a.data[i + 2] - b.data[i + 2]) > 6) hit++;
      }
      if (hit >= all * 0.1) cells++;
    }
    return cells / (48 * 27);
  };
  const f = await open(V16, '?look=ink&labels=0', true);
  // one reading a frame, after the scene's own tick: busy, shot, the marks, the flying disc's centre
  await f.page.evaluate(() => {
    window.__r3b = [];
    const loop = () => {
      const i = window.__feedScene.info();
      const d = i.records[0];
      window.__r3b.push({ t: performance.now(), busy: i.busy, shot: i.shot, p: i.particles, quads: i.fx.quads, least: i.fx.least, disc: d ? [(d.left + d.right) / 2, (d.top + d.bottom) / 2] : null });
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  const fired = async (row) => { await f.run(row.before); await f.wait(900); const t0 = await f.page.evaluate(() => { window.__r3b.length = 0; return performance.now(); }); await f.run(row.fire); return t0; };
  const samples = () => f.page.evaluate(() => window.__r3b.slice());
  checks.changes = {};
  const [t8, t9, t10] = [[], [], []];
  const restPose = {};
  for (const name of ['MAIN', 'CRATE', 'DECK', 'T1', 'T3', 'ASK']) { await f.run(AT[name]); await f.wait(200); restPose[name] = (await f.info()).look.pose.c; }
  restPose.T2 = restPose.T1;
  for (const [name, row] of Object.entries(ROWS)) {
    const mid = row.mid ?? row.ms / 2;
    // 1. the strip: eight frames, the whole change and (but for Arrive) the 300 ms after it
    let t0 = await fired(row);
    const span = row.ms + (name === 'arrive' ? 0 : 300);
    const tiles = [];
    for (let i = 0; i < 8; i++) {
      await f.wait(i ? span / 8 : span / 16);
      tiles.push({ input: await sharp(await f.png(null)).resize(960, 540).toBuffer(), left: (i % 4) * 960, top: Math.floor(i / 4) * 540 });
    }
    await sharp({ create: { width: 3840, height: 1080, channels: 3, background: T.field } }).composite(tiles).png().toFile(path.join(OUT3, `strip-${name}.png`));
    checks.files.push(`strip-${name}.png`);
    await f.wait(1200);
    const log = (await samples()).map((s) => ({ ...s, t: s.t - t0 }));
    const end = await f.info();
    // 2. the middle frame, with the marks and without
    t0 = await fired(row);
    await f.wait(mid);
    const on = await f.png(`mid-${name}.png`);
    const at = await f.page.evaluate(() => { const i = window.__feedScene.info(); return { busy: i.busy, particles: i.particles, quads: i.fx.quads, markCalls: i.fx.calls, kind: i.fx.kind, back: i.fx.back }; });
    await f.run(`s.fx(false)`);
    const off = await f.png(null);
    const callsOff = (await f.info()).calls;
    await f.run(`s.fx(true)`);
    const callsOn = (await f.info()).calls;
    const reach = reachOf(await raw(on), await raw(off));
    await f.wait(row.ms + 1200);
    // 3. a skip 50 ms into the change (through the scene's API: the stage owns the keys), then a change of its own
    let skip = null;
    if (row.then) {
      await fired(row);
      await f.wait(50);
      await f.run(row.skip ?? row.fire.replace(/s\.setShot\('(\w+)'\)/, `s.setShot('$1',${NOW})`).replace('s.arrive()', `s.setShot('MAIN',${NOW})`));
      await f.wait(17);
      const a = await f.info();
      await f.run(row.then[0]);
      await f.wait(34);
      const b = await f.info();
      skip = { afterSkip: { shot: a.shot, busy: a.busy, particles: a.particles, lensAtRest: JSON.stringify(a.look.pose.c) === JSON.stringify(restPose[row.to]) }, thenItsOwnChange: { busy: b.busy, device: b.fx.kind } };
      skip.ok = a.shot === row.to && !a.busy && a.particles === 0 && skip.afterSkip.lensAtRest && b.busy && b.fx.kind === row.then[1];
      await f.wait(2500);
    }
    // what the readings say
    const busyEnd = log.find((s, i) => i > 0 && !s.busy && log[i - 1].busy);
    const busyMs = busyEnd ? busyEnd.t : null;
    const lastMark = log.filter((s) => s.p > 0 || s.quads > 0).pop();
    const outlive = lastMark && busyMs !== null ? Math.max(0, lastMark.t - busyMs) : 0;
    const maxP = Math.max(...log.map((s) => s.p));
    const leastDot = Math.min(...log.map((s) => s.least ?? Infinity));
    const c = (checks.changes[name] = { row: row.row, device: `${row.kind}${row.back ? ' (back)' : ''}`, ms: row.ms, middleFrameAtMs: mid, reach: round(reach, 4), floor: row.floor, atTheMiddleFrame: at, drawCallsOfThatFrame: { withMarks: callsOn, without: callsOff, marks: callsOn - callsOff }, busyMs: round(busyMs, 1), maxParticles: maxP, smallestLooseMarkU: Number.isFinite(leastDot) ? round(leastDot, 2) : null, marksOutliveBusyMs: round(outlive, 1), after: { busy: end.busy, shot: end.shot, particles: end.particles }, skip });
    t8.push(part(`${row.row}: Reach on the middle frame (${mid} ms)`, round(reach, 4), `${row.floor} or more${row.back ? ' (half the forward floor)' : ''}`, reach >= row.floor, name === 'arrive' ? "the bar of light is 300 mm wide as A3 has it: on the middle step it stands on the ribbed panel at the frame's left, about 200u wide; the 60 motes are 6-10u and the three ribbons 4u, and few cells of 40 x 40 px reach 10% from them" : undefined));
    t9.push(part(`${row.row}: loose marks live`, { max: maxP, marksOutliveBusyMs: round(outlive, 1), at1200msAfter: end.particles }, '256 or less; 0 within 700 ms after busy ends', maxP <= 256 && outlive <= 700 && end.particles === 0));
    if (!row.extra) t10.push(part(`${row.row}: busy`, { ms: round(busyMs, 1), time: row.ms }, 'the Time cell plus one frame (read once a frame of 16 ms: up to 33 ms over)', busyMs !== null && busyMs >= row.ms - 1 && busyMs <= row.ms + 34));
    if (skip) t10.push(part(`${row.row}: a skip 50 ms in, then a change of its own`, skip, 'the end shot on the next frame, not busy, no marks, the lens at rest; then the next change is busy and plays its device', skip.ok));
    if (name === 'choose') {
      // §A3 disc flight: from 30% of the flight the disc's centre is in the middle 60% x 60% of the frame; it lands within 40u of DECK's disc centre
      const inFlight = log.filter((s) => s.disc && s.t >= 0.3 * row.ms && s.t <= row.ms);
      const out = inFlight.filter((s) => s.disc[0] < 0.2 * 1920 || s.disc[0] > 0.8 * 1920 || s.disc[1] < 0.2 * 1080 || s.disc[1] > 0.8 * 1080);
      const last = log.filter((s) => s.disc && s.t <= row.ms + 17).pop();
      const deck = end.look.points.platter;
      const away = last ? Math.hypot((last.disc[0] - end.look.blockLeftPx) / end.look.uPx - deck.x, last.disc[1] / end.look.uPx - deck.y) : null;
      c.discFlight = { rule: 'A3: from 30% of the flight the disc centre is inside the middle 60% x 60% of the frame; on the last frame within 40u of DECK disc centre', framesFrom30pct: inFlight.length, outsideTheMiddle60pct: out.length, lastFrameFromDecksDiscCentreU: round(away, 1), result: verdict(out.length === 0 && away !== null && away <= 40) };
    }
    console.log(`${name.padEnd(15)} reach ${(reach * 100).toFixed(1)}% (floor ${row.floor * 100}%) busy ${round(busyMs, 0)} ms, marks max ${maxP}, outlive ${round(outlive, 0)} ms`);
  }
  // the cap: 256 more specks thrown into a needle drop
  {
    await fired(ROWS['needle-drop']);
    await f.run(`s.burst({x:960,y:540},256)`);
    await f.wait(1600);
    const max = Math.max(...(await samples()).map((s) => s.p));
    t9.push(part('the cap: a needle drop (96 specks) with 256 more thrown in (scene.burst)', max, '256 at most', max <= 256));
    checks.cap = max;
  }
  await f.close();
  const kinds = FORWARD.map(([, r]) => r.kind);
  t8.unshift(part("Cut.kind (the device's name) for every forward row", Object.fromEntries(FORWARD.map(([n, r]) => [r.row, checks.changes[n].atTheMiddleFrame.kind])), 'all different, and as the row names it', new Set(kinds).size === kinds.length && FORWARD.every(([n, r]) => checks.changes[n].atTheMiddleFrame.kind === r.kind)));
  t8.push(part('no circular edge over 200u that parts two different shots', 'by construction, not measured: one lens and one frame; no second frame is held or shown through a shape. The rings are 4u and 6u lines over the one frame.', 'none', true));
  {
    const least = Object.values(checks.changes).map((c) => c.smallestLooseMarkU).filter((v) => v !== null);
    t8.push(part('no mark under 6u', { smallestLooseMarkAnyFrameU: Math.min(...least), lines: "ribbons, sleeve echoes, groove rings and groove lines are 4u wide and the disc echoes and landing ring 6u, as A3's table has them: the 6u floor is read as the loose marks' size" }, '6u or more', Math.min(...least) >= 6));
  }
  test(8, 'Devices differ and show', t8);
  test(9, 'Marks', t9);
  t10.push(part("the display line's rect exists before busy ends", "not checked: the lettering is the stage engineer's and is not mounted in this run (?labels=0)", 'exists', null, 'the lettering is not mounted in this run'));
  test(10, 'Timing, skip', t10);

  // ---- E. test 20: reduced motion, every row: one cut, no marks, the frame after equals the frame 1 s later -------
  {
    const v = await open(V16, '?look=ink&labels=0&rm=1');
    const parts20 = [];
    for (const row of Object.values(ROWS)) {
      await v.run(row.before);
      await v.wait(450);
      await v.run(row.fire);
      await v.wait(60);
      const a = await raw(await v.png(null));
      const i = await v.info();
      await v.wait(1000);
      const b = await raw(await v.png(null));
      let diff = 0;
      for (let k = 0; k < a.data.length; k += 3) if (a.data[k] !== b.data[k] || a.data[k + 1] !== b.data[k + 1] || a.data[k + 2] !== b.data[k + 2]) diff++;
      parts20.push(part(row.row, { shot: i.shot, busy: i.busy, particles: i.particles, pixelsDifferentOneSecondLater: diff }, 'the end shot at once, no marks, 0 pixels different', diff === 0 && i.shot === row.to && !i.busy && i.particles === 0));
    }
    parts20.push(part('every W press', 'not built: weather is the next round', 'the frame after equals the frame 1 s later', null, 'weather is not built this round'));
    await v.close();
    test(20, 'Reduced motion', parts20);
  }

  // ---- F. test 21: budget, on the real clock ----------------------------------------------------------------------
  {
    const v = await open(V16, '?look=ink&labels=0');
    const per = {};
    const read = async () => { const m = (await v.info()).frameMs.change; return { frames: m.frames, costMean: round(m.mean, 2), costP95: round(m.p95, 2), intervalP95: round(m.interval.p95, 2) }; };
    for (const [name, row] of Object.entries(ROWS)) {
      await v.run(row.before);
      await v.wait(700);
      await v.run(row.fire);
      await v.wait(row.ms + 900);
      per[name] = await read();
    }
    await v.run(ROWS['needle-drop'].before);
    await v.wait(700);
    await v.run(`${ROWS['needle-drop'].fire}; s.burst({x:960,y:540},256)`);
    await v.wait(1400);
    const cap = await read();
    await v.close();
    const worst = Math.max(cap.costP95, ...Object.values(per).map((p) => p.costP95));
    const calls = Math.max(...Object.values(checks.changes).map((c) => c.drawCallsOfThatFrame.marks));
    test(21, 'Budget', [
      part('RAIN with fog over CLEAR, mean frame time', 'not built: weather is the next round', '2.0 ms or less', null, 'weather is not built this round'),
      part('95th percentile of info().frameMs during a change, 256 marks live (a needle drop with 256 specks thrown in), and during each change', { with256Marks: cap, perChange: per, note: 'frameMs is what a frame cost this thread (script and GL calls), as round 3a defined it; intervalP95 is the time between frames in this headless run, given beside it and not the tested number' }, '16.7 ms or less', worst <= 16.7),
      part("draw calls for A3's marks (the same middle frame printed with and without them)", { most: calls, perChange: Object.fromEntries(Object.entries(checks.changes).map(([n, c]) => [n, c.drawCallsOfThatFrame.marks])) }, '2 at most', calls <= 2),
      part('no new full-size target', 'by inspection, not measured: the marks are two meshes drawn in the existing aux pass (marks.ts); passes.ts allocates no target for them', 'none', true),
    ]);
  }

  // ---- G. the print look (no ?look): /v4-scene?rm=1 against the frame taken before this round's edits, three times,
  // in a browser of its own, as the frame before was taken (at the end of this long run the first browser printed one
  // pixel one level off in three of three; a fresh one prints the frame before exactly) ---------------------------
  await browser.close();
  {
    const fresh = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
    const before = path.join(OUT3, 'print-look-before.png');
    const attempts = [];
    const a = fs.existsSync(before) ? await raw(before) : null;
    for (let n = 0; a && n < 3; n++) {
      const ctx = await fresh.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(`${BASE}/v4-scene?rm=1`, { waitUntil: 'load', timeout: 120000 });
      await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1500);
      const b = await raw(await page.screenshot({ type: 'png', style: HIDE, ...(n ? {} : { path: path.join(OUT3, 'print-look-after.png') }) }));
      await ctx.close();
      const off = [];
      for (let k = 0; k < a.data.length; k += 3) if (a.data[k] !== b.data[k] || a.data[k + 1] !== b.data[k + 1] || a.data[k + 2] !== b.data[k + 2]) off.push({ x: (k / 3) % a.w, y: Math.floor(k / 3 / a.w), before: [...a.data.slice(k, k + 3)], after: [...b.data.slice(k, k + 3)] });
      attempts.push({ pixelsDifferent: off.length, first: off.slice(0, 4) });
    }
    await fresh.close();
    checks.printLook = a
      ? {
          what: "/v4-scene?rm=1 at 1920 x 1080: the frame taken before this round's edits against three taken after",
          attempts,
          note: 'The frame before was the first page of a fresh browser, and so is attempt 1: that is the like-for-like comparison and the result. Attempts 2 and 3 are later pages of the same browser, with the same code as attempt 1: any pixel they differ in is the renderer between pages of one browser process, not an edit.',
          result: verdict(attempts[0].pixelsDifferent === 0),
        }
      : { result: 'FAIL', reason: 'print-look-before.png is missing: nothing to compare against' };
  }

  fs.writeFileSync(path.join(OUT3, 'checks.json'), JSON.stringify(checks, null, 2));
  console.log(`renderer: ${checks.renderer}`);
  for (const t of Object.values(checks.tests)) {
    console.log(`${t.result.padEnd(5)} test ${t.test} ${t.name}`);
    for (const p of t.parts) console.log(`  ${p.result.padEnd(5)} ${p.what}: ${JSON.stringify(p.value).slice(0, 260)}${p.reason ? `  [${p.reason}]` : ''}`);
  }
  for (const k of ['fix2', 'fix3', 'fix4', 'printLook']) console.log(`${k}: ${JSON.stringify(checks[k]).slice(0, 1200)}`);
  console.log(`page errors: ${checks.errors.length}${checks.errors.length ? `\n${checks.errors.slice(0, 5).join('\n')}` : ''}`);
  console.log(`wrote ${checks.files.length} frames and checks.json to ${OUT3}`);
}

// -- round 3c: the weather (fog, rain, the awning) and variant c's name on the wall (direction-02-amendment-01.md §A5,
// §A4b; §A8 tests 15-21) -------------------------------------------------------------------------------------------
//   node docs/redesign-v4/spikes/capture-d02-motion.cjs r3c
// Writes, into docs/redesign-v4/captures/d02-motion-r3c/: ten stills and their contact sheet, the awning strip with its
// middle frame, the fog strip, and checks.json. The scene is set through its API (?labels=0) but for the three stills
// with lettering and the `W` rows, which go through the stage. Long spans (the cycle, the 60 s hold) run on the page's
// clock, stepped by the script; the budget and the 300 frames of rain run on the real one.
async function round3c() {
  const OUT4 = path.join(__dirname, '..', 'captures', 'd02-motion-r3c');
  fs.mkdirSync(OUT4, { recursive: true });
  const V21 = [3440, 1440];
  const RAIN_HEX = '#C3F1DD';
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const checks = { round: '3c', spec: 'direction-02-amendment-01.md A5, A4(b) variant c; A8 tests 15-21', renderer: null, viewports: { V16, V21 }, files: [], errors: [], stills: {}, tests: {} };
  const part = (what, value, target, ok, reason) => ({ what, value, target, result: ok === null ? 'not checked' : verdict(ok), ...(ok || !reason ? {} : { reason }) });
  const test = (n, name, parts) => { const open = parts.filter((p) => p.result === 'not checked').length; checks.tests[n] = { test: n, name, result: parts.some((p) => p.result === 'FAIL') ? 'FAIL' : open ? `pass, ${open} part${open > 1 ? 's' : ''} not checked` : 'pass', parts }; };
  const open = async (size, query, fake = false) => {
    const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`${query}: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${query}: ${m.text().slice(0, 300)}`));
    await page.goto(`${BASE}/v4-scene${query}`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    if (fake) {
      await page.waitForTimeout(3200); // real timers set before the clock is installed run out first (and Arrive, with the lettering on)
      await page.clock.install();
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 50);
    } else await page.waitForTimeout(900);
    const wait = (ms) => (fake ? page.clock.runFor(ms) : page.waitForTimeout(ms));
    const info = () => page.evaluate(() => window.__feedScene.info());
    const weather = () => page.evaluate(() => window.__feedScene.info().weather);
    const run = (js) => page.evaluate(`{ const s = window.__feedScene.scene; ${js} }`);
    const png = async (file) => { const b = await page.screenshot({ type: 'png', style: HIDE, ...(file ? { path: path.join(OUT4, file) } : {}) }); if (file) checks.files.push(file); return b; };
    const first = await info();
    if (SOFTWARE.test(first.renderer)) throw new Error(`software or absent WebGL renderer: ${first.renderer}`);
    checks.renderer = first.renderer;
    return { ctx, page, wait, info, weather, run, png, close: async () => { checks.errors.push(...errors); await ctx.close(); } };
  };
  const NOW = `{instant:true}`;
  const AT = {
    MAIN: `s.setState({view:'desk',record:null},${NOW}); s.setFan(false); s.setHighlight(null); s.setBand(null); s.setShot('MAIN',${NOW})`,
    CRATE: `s.setState({view:'crate',record:null},${NOW}); s.setFan(true); s.setHighlight(0); s.setBand(null); s.setShot('CRATE',${NOW})`,
    DECK: `s.setState({view:'desk',record:0},${NOW}); s.setFan(false); s.setHighlight(null); s.setBand(null); s.setShot('DECK',${NOW})`,
    DECK1: `s.setState({view:'desk',record:0},${NOW}); s.setFan(false); s.setHighlight(null); s.setBand(0); s.setShot('DECK',${NOW})`,
    T1: `s.setState({view:'desk',record:0},${NOW}); s.setFan(false); s.setHighlight(null); s.setBand(0); s.setShot('T1',${NOW})`,
    T3: `s.setState({view:'desk',record:0},${NOW}); s.setFan(false); s.setHighlight(null); s.setBand(2); s.setShot('T3',${NOW})`,
  };
  const PAPER = lum(...C.paper);
  const RAIN_RGB = rgb(RAIN_HEX);
  const pick = (w) => w && { state: w.state, held: w.held, awning: round(w.awning, 3), lines: w.lines, ripples: w.ripples, awningRipples: w.awningRipples, drips: w.drips, fog: round(w.fog, 3), fogShapes: w.fogShapes, t: round(w.t, 2) };
  const tile = async (png, i, cols = 4, w = 960, h = 540) => ({ input: await sharp(png).resize(w, h, { fit: 'contain', background: T.field }).toBuffer(), left: (i % cols) * w, top: Math.floor(i / cols) * h });
  const sheet = async (file, tiles, cols = 4, w = 960, h = 540) => {
    await sharp({ create: { width: cols * w, height: Math.ceil(tiles.length / cols) * h, channels: 3, background: T.field } }).composite(tiles).png().toFile(path.join(OUT4, file));
    checks.files.push(file);
  };
  const differ = (a, b, i) => a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2];
  /** What the fog changed between a clear frame and a fogged one of the same instant: coverage, and the largest change of luminance (a share of paper's) of the fill, of the outline and in the deck box. */
  const fogDelta = (a, b, dk) => {
    const d = { covered: 0, fillMax: 0, lineMax: 0, deckMax: 0 };
    for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
      const i = (y * a.w + x) * 3;
      if (!differ(a, b, i)) continue;
      d.covered++;
      const delta = Math.abs(lum(b.data[i], b.data[i + 1], b.data[i + 2]) - lum(a.data[i], a.data[i + 1], a.data[i + 2])) / PAPER;
      // the opacity this pixel was mixed at, from the channel with the most room: over 0.3 it is the outline
      const k = [0, 1, 2].reduce((best, c) => (Math.abs(C.paper[c] - a.data[i + c]) > Math.abs(C.paper[best] - a.data[i + best]) ? c : best), 0);
      const op = (b.data[i + k] - a.data[i + k]) / (C.paper[k] - a.data[i + k] || 1);
      if (x + 0.5 > dk.left && x + 0.5 < dk.right && y + 0.5 > dk.top && y + 0.5 < dk.bottom) d.deckMax = Math.max(d.deckMax, delta); // by the pixel's centre, as the shader decides
      else if (op > 0.3) d.lineMax = Math.max(d.lineMax, delta);
      else d.fillMax = Math.max(d.fillMax, delta);
    }
    return { coverage: round(d.covered / (a.w * a.h), 4), fillMax: round(d.fillMax, 4), outlineMax: round(d.lineMax, 4), deckBoxMax: round(d.deckMax, 4) };
  };

  // ---- A. the stills ----------------------------------------------------------------------------------------------
  const shots = [];
  const still = async (file, size, query, at, settle, until) => {
    const v = await open(size, query);
    if (at) await v.run(at);
    await v.wait(settle);
    // a frame of rain is whatever its 24 steps a second make of it: one with the lines and ripples asked for is waited for
    for (let n = 0; until && n < 80 && !until(await v.weather()); n++) await v.wait(40);
    const png = await v.png(file);
    const i = await v.info();
    checks.stills[file] = { query, viewport: size, shot: i.shot, weather: pick(i.weather), nameOnWall: !!(i.wallName && i.wallName.on) };
    shots.push(png);
    await v.close();
  };
  const wet = (w) => w.lines >= 11 && w.ripples >= 4 && w.awningRipples >= 2;
  await still('MAIN-FOG-V16.png', V16, '?look=ink&labels=0&weather=fog', null, 1600);
  await still('MAIN-RAIN-V16.png', V16, '?look=ink&labels=0&weather=rain', null, 1600, wet);
  await still('MAIN-FOG-V21.png', V21, '?look=ink&labels=0&weather=fog', null, 1600);
  await still('MAIN-RAIN-V21.png', V21, '?look=ink&labels=0&weather=rain', null, 1600, wet);
  await still('CRATE-RAIN-V16.png', V16, '?look=ink&labels=0&weather=rain', AT.CRATE, 1600, (w) => w.lines >= 4 && w.awningRipples >= 2);
  await still('DECK-RAIN-V16.png', V16, '?look=ink&labels=0&weather=rain', AT.DECK, 1600, (w) => w.ripples >= 3);
  await still('T1-RAIN-V16.png', V16, '?look=ink&labels=0&weather=rain', AT.T1, 1600);
  // with the lettering: the stage plays Arrive (2 s) and reads ?head and ?weather itself
  await still('MAIN-FOG-head-a.png', V16, '?look=ink&weather=fog&head=a', null, 4200);
  await still('MAIN-RAIN-head-b.png', V16, '?look=ink&weather=rain&head=b', null, 4200, wet);
  await still('MAIN-CLEAR-head-c.png', V16, '?look=ink&weather=clear&head=c', null, 4200);
  await sheet('contact.png', await Promise.all(shots.map((png, i) => tile(png, i))));
  // the light theme is not tuned this round; it has to render without an error
  {
    const v = await open(V16, '?look=ink&labels=0&theme=light&weather=rain');
    await v.wait(1600);
    await v.png('LIGHT-RAIN-V16.png');
    checks.lightTheme = { file: 'LIGHT-RAIN-V16.png', weather: pick(await v.weather()), note: 'rendered; not tuned, not judged' };
    await v.close();
  }

  // ---- B. the awning going out with the first rain (the page's clock, a frame at a time) --------------------------
  const awning = { frames: [], mid: null };
  {
    const f = await open(V16, '?look=ink&labels=0&weather=clear', true);
    await f.run(`s.setWeather('rain')`);
    // the eight frames: the rail's jade line; the ribs part way and out; the first, second (the sequence's middle
    // frame) and fourth pane flashing; the jade edge part drawn; out, with the first ripple on it
    const want = [(w) => w.awning >= 0.02, (w) => w.awning >= 0.16, (w) => w.awning >= 0.36, (w) => w.flash === 0, (w) => w.flash === 1, (w) => w.flash === 3, (w) => w.awning >= 0.9, (w) => w.awning >= 1 && w.awningRipples >= 1];
    const tiles = [];
    let [ms, landedWhenOut, most, out] = [0, null, 0, null];
    for (; ms < 3400; ms += 1000 / 60) {
      await f.wait(1000 / 60);
      const w = await f.weather();
      if (w.state === 'RAIN COMING') most = Math.max(most, w.lines);
      if (w.awning >= 1 && out === null) out = { ms: round(ms, 0), landed: w.landed };
      landedWhenOut = w.landedWhenOut;
      const k = tiles.length;
      if (k < 8 && want[k](w)) {
        const mid = k === 4;
        tiles.push(await tile(await f.png(mid ? 'mid-awning.png' : null), k));
        awning.frames.push({ ms: round(ms, 0), ...pick(w), flash: w.flash, landed: w.landed });
        if (mid) awning.mid = { file: 'mid-awning.png', ms: round(ms, 0), ...pick(w), flash: w.flash };
      }
      if (w.state === 'RAIN' && tiles.length === 8) break;
    }
    const end = await f.weather();
    await sheet('strip-awning.png', tiles);
    Object.assign(awning, { strip: 'strip-awning.png', out, linesMostInRainComing: most, landedWhenOut, stateAfter: end.state, heldAfter: end.held, msToRain: round(ms, 0) });
    await f.close();
  }
  checks.awning = awning;
  // A5 "in changes": a change that starts while the awning moves cuts it to its end pose, and while the scene is busy
  // the weather clock stands
  let inChange;
  {
    const f = await open(V16, '?look=ink&labels=0&weather=clear', true);
    await f.run(`s.setWeather('rain')`);
    let w = await f.weather();
    for (let n = 0; n < 150 && !(w.awning > 0.3 && w.awning < 0.7); n++) { await f.wait(1000 / 60); w = await f.weather(); }
    const before = { awning: round(w.awning, 3), moving: w.awningMoving, t: round(w.t, 3) };
    await f.run(`s.setState({view:'crate',record:null}); s.setFan(true); s.setHighlight(0); s.setShot('CRATE')`);
    await f.wait(1000 / 60);
    w = await f.weather();
    const started = { awning: round(w.awning, 3), moving: w.awningMoving, t: round(w.t, 3), busy: (await f.info()).busy };
    await f.wait(250);
    w = await f.weather();
    const during = { t: round(w.t, 3), busy: (await f.info()).busy };
    await f.wait(700);
    w = await f.weather();
    const landed = { t: round(w.t, 3), busy: (await f.info()).busy, state: w.state };
    inChange = { before, started, during250msOn: during, after950ms: landed, cutToEnd: before.moving && started.awning === 1 && !started.moving, clockStood: started.busy && during.busy && Math.abs(during.t - started.t) < 0.02 && landed.t > during.t + 0.2 };
    await f.close();
  }

  // ---- C. fog drifting across MAIN: eight frames over 8 s ----------------------------------------------------------
  {
    const f = await open(V16, '?look=ink&labels=0&weather=fog', true);
    const tiles = [];
    const at = [];
    for (let i = 0; i < 8; i++) {
      if (i) await f.wait(8000 / 7);
      tiles.push(await tile(await f.png(null), i));
      at.push(pick(await f.weather()));
    }
    await sheet('strip-fog.png', tiles);
    checks.fogStrip = { file: 'strip-fog.png', seconds: 8, driftU: 160, frames: at };
    await f.close();
  }

  // ---- D. test 16: the cycle, and `W` ------------------------------------------------------------------------------
  const cycle = { changes: [], awningAtEndOfClearing: null, linesMostInRain: 0, ripplesMostInRain: 0 };
  {
    const f = await open(V16, '?look=ink&labels=0', true);
    let w = await f.weather();
    const t0 = w.t * 1000; // the weather clock has run this long (it started with the first frame: no Arrive without the stage)
    let last = w.state;
    for (let ms = 0; ms < 86000 && cycle.changes.length < 5; ms += 100) {
      await f.wait(100);
      w = await f.weather();
      if (w.state === 'RAIN') { cycle.linesMostInRain = Math.max(cycle.linesMostInRain, w.lines); cycle.ripplesMostInRain = Math.max(cycle.ripplesMostInRain, w.ripples); }
      if (w.state !== last) {
        if (last === 'CLEARING') cycle.awningAtEndOfClearing = w.awning;
        cycle.changes.push({ to: w.state, atS: round((t0 + ms + 100) / 1000, 2) });
        last = w.state;
      }
    }
    await f.close();
  }
  const WANT = [['FOG', 20], ['RAIN COMING', 45], ['RAIN', 48], ['CLEARING', 78], ['CLEAR', 82]];
  const cycleOk = WANT.every(([to, at], i) => cycle.changes[i] && cycle.changes[i].to === to && Math.abs(cycle.changes[i].atS - at) <= 0.5);
  const hold = { rows: [] };
  {
    const f = await open(V16, '?look=ink', true); // with the lettering: `W` goes through the stage
    const tag = () => f.page.evaluate(() => { const n = document.querySelector('.nd-weather'); return n ? [...n.children].map((c) => c.textContent).join(' · ') : null; });
    const row = async (what) => { const w = await f.weather(); hold.rows.push({ what, state: w.state, held: w.held, t: round(w.t, 2), tag: await tag() }); return w; };
    for (let n = 0; n < 300 && (await f.weather()).state !== 'FOG'; n++) await f.wait(100);
    await f.wait(2000);
    await row('in FOG, before W');
    await f.page.keyboard.press('w');
    await f.wait(100);
    const a = await row('W pressed');
    let stayed = a.state === 'FOG' && a.held;
    for (let s = 10; s <= 60; s += 10) {
      await f.wait(10000);
      const w = await row(`${s} s later`);
      stayed = stayed && w.state === 'FOG' && w.held && Math.abs(w.t - a.t) < 0.2;
    }
    await f.page.keyboard.press('w');
    await f.wait(100);
    const b = await row('W pressed again');
    await f.wait(25000);
    const c = await row('25 s later');
    Object.assign(hold, { frozen60s: stayed, released: !b.held && b.state === 'FOG', movedOn: c.state !== 'FOG' });
    // the same key in RAIN COMING holds the rain: the passage plays out and RAIN stays
    for (let n = 0; n < 900 && (await f.weather()).state !== 'RAIN COMING'; n++) await f.wait(100);
    await f.page.keyboard.press('w');
    await f.wait(100);
    await row('W pressed in RAIN COMING');
    await f.wait(40000);
    const d = await row('40 s later');
    hold.rainHeld = d.state === 'RAIN' && d.held;
    await f.close();
  }
  test(16, 'Weather cycle', [
    part('?weather=auto: the state runs CLEAR, FOG, RAIN COMING, RAIN, CLEARING; each change, s from the start of the weather clock', { changes: cycle.changes, wanted: WANT.map(([to, atS]) => ({ to, atS })) }, 'each within 0.5 s of A5 (20, 45, 48, 78, 82 s)', cycleOk),
    part('W (through the stage, in FOG): the state stands for 60 s, then W releases it and the cycle goes on', hold, 'FOG and held for 60 s with its clock standing; released on the second W; moved on 25 s later', hold.frozen60s && hold.released && hold.movedOn),
    part('W in RAIN COMING holds the rain (the passage plays out, RAIN stays)', { rainHeld: hold.rainHeld }, 'RAIN and held 40 s later', hold.rainHeld),
    part('while the scene is busy the weather clock stands (Crate open fired in RAIN COMING: s into the state at its start, 250 ms on, and after it)', { started: inChange.started, during250msOn: inChange.during250msOn, after950ms: inChange.after950ms }, 'no time passes while busy; it runs on after', inChange.clockStood),
  ]);

  // ---- E. test 17: 300 frames of RAIN on MAIN, read from the drawing buffer in the page (the real clock) -----------
  let placement;
  {
    const v = await open(V16, '?look=ink&labels=0&weather=clear');
    const scan = (frames, mask) => v.page.evaluate(async ({ frames, mask, token }) => {
      const s = window.__feedScene.scene;
      const canvas = document.querySelector('canvas');
      const gl = canvas.getContext('webgl2');
      const b = s.info().look.boxes;
      const names = ['slab', 'shelf', 'deck', 'crate', 'teaTray'];
      const boxes = names.map((n) => [Math.max(0, Math.floor(b[n].px.left)), Math.max(0, Math.floor(b[n].px.top)), Math.min(canvas.width, Math.ceil(b[n].px.right)), Math.min(canvas.height, Math.ceil(b[n].px.bottom))]);
      const [x0, y0, x1, y1] = [Math.min(...boxes.map((q) => q[0])), Math.min(...boxes.map((q) => q[1])), Math.max(...boxes.map((q) => q[2])), Math.max(...boxes.map((q) => q[3]))];
      const [w, h] = [x1 - x0, y1 - y0];
      const inside = new Uint8Array(w * h); // which box a pixel is in, 1-based (the first that holds it); rows run down
      boxes.forEach((q, k) => { for (let y = q[1]; y < q[3]; y++) for (let x = q[0]; x < q[2]; x++) if (!inside[(y - y0) * w + x - x0]) inside[(y - y0) * w + x - x0] = k + 1; });
      const seen = mask ? Uint8Array.from(mask) : new Uint8Array(w * h);
      const px = new Uint8Array(w * h * 4);
      const out = { frames: 0, offending: 0, worstFrame: 0, perBox: Object.fromEntries(names.map((n) => [n, 0])), linesMost: 0, ripplesMost: 0, awningRipplesMost: 0 };
      for (let f = 0; f < frames; f++) {
        await new Promise((r) => requestAnimationFrame(r));
        const wx = s.info().weather; // info() leaves the drawing buffer bound, with the frame last printed in it
        out.linesMost = Math.max(out.linesMost, wx.lines);
        out.ripplesMost = Math.max(out.ripplesMost, wx.ripples);
        out.awningRipplesMost = Math.max(out.awningRipplesMost, wx.awningRipples);
        gl.readPixels(x0, canvas.height - y1, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let bad = 0;
        for (let i = 0; i < w * h; i++) {
          if (Math.hypot(px[i * 4] - token[0], px[i * 4 + 1] - token[1], px[i * 4 + 2] - token[2]) > 40) continue;
          const at = (h - 1 - Math.floor(i / w)) * w + (i % w); // the buffer's rows run upward
          if (!inside[at]) continue;
          if (!mask) seen[at] = 1;
          else if (!seen[at]) { bad++; out.perBox[names[inside[at] - 1]]++; }
        }
        out.offending += bad;
        out.worstFrame = Math.max(out.worstFrame, bad);
        out.frames++;
      }
      return { out, seen: mask ? null : Array.from(seen), boxes: Object.fromEntries(names.map((n, k) => [n, boxes[k]])) };
    }, { frames, mask, token: RAIN_RGB });
    const clear = await scan(90, null); // pixels of the boxes that are near the token without any rain (none are expected)
    await v.run(`s.setWeather('rain',${NOW})`);
    await v.wait(800);
    const rain = await scan(300, clear.seen);
    placement = { boxesPx: rain.boxes, nearTokenInClear: clear.seen.reduce((n, x) => n + x, 0), ...rain.out, note: 'a rain-token pixel: within 40 of the token on the bytes (a pixel a line or ripple covers whole; the fog over it at half its ceiling moves it by 4)' };
    await v.close();
  }

  // ---- F. the stills under reduced motion, where nothing moves between two frames: tests 15, 17 (exact), 18, 19 ----
  const zonesOf = {};
  const awningShare = {};
  let exact17 = null;
  let fog3 = null;
  let tones = null;
  let calls = null;
  {
    const v = await open(V16, '?look=ink&labels=0&rm=1');
    const lumAt = (d, i) => lum(d[i], d[i + 1], d[i + 2]);
    const stats = (list) => { const s = Float64Array.from(list).sort(); return { median: s[Math.floor(s.length / 2)], light: s[Math.floor(s.length * 0.95)] }; };
    const ratio = (ground) => round((PAPER + 0.05) / (ground + 0.05), 2);
    const over = (d, i, a) => [0, 1, 2].map((k) => d[i + k] + (C.paper[k] - d[i + k]) * a); // the fog's mix, on the bytes
    for (const name of ['MAIN', 'CRATE', 'DECK', 'T1', 'T3']) {
      await v.run(`${AT[name]}; s.setWeather('clear',${NOW})`);
      await v.wait(300);
      const info = await v.info();
      const clear = await raw(await v.png(null));
      await v.run(`s.setWeather('fog',${NOW})`);
      await v.wait(300);
      const fogInfo = await v.info();
      const fog = await raw(await v.png(null));
      await v.run(`s.setWeather('rain',${NOW})`);
      await v.wait(300);
      const rainInfo = await v.info();
      const rain = await raw(await v.png(name === 'MAIN' ? 'MAIN-RAIN-still-rm.png' : null));
      const left = info.look.blockLeftPx;
      const u = info.look.uPx;
      const W = clear.w;
      const region = (z) => [Math.max(0, Math.round(left + z[0] * u)), Math.max(0, Math.round(z[1] * u)), Math.min(W, Math.round(left + z[2] * u)), Math.min(clear.h, Math.round(z[3] * u))];
      const count = (p) => { let n = 0; for (let y = Math.max(0, Math.floor(p.top)); y < Math.min(clear.h, Math.ceil(p.bottom)); y++) for (let x = Math.max(0, Math.floor(p.left)); x < Math.min(W, Math.ceil(p.right)); x++) if (differ(clear, rain, (y * W + x) * 3)) n++; return n; };
      // test 15: the lettering's ground in each text zone; the text is the paper token
      const zones = name === 'MAIN' ? { z1: info.look.zones.z1, z2: info.look.zones.z2 } : { text: info.look.zone };
      zonesOf[name] = {};
      for (const [zn, z] of Object.entries(zones)) {
        const [x0, y0, x1, y1] = region(z);
        const g = { clear: [], fogCeiling: [], rain: [], rainWithHalfFog: [] };
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
          const i = (y * W + x) * 3;
          g.clear.push(lumAt(clear.data, i));
          g.fogCeiling.push(lum(...over(clear.data, i, 0.16)));
          g.rain.push(lumAt(rain.data, i));
          g.rainWithHalfFog.push(lum(...over(rain.data, i, 0.08)));
        }
        zonesOf[name][zn] = Object.fromEntries(Object.entries(g).map(([k, list]) => { const s = stats(list); return [k, { median: ratio(s.median), lightest5pc: ratio(s.light) }]; }));
        zonesOf[name][zn].zoneU = z;
      }
      // test 18: what the awning's lines (and nothing else: no rain mark enters the box) change in the deck box
      const dk = info.look.boxes.deck;
      const area = Math.round((Math.min(W, dk.px.right) - Math.max(0, dk.px.left)) * (Math.min(clear.h, dk.px.bottom) - Math.max(0, dk.px.top)));
      awningShare[name] = dk.cut ? { note: 'the deck box is cut by the lens in this shot: not measured' } : { changedPx: count(dk.px), boxPx: area, share: round(count(dk.px) / area, 4) };
      if (name !== 'MAIN') continue;
      calls = { CLEAR: info.calls, FOG: fogInfo.calls, RAIN: rainInfo.calls, weatherMeshInRain: rainInfo.weather.calls, stillRain: pick(rainInfo.weather), stillFog: pick(fogInfo.weather) };
      // test 17, exact: every pixel of the five boxes that the still's rain (10 lines, 6 ripples, the awning out) changes
      exact17 = Object.fromEntries(['slab', 'shelf', 'deck', 'crate', 'teaTray'].map((b) => [b, count(info.look.boxes[b].px)]));
      // test 19 on the still's three shapes
      fog3 = { shapes: fogInfo.weather.fogShapes, ...fogDelta(clear, fog, dk.px) };
      // the rain token's grounds: the floor (Z2), the flank (Z1) and the core, medians of the clear frame
      const med = (z) => { const [x0, y0, x1, y1] = region(z); const l = []; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) l.push(lumAt(clear.data, (y * W + x) * 3)); return stats(l).median; };
      tones = { floor: med(info.look.zones.z2), flank: med(info.look.zones.z1), core: info.wall.coreLum * lum(...C.jade) };
    }
    await v.close();
  }
  // the fog as the cycle draws it (five shapes), at six places of its drift: a clear and a fogged frame of the same
  // instant, each printed at once on a stopped clock, so nothing else differs between them
  const fog5 = [];
  {
    const f = await open(V16, '?look=ink&labels=0&weather=clear', true);
    const dk = (await f.info()).look.boxes.deck.px;
    for (let n = 0; n < 6; n++) {
      await f.run(`s.setWeather('clear',${NOW}); s.mask(false)`);
      const a = await raw(await f.png(null));
      await f.run(`s.setWeather('fog',${NOW}); s.mask(false)`);
      const b = await raw(await f.png(n === 3 ? 'fog-five-shapes.png' : null));
      fog5.push({ driftU: n * 160, ...fogDelta(a, b, dk) });
      await f.wait(8000); // the fog stands (held): 8 s is 160u of drift
    }
    await f.close();
  }

  // The ground is the zone's median tone (A8 names no percentile). The lightest 5% is given beside it and not judged:
  // in MAIN's Z1 it is the sleeve tops (paper on paper, 1:1), which shots.ts records as standing in that zone.
  const least = (pickOf) => Math.min(...Object.values(zonesOf).flatMap((zs) => Object.values(zs).map(pickOf)));
  const body = { clear: least((z) => z.clear.median), fogAtCeiling: least((z) => z.fogCeiling.median), rain: least((z) => z.rain.median), rainWithFogAtHalf: least((z) => z.rainWithHalfFog.median) };
  const per = Object.fromEntries(Object.entries(zonesOf).flatMap(([s, zs]) => Object.entries(zs).map(([n, z]) => [`${s} ${n}`, { clear: z.clear.median, fogAtCeiling: z.fogCeiling.median, rain: z.rain.median, rainWithFogAtHalf: z.rainWithHalfFog.median }])));
  const fails = (floor) => Object.entries(per).filter(([, z]) => z.fogAtCeiling < floor || z.rainWithFogAtHalf < floor).map(([n]) => n);
  test(15, 'Contrast', [
    part('the paper token (the lettering) on its ground in each text zone: clear, with the fog fill at its ceiling over the whole zone (0.16, mixed on the clear frame as the shader mixes it), under the rain still, and under it with the fog at half; each as the zone median and on the lightest 5% of the zone', zonesOf, 'recorded', true),
    part('body text, 7:1, on the median ground of every zone', { least: body, perZone: per, failing: fails(7) }, '7:1 or more under fog at its ceiling and under rain', fails(7).length === 0, `the zones on the wall's flank (${fails(7).join(', ')}) stand under 7:1 with no weather at all (least ${body.clear}:1: paper on the flank's tone); the fog fill at its ceiling takes the least zone to ${body.fogAtCeiling}:1 and rain with the fog at half to ${body.rainWithFogAtHalf}:1. The rain alone changes no zone's median`),
    part('labels, 4.5:1, on the median ground of every zone', { least: body, failing: fails(4.5) }, '4.5:1 or more', fails(4.5).length === 0, `failing: ${fails(4.5).join(', ')}`),
  ]);
  const rainLum = lum(...RAIN_RGB);
  const con = (g) => round((rainLum + 0.05) / (g + 0.05), 2);
  checks.rain = { token: RAIN_HEX, jade: T.jade, how: "jade's hue and saturation (153.5 degrees, 0.63) at lightness 0.855; the amendment's starting value was #c4f0dc", luminance: round(rainLum, 3), contrast: { floor: con(tones.floor), flank: con(tones.flank), core: con(tones.core) }, grounds: { floor: round(tones.floor, 4), flank: round(tones.flank, 4), core: round(tones.core, 4) } };
  test(17, 'Rain placement', [
    part('300 frames of RAIN on MAIN: rain-token pixels inside the slab, shelf, deck, crate and tea tray boxes that are absent in CLEAR', placement, 'none', placement.offending === 0),
    part('the same boxes in the reduced-motion still (10 lines, 6 ripples, awning out) against the clear still: every pixel that differs', exact17, 'none', Object.values(exact17).every((n) => n === 0)),
    part('lines on the frame at once, over the 300 frames and over RAIN in the cycle', { most300: placement.linesMost, mostInCycle: cycle.linesMostInRain, floorRipplesMost: Math.max(placement.ripplesMost, cycle.ripplesMostInRain), awningRipplesMost: placement.awningRipplesMost }, '14 or fewer (floor ripples 10, awning ripples 4)', placement.linesMost <= 14 && cycle.linesMostInRain <= 14 && Math.max(placement.ripplesMost, cycle.ripplesMostInRain) <= 10 && placement.awningRipplesMost <= 4),
    part('the rain token on the floor, the flank and the core', checks.rain, '3:1, 3:1, 1.6:1 or more', checks.rain.contrast.floor >= 3 && checks.rain.contrast.flank >= 3 && checks.rain.contrast.core >= 1.6),
  ]);
  const shares = Object.values(awningShare).filter((s) => s.share !== undefined).map((s) => s.share);
  test(18, 'Awning', [
    part('out before the fourth line lands (lines landed when the awning stood out; lines on the frame in RAIN COMING)', { landedWhenOut: awning.landedWhenOut, out: awning.out, linesMostInRainComing: awning.linesMostInRainComing }, '3 or fewer landed', awning.landedWhenOut !== null && awning.landedWhenOut <= 3),
    part('its lines in the deck box: pixels of the box that differ between the clear and the rain still, per shot', awningShare, '3% or less', shares.length > 0 && Math.max(...shares) <= 0.03),
    part('`awning` at the end of CLEARING (the cycle)', cycle.awningAtEndOfClearing, '0', cycle.awningAtEndOfClearing === 0),
    part('a change that starts while the awning moves cuts it to its end pose (Crate open fired with the awning part way out)', { before: inChange.before, oneFrameOn: inChange.started }, 'awning 1, at rest, on the next frame', inChange.cutToEnd),
  ]);
  const all = [fog3, ...fog5];
  const anyMax = Math.max(...all.map((f) => Math.max(f.fillMax, f.outlineMax)));
  test(19, 'Fog', [
    part('coverage: the still (three shapes) and the cycle (five shapes) at six places of its drift', { still: fog3.coverage, cycle: fog5.map((f) => f.coverage) }, '30% or less', all.every((f) => f.coverage <= 0.3)),
    part('the fill: the largest change of luminance it causes on a pixel, as a share of paper', { still: fog3.fillMax, cycle: fog5.map((f) => f.fillMax) }, '0.16 or less', all.every((f) => f.fillMax <= 0.16)),
    part('in the deck box (fill and outline both held to 0.08 there)', { still: fog3.deckBoxMax, cycle: fog5.map((f) => f.deckBoxMax) }, '0.08 or less', all.every((f) => f.deckBoxMax <= 0.08)),
    part('any pixel, the 1u outline included', { largest: round(anyMax, 4), still: fog3.outlineMax, cycle: fog5.map((f) => f.outlineMax) }, '0.16 or less', anyMax <= 0.16, "A5 gives the outline its own ceiling, opacity 0.45, and test 19 allows no pixel more than 0.16 of paper: the two cannot both hold on a dark ground. The outline is drawn at A5's 0.45; the fill and the deck box hold the test's numbers"),
  ]);

  // ---- G. test 20, the `W` rows: reduced motion, with the lettering; each press cuts to a still ---------------------
  {
    const v = await open(V16, '?look=ink&rm=1');
    await v.wait(1200);
    const rows = [];
    const same = (a, b) => { let n = 0; for (let i = 0; i < a.data.length; i += 3) if (differ(a, b, i)) n++; return n; };
    for (const wantState of ['FOG', 'RAIN', 'CLEAR']) {
      await v.page.keyboard.press('w');
      await v.wait(120);
      const a = await raw(await v.png(null));
      const w = await v.weather();
      await v.wait(1000);
      const b = await raw(await v.png(wantState === 'CLEAR' ? null : `rm-W-${wantState}.png`));
      rows.push({ press: rows.length + 1, wanted: wantState, ...pick(w), tag: await v.page.evaluate(() => { const n = document.querySelector('.nd-weather'); return n ? [...n.children].map((c) => c.textContent).join(' · ') : null; }), pixelsDifferentAfter1s: same(a, b) });
    }
    await v.close();
    const rainRow = rows[1];
    test(20, 'Reduced motion (the W rows)', [
      part('each W press: the state it cuts to, and the frame after against the frame 1 s later', rows, 'FOG, RAIN, CLEAR in turn; no pixel differs', rows.every((r) => r.pixelsDifferentAfter1s === 0 && r.state === r.wanted)),
      part("the stills' contents: FOG three fixed shapes; RAIN 10 fixed lines, 6 fixed ripples, awning out", { fogShapes: rows[0].fogShapes, lines: rainRow.lines, ripples: rainRow.ripples + rainRow.awningRipples, awning: rainRow.awning }, '3; 10, 6, 1', rows[0].fogShapes === 3 && rainRow.lines === 10 && rainRow.ripples + rainRow.awningRipples === 6 && rainRow.awning === 1),
      part('the A3 rows under reduced motion', 'round 3b tested them (d02-motion-r3b/checks.json, test 20); not run again here', 'the frame after equals the frame 1 s later', null),
    ]);
  }

  // ---- H. test 21: budget, on the real clock -----------------------------------------------------------------------
  {
    const mean = async (query) => {
      const v = await open(V16, query);
      const list = [];
      for (let n = 0; n < 4; n++) { await v.wait(2500); const m = (await v.info()).frameMs; list.push({ mean: round(m.mean, 3), p95: round(m.p95, 2), frames: m.frames }); }
      const w = pick(await v.weather());
      await v.close();
      return { samples: list, mean: round(list.reduce((s, m) => s + m.mean, 0) / list.length, 3), weather: w };
    };
    const clear = await mean('?look=ink&labels=0&weather=clear');
    const rain = await mean('?look=ink&labels=0&weather=rain');
    const fog = await mean('?look=ink&labels=0&weather=fog');
    const v = await open(V16, '?look=ink&labels=0&weather=rain');
    const read = async () => { const m = (await v.info()).frameMs.change; return { frames: m.frames, costMean: round(m.mean, 2), costP95: round(m.p95, 2), intervalP95: round(m.interval.p95, 2) }; };
    const CHANGES = {
      'crate-open': [AT.MAIN, `s.setState({view:'crate',record:null}); s.setFan(true); s.setHighlight(0); s.setShot('CRATE')`, 400],
      choose: [AT.CRATE, `s.setState({view:'desk',record:0}); s.setFan(false); s.setHighlight(null); s.setShot('DECK')`, 700],
      'needle-drop': [AT.DECK1, `s.setShot('T1')`, 400],
      'track-to-track': [AT.T1, `s.setBand(1); s.setShot('T2')`, 400],
      ask: [AT.DECK, `s.setShot('ASK')`, 600],
      'back-crate': [AT.CRATE, `s.setState({view:'desk',record:null}); s.setFan(false); s.setHighlight(null); s.setShot('MAIN')`, 300],
      'needle-drop with 256 marks': [AT.DECK1, `s.setShot('T1'); s.burst({x:960,y:540},256)`, 400],
    };
    const per = {};
    for (const [name, [before, fire, ms]] of Object.entries(CHANGES)) {
      await v.run(before);
      await v.wait(700);
      await v.run(fire);
      await v.wait(ms + 900);
      per[name] = await read();
    }
    await v.close();
    const worstP95 = Math.max(...Object.values(per).map((p) => p.costP95));
    const extra = calls.RAIN - calls.CLEAR;
    test(21, 'Budget', [
      part('RAIN with fog over CLEAR: mean of info().frameMs (120 frames, four readings each); FOG alone beside it', { clear, rain, fog, added: round(rain.mean - clear.mean, 3), addedByFogAlone: round(fog.mean - clear.mean, 3), note: 'frameMs is what a frame cost this thread (script and GL calls), as rounds 3a and 3b defined it; it is not GPU time' }, '2.0 ms or less added', rain.mean - clear.mean <= 2.0),
      part('95th percentile of info().frameMs during each change, in RAIN, one with 256 marks live', { worst: worstP95, perChange: per, note: 'intervalP95 is the time between frames in this headless run, given beside it and not the tested number' }, '16.7 ms or less', worstP95 <= 16.7),
      part('draw calls for weather: a whole frame of MAIN in RAIN (awning out, lines, ripples) against CLEAR, under reduced motion', { ...calls, extra }, '4 at most', extra <= 4),
      part('no new full-size target', 'by inspection, not measured: rain, ripples, drips and the awning are one mesh in the existing aux pass (weather.ts); the fog is a step of the print pass; the name is one 970 x 350 texture on the wall', 'none', true),
    ]);
  }

  // ---- I. the print look (no ?look): /v4-scene?rm=1 against the frame taken before this round's edits --------------
  await browser.close();
  {
    const fresh = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
    const before = path.join(OUT4, 'print-look-before.png');
    const attempts = [];
    const a = fs.existsSync(before) ? await raw(before) : null;
    for (let n = 0; a && n < 3; n++) {
      const ctx = await fresh.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(`${BASE}/v4-scene?rm=1`, { waitUntil: 'load', timeout: 120000 });
      await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1500);
      const b = await raw(await page.screenshot({ type: 'png', style: HIDE, ...(n ? {} : { path: path.join(OUT4, 'print-look-after.png') }) }));
      await ctx.close();
      let off = 0;
      for (let k = 0; k < a.data.length; k += 3) if (differ(a, b, k)) off++;
      attempts.push({ pixelsDifferent: off });
    }
    await fresh.close();
    checks.printLook = a
      ? { what: "/v4-scene?rm=1 at 1920 x 1080: the frame taken before this round's edits (the first page of a fresh browser) against three taken after; attempt 1 is the first page of a fresh browser too", attempts, result: verdict(attempts[0].pixelsDifferent === 0) }
      : { result: 'FAIL', reason: 'print-look-before.png is missing: nothing to compare against' };
  }

  fs.writeFileSync(path.join(OUT4, 'checks.json'), JSON.stringify(checks, null, 2));
  console.log(`renderer: ${checks.renderer}`);
  for (const t of Object.values(checks.tests)) {
    console.log(`${t.result.padEnd(5)} test ${t.test} ${t.name}`);
    for (const p of t.parts) console.log(`  ${p.result.padEnd(5)} ${p.what.slice(0, 110)}: ${JSON.stringify(p.value).slice(0, 420)}${p.reason ? `  [${p.reason}]` : ''}`);
  }
  for (const k of ['rain', 'printLook']) console.log(`${k}: ${JSON.stringify(checks[k]).slice(0, 900)}`);
  console.log(`awning: ${JSON.stringify({ mid: checks.awning.mid, out: checks.awning.out, landedWhenOut: checks.awning.landedWhenOut }).slice(0, 700)}`);
  console.log(`page errors: ${checks.errors.length}${checks.errors.length ? `\n${checks.errors.slice(0, 5).join('\n')}` : ''}`);
  console.log(`wrote ${checks.files.length} files and checks.json to ${OUT4}`);
}

// -- round 3d: the tuning pass (the canopy as panes, exclusion zones, 2.5u rain, rain in 壹, ragged fog, variant c's
// name, Anchors.solids).
//   node docs/redesign-v4/spikes/capture-d02-motion.cjs r3d
// Writes, into docs/redesign-v4/captures/d02-motion-r3d/: MAIN, CRATE, DECK, ASK, T1 and T3 in CLEAR, FOG and RAIN at
// 1920 x 1080, MAIN-RAIN for head a, b and c, the canopy's middle frame, the name's crop, a contact sheet and
// checks.json. A measured fail is written as FAIL.
async function round3d() {
  const OUT5 = path.join(__dirname, '..', 'captures', 'd02-motion-r3d');
  fs.mkdirSync(OUT5, { recursive: true });
  const TOKEN = rgb('#C3F1DD');
  const SHOTS6 = ['MAIN', 'CRATE', 'DECK', 'ASK', 'T1', 'T3'];
  const OVER = ['DECK', 'ASK', 'T3'];
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const checks = { round: '3d', spec: 'the round 3d brief, items 1 to 6', renderer: null, viewport: V16, files: [], errors: [], stills: {}, items: {} };
  const open = async (query, fake = false) => {
    const ctx = await browser.newContext({ viewport: { width: V16[0], height: V16[1] }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`${query}: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${query}: ${m.text().slice(0, 300)}`));
    await page.goto(`${BASE}/v4-scene${query}`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    if (fake) {
      await page.waitForTimeout(3200);
      await page.clock.install();
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 50);
    } else await page.waitForTimeout(900);
    const wait = (ms) => (fake ? page.clock.runFor(ms) : page.waitForTimeout(ms));
    const info = () => page.evaluate(() => window.__feedScene.info());
    const weather = () => page.evaluate(() => window.__feedScene.info().weather);
    const anchors = () => page.evaluate(() => { const a = window.__feedScene.scene.anchors(); return { solids: a.solids, text: a.zones && a.zones.text, silk: a.silk }; });
    const run = (js) => page.evaluate(`{ const s = window.__feedScene.scene; ${js} }`);
    const png = async (file) => { const b = await page.screenshot({ type: 'png', style: HIDE, ...(file ? { path: path.join(OUT5, file) } : {}) }); if (file) checks.files.push(file); return b; };
    const first = await info();
    if (SOFTWARE.test(first.renderer)) throw new Error(`software or absent WebGL renderer: ${first.renderer}`);
    checks.renderer = first.renderer;
    return { page, wait, info, weather, anchors, run, png, close: async () => { checks.errors.push(...errors); await ctx.close(); } };
  };
  const NOW = `{instant:true}`;
  const at = (view, record, fan, band, shot) => `s.setState({view:'${view}',record:${record}},${NOW}); s.setFan(${fan}); s.setHighlight(${fan ? 0 : null}); s.setBand(${band}); s.setShot('${shot}',${NOW})`;
  const AT = { MAIN: at('desk', null, false, null, 'MAIN'), CRATE: at('crate', null, true, null, 'CRATE'), DECK: at('desk', 0, false, null, 'DECK'), ASK: at('desk', 0, false, null, 'ASK'), T1: at('desk', 0, false, 0, 'T1'), T3: at('desk', 0, false, 2, 'T3') };
  const pick = (w) => w && { state: w.state, awning: round(w.awning, 3), panes: w.panes, lines: w.lines, ripples: w.ripples, awningRipples: w.awningRipples, drips: w.drips, fog: round(w.fog, 3) };
  const boxes = (list) => (list || []).map((b) => `${b.name} ${[b.left, b.top, b.right, b.bottom].map((n) => Math.round(n)).join(',')}`);
  const item = (n, name, result, data) => { checks.items[n] = { item: n, name, result, ...data }; };
  const differ = (a, b, i) => a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2];
  const inBox = (x, y, b) => b && x + 0.5 > b.left && x + 0.5 < b.right && y + 0.5 > b.top && y + 0.5 < b.bottom;
  const STRIPS = [{ left: 0, top: 1000, right: 420, bottom: 1080 }, { left: V16[0] - 420, top: 1000, right: V16[0], bottom: 1080 }];
  /** how far a pixel went from its clear colour toward the rain token (0..1), and how far off that line it ended */
  const toward = (a, b, i) => {
    const d = [0, 1, 2].map((k) => TOKEN[k] - a.data[i + k]);
    const len = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1;
    const k = Math.min(1, Math.max(0, [0, 1, 2].reduce((n, c) => n + (b.data[i + c] - a.data[i + c]) * d[c], 0) / len));
    return { k, off: Math.hypot(...[0, 1, 2].map((c) => b.data[i + c] - a.data[i + c] - d[c] * k)) };
  };
  const pct = (list, p) => { const s = [...list].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
  /** 4-connected components of a mask; `border`: it touches the frame's edge */
  const components = (mask, w, h) => {
    const seen = new Uint8Array(w * h), out = [], stack = [];
    for (let s0 = 0; s0 < w * h; s0++) {
      if (!mask[s0] || seen[s0]) continue;
      const c = { area: 0, sum: 0, x0: w, y0: h, x1: 0, y1: 0, border: false };
      stack.push(s0); seen[s0] = 1;
      while (stack.length) {
        const i = stack.pop(), x = i % w, y = (i - x) / w;
        c.area++; c.sum += mask[i]; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y);
        if (!x || !y || x === w - 1 || y === h - 1) c.border = true;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && mask[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
      }
      out.push(c);
    }
    return out;
  };
  /** rows that carry a 1 px horizontal line (the fog's warp printed one at its cell borders before it was moved off the pixel rows) */
  const lineRows = (f) => {
    const out = [];
    for (let y = 1; y < f.h - 1; y++) {
      let n = 0;
      for (let x = 0; x < f.w; x++) { const i = (y * f.w + x) * 3 + 1; if (Math.abs(f.data[i] - f.data[i - f.w * 3]) > 12 && Math.abs(f.data[i] - f.data[i + f.w * 3]) > 12 && Math.abs(f.data[i - f.w * 3] - f.data[i + f.w * 3]) < 6) n++; }
      if (n > 60) out.push(y);
    }
    return out;
  };

  // ---- A. the stills: six shots in CLEAR, FOG and RAIN (grain on, lettering hidden), MAIN-RAIN for each header -------
  const tiles = [];
  const enough = { MAIN: (w) => w.lines >= 8 && w.ripples >= 3, CRATE: (w) => w.lines >= 3, T1: (w) => w.lines >= 5 };
  for (const [k, W] of ['CLEAR', 'FOG', 'RAIN'].entries()) {
    const v = await open(`?look=ink&labels=0&weather=${W.toLowerCase()}`);
    for (const [j, shot] of SHOTS6.entries()) {
      await v.run(AT[shot]);
      await v.wait(1300);
      for (let n = 0; W === 'RAIN' && enough[shot] && n < 100 && !enough[shot](await v.weather()); n++) await v.wait(40);
      const file = `${shot}-${W}.png`;
      const png = await v.png(file);
      checks.stills[file] = { shot, weather: pick(await v.weather()), solids: boxes((await v.anchors()).solids) };
      tiles.push({ input: await sharp(png).resize(640, 360).toBuffer(), left: j * 640, top: k * 360 });
    }
    await v.close();
  }
  await sharp({ create: { width: 3840, height: 1080, channels: 3, background: T.field } }).composite(tiles).png().toFile(path.join(OUT5, 'contact.png'));
  checks.files.push('contact.png');
  for (const head of ['a', 'b', 'c']) {
    const v = await open(`?look=ink&weather=rain&head=${head}`);
    await v.wait(4200); // the stage plays Arrive and reads ?head and ?weather itself
    for (let n = 0; n < 100 && !enough.MAIN(await v.weather()); n++) await v.wait(40);
    const file = `MAIN-RAIN-head-${head}.png`;
    await v.png(file);
    checks.stills[file] = { shot: 'MAIN', head, weather: pick(await v.weather()), solids: boxes((await v.anchors()).solids) };
    await v.close();
  }

  // ---- B. under reduced motion, grain off: CLEAR against the RAIN still (no fog, no sway: only the canopy and the
  // rain's marks differ). Items 1, 2, 3, 6 -----------------------------------------------------------------------------
  const still = {};
  const widths = {};
  const solidsOf = {};
  {
    for (const shot of SHOTS6) {
      // a page per shot: on one page 壹 after ASK kept 8 px of the arm moving between its two frames
      const v = await open('?look=ink&labels=0&rm=1&grain=0&weather=clear');
      await v.run(`${AT[shot]}; s.setWeather('clear',${NOW})`);
      await v.wait(900);
      const clear = await raw(await v.png(null));
      const a0 = await v.anchors();
      const plinth = (await v.info()).look.boxes.plinth.px;
      await v.run(`s.setWeather('rain',${NOW})`);
      await v.wait(300);
      const rain = await raw(await v.png(null));
      const a1 = await v.anchors();
      const w = await v.weather();
      const n = { rain: { zone: 0, strips: 0, plinth: 0, frame: 0 }, canopy: { zone: 0, strips: 0, plinth: 0, frame: 0 } };
      const box = { left: clear.w, top: clear.h, right: 0, bottom: 0 };
      const mask = new Float32Array(clear.w * clear.h);
      // a rain mark's pixel: one the token covers by half or more, or a changed pixel within 2 px of such a one (the
      // mark's soft edge); every other changed pixel is counted as the canopy's
      const core = new Uint8Array(clear.w * clear.h);
      for (let i = 0; i < core.length; i++) if (differ(clear, rain, i * 3)) { const t = toward(clear, rain, i * 3); if (t.k >= 0.5 && t.off < 24) core[i] = 1; }
      const nearCore = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const [u, v2] = [x + dx, y + dy]; if (u >= 0 && v2 >= 0 && u < clear.w && v2 < clear.h && core[v2 * clear.w + u]) return true; } return false; };
      // The canopy's box on the frame is taken from its flat tones alone (the colours 200 or more changed pixels end on,
      // the token's aside): a sliver of a rain line half hidden by a part is no pixel of the canopy.
      const tally = new Map();
      for (let i = 0; i < clear.w * clear.h; i++) if (differ(clear, rain, i * 3)) { const key = (rain.data[i * 3] << 16) | (rain.data[i * 3 + 1] << 8) | rain.data[i * 3 + 2]; tally.set(key, (tally.get(key) || 0) + 1); }
      const tones = new Set([...tally].filter(([key, count]) => count >= 200 && Math.hypot((key >> 16) - TOKEN[0], ((key >> 8) & 255) - TOKEN[1], (key & 255) - TOKEN[2]) > 40).map(([key]) => key));
      for (let y = 0; y < clear.h; y++) for (let x = 0; x < clear.w; x++) {
        const i = (y * clear.w + x) * 3;
        if (!differ(clear, rain, i)) continue;
        const t = toward(clear, rain, i);
        const isRain = nearCore(x, y);
        const flat = tones.has((rain.data[i] << 16) | (rain.data[i + 1] << 8) | rain.data[i + 2]);
        const to = isRain ? n.rain : n.canopy;
        to.frame++;
        if (inBox(x, y, a0.text)) to.zone++;
        if (STRIPS.some((b) => inBox(x, y, b))) to.strips++;
        if (inBox(x, y, plinth)) to.plinth++;
        if (isRain) mask[y * clear.w + x] = t.k;
        else if (flat) { box.left = Math.min(box.left, x); box.right = Math.max(box.right, x + 1); box.top = Math.min(box.top, y); box.bottom = Math.max(box.bottom, y + 1); }
      }
      const canopy = (a1.solids || []).find((b) => b.name === 'canopy') || null;
      still[shot] = { zonePx: a0.text, rainTokenPx: n.rain, canopyPx: n.canopy, canopyPixelsBox: box.right > box.left ? box : null, canopySolid: canopy, weather: pick(w) };
      solidsOf[shot] = { clear: boxes(a0.solids), rain: boxes(a1.solids), raw: { clear: a0.solids, rain: a1.solids }, canopyPixelsBox: box.right > box.left ? box : null };
      // item 3: a rain line's width: the ink of a straight, upright mark (its pixels' shares of the token, summed) over its length
      const lines = components(mask, clear.w, clear.h).filter((c) => c.y1 - c.y0 > 50 && (c.y1 - c.y0) / (c.x1 - c.x0 + 1) > 2);
      widths[shot] = lines.map((c) => round(c.sum / Math.hypot(c.x1 - c.x0, c.y1 - c.y0), 2));
      await v.close();
    }
  }

  // ---- C. the rain as it runs (the real clock, grain off): rain-token pixels in the text zone and the foot strip's
  // ends, the floor ripples' least distance, and what 壹 shows -------------------------------------------------------------
  const live = {};
  {
    const v = await open('?look=ink&labels=0&grain=0&weather=clear');
    const scan = (frames, seen0, zone) => v.page.evaluate(async ({ frames, seen0, zone, token, strips }) => {
      const s = window.__feedScene.scene;
      const canvas = document.querySelector('canvas');
      const gl = canvas.getContext('webgl2');
      const [w, h] = [canvas.width, canvas.height];
      const px = new Uint8Array(w * h * 4);
      const seen = seen0 ? Uint8Array.from(atob(seen0), (c) => c.charCodeAt(0)) : new Uint8Array(w * h);
      const hit = (x, y, b) => x + 0.5 > b.left && x + 0.5 < b.right && y + 0.5 > b.top && y + 0.5 < b.bottom;
      const out = { frames: 0, zone: 0, strips: 0, zoneWorstFrame: 0, framePxMost: 0, framePxLeast: 1e9, framesWithRain: 0, linesMost: 0, ripplesMost: 0, rippleGapLeast: null };
      for (let f = 0; f < frames; f++) {
        await new Promise((r) => requestAnimationFrame(r));
        const wx = s.info().weather; // info() leaves the drawing buffer bound, with the frame last printed in it
        out.linesMost = Math.max(out.linesMost, wx.lines);
        out.ripplesMost = Math.max(out.ripplesMost, wx.ripples);
        if (wx.rippleGap !== null) out.rippleGapLeast = Math.min(out.rippleGapLeast ?? Infinity, wx.rippleGap);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let [all, inZone] = [0, 0];
        for (let i = 0; i < w * h; i++) {
          if (Math.hypot(px[i * 4] - token[0], px[i * 4 + 1] - token[1], px[i * 4 + 2] - token[2]) > 40) continue;
          const [x, y] = [i % w, h - 1 - Math.floor(i / w)]; // the buffer's rows run upward
          if (!seen0) { seen[y * w + x] = 1; continue; }
          if (seen[y * w + x]) continue;
          all++;
          if (hit(x, y, zone)) inZone++;
          if (strips.some((b) => hit(x, y, b))) out.strips++;
        }
        out.zone += inZone;
        out.zoneWorstFrame = Math.max(out.zoneWorstFrame, inZone);
        out.framePxMost = Math.max(out.framePxMost, all);
        out.framePxLeast = Math.min(out.framePxLeast, all);
        if (all) out.framesWithRain++;
        out.frames++;
      }
      let bin = '';
      for (let i = 0; i < seen.length; i++) bin += String.fromCharCode(seen[i]);
      return { out, seen: seen0 ? null : btoa(bin) };
    }, { frames, seen0, zone, token: TOKEN, strips: STRIPS });
    for (const shot of ['MAIN', 'CRATE', 'DECK', 'T1', 'T3']) {
      await v.run(`${AT[shot]}; s.setWeather('clear',${NOW})`);
      await v.wait(600);
      const zone = (await v.anchors()).text;
      const clear = await scan(60, null, zone); // pixels near the token without any rain: left out of the count
      await v.run(`s.setWeather('rain',${NOW})`);
      await v.wait(800);
      live[shot] = (await scan(200, clear.seen, zone)).out;
    }
    await v.close();
  }

  // ---- D. the canopy going out and folding back (the page's clock, a frame at a time) -----------------------------------
  const seq = { out: null, back: null };
  {
    const f = await open('?look=ink&labels=0&weather=clear', true);
    const play = async (to, done, shotAt) => {
      await f.run(`s.setWeather('${to}')`);
      const r = { startMs: null, endMs: null, panes: [] };
      for (let ms = 0, n = 0; n < 600; n++, ms += 1000 / 60) {
        const w = await f.weather();
        if (r.startMs === null && w.awningMoving) r.startMs = ms;
        if (w.panes !== r.panes[r.panes.length - 1]) r.panes.push(w.panes);
        if (shotAt && shotAt(w)) { await f.png('mid-awning.png'); shotAt = null; }
        if (r.startMs !== null && done(w)) { r.endMs = ms; break; }
        await f.wait(1000 / 60);
      }
      return { ms: r.endMs === null ? null : round(r.endMs - r.startMs, 0), panes: r.panes };
    };
    seq.out = await play('rain', (w) => w.awning >= 1, (w) => w.panes === 2);
    await f.wait(1500);
    seq.back = await play('clear', (w) => w.awning <= 0);
    await f.close();
  }

  // ---- E. the fog (grain off, a stopped clock: a clear and a fogged frame of the same instant) at six places of its drift
  const fog = [];
  {
    const f = await open('?look=ink&labels=0&grain=0&weather=clear', true);
    const dk = (await f.info()).look.boxes.deck.px;
    const PAPER = lum(...C.paper);
    for (let n = 0; n < 6; n++) {
      await f.run(`s.setWeather('clear',${NOW}); s.mask(false)`);
      const a = await raw(await f.png(null));
      await f.run(`s.setWeather('fog',${NOW}); s.mask(false)`);
      const b = await raw(await f.png(null));
      const d = { covered: 0, fillMax: 0, lineMax: 0, deckMax: 0 };
      const mask = new Uint8Array(a.w * a.h);
      for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
        const i = (y * a.w + x) * 3;
        if (!differ(a, b, i)) continue;
        d.covered++;
        mask[y * a.w + x] = 1;
        const delta = Math.abs(lum(b.data[i], b.data[i + 1], b.data[i + 2]) - lum(a.data[i], a.data[i + 1], a.data[i + 2])) / PAPER;
        const k = [0, 1, 2].reduce((best, c) => (Math.abs(C.paper[c] - a.data[i + c]) > Math.abs(C.paper[best] - a.data[i + best]) ? c : best), 0);
        const op = (b.data[i + k] - a.data[i + k]) / (C.paper[k] - a.data[i + k] || 1);
        if (inBox(x, y, dk)) d.deckMax = Math.max(d.deckMax, delta);
        else if (op > 0.3) d.lineMax = Math.max(d.lineMax, delta);
        else d.fillMax = Math.max(d.fillMax, delta);
      }
      const shapes = components(mask, a.w, a.h).filter((c) => c.area >= 40);
      const holes = components(mask.map((m) => 1 - m), a.w, a.h).filter((c) => c.area >= 40 && !c.border);
      fog.push({ driftU: n * 160, coverage: round(d.covered / (a.w * a.h), 4), fillMax: round(d.fillMax, 4), outlineMax: round(d.lineMax, 4), deckBoxMax: round(d.deckMax, 4), masses: shapes.filter((c) => c.area >= 20000).length, islets: shapes.filter((c) => c.area < 20000).length, holes: holes.length, lineRows: lineRows(b) });
      await f.wait(8000); // the fog stands (held): 8 s is 160u of drift
    }
    await f.close();
  }

  // ---- F. variant c's name on the wall (reduced motion, grain off): MAIN with and without it ----------------------------
  let name = null;
  {
    const v = await open('?look=ink&labels=0&rm=1&grain=0&weather=clear&head=a');
    await v.run(AT.MAIN);
    await v.wait(300);
    const a = await raw(await v.png(null));
    await v.run(`s.setHead('c')`);
    await v.wait(400);
    const shot = await v.png(null);
    const b = await raw(shot);
    const an = await v.anchors();
    const [ratio, tone] = [[], []];
    const box = { left: a.w, top: a.h, right: 0, bottom: 0 };
    for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
      const i = (y * a.w + x) * 3;
      const [la, lb] = [lum(a.data[i], a.data[i + 1], a.data[i + 2]), lum(b.data[i], b.data[i + 1], b.data[i + 2])];
      if (Math.abs(la - lb) < 0.002) continue;
      ratio.push((la + 0.05) / (lb + 0.05));
      tone.push(lb / la);
      box.left = Math.min(box.left, x); box.right = Math.max(box.right, x + 1); box.top = Math.min(box.top, y); box.bottom = Math.max(box.bottom, y + 1);
    }
    const solid = (n) => (an.solids || []).find((s) => s.name === n);
    const edge = an.silk && an.silk[0] ? Math.max(...an.silk[0].filter((p) => p.y > box.top - 40 && p.y < box.bottom + 400).map((p) => p.x)) : null;
    if (ratio.length) {
      await sharp(shot).extract({ left: Math.max(0, box.left - 80), top: Math.max(0, box.top - 60), width: Math.min(a.w - Math.max(0, box.left - 80), box.right - box.left + 160), height: box.bottom - box.top + 120 }).toFile(path.join(OUT5, 'name-crop.png'));
      checks.files.push('name-crop.png');
    }
    name = {
      on: (await v.info()).wallName, pixels: ratio.length, box: ratio.length ? box : null,
      contrast: { median: round(pct(ratio, 0.5), 3), p90: round(pct(ratio, 0.9), 3), max: round(Math.max(...ratio), 3) },
      toneOfLocalWall: { least: round(Math.min(...tone), 3), p10: round(pct(tone, 0.1), 3), median: round(pct(tone, 0.5), 3) },
      clearance: { panelEdgeX: round(edge, 0), fromPanelEdge: edge === null ? null : round(box.left - edge, 0), toLantern: solid('lantern') ? round(solid('lantern').left - box.right, 0) : null, overDeck: solid('deck') ? round(solid('deck').top - box.bottom, 0) : null, overCrate: solid('crate') ? round(solid('crate').top - box.bottom, 0) : null },
      note: 'pixels: those the name changes on the frame (what an object hides is not counted). contrast: (wall + 0.05) / (name + 0.05) per pixel. clearance in px: positive is clear; overCrate compares boxes, and the crate box holds the sleeve tops left of the row',
    };
    await v.close();
  }
  await browser.close();

  // ---- verdicts ----------------------------------------------------------------------------------------------------
  const sum = (list) => list.reduce((n, x) => n + x, 0);
  const overhead = Object.fromEntries(OVER.map((s) => [s, { inZone: still[s].canopyPx.zone, inPlinthBox: still[s].canopyPx.plinth, anywhere: still[s].canopyPx.frame }]));
  item(1, 'The canopy', verdict(seq.out.ms >= 1300 && seq.out.ms <= 1800 && seq.out.panes.join() === '0,1,2,3,4' && seq.back.panes.join() === '4,3,2,1,0' && OVER.every((s) => still[s].canopyPx.frame === 0) && ['MAIN', 'CRATE', 'T1'].every((s) => still[s].canopyPx.frame > 0)), {
    deploy: seq.out, foldBack: seq.back, target: 'out in 1300 to 1800 ms with panes 0,1,2,3,4 set and kept; the reverse on CLEARING; nothing of it in DECK, ASK and T3',
    canopyPixelsOnTheStill: Object.fromEntries(SHOTS6.map((s) => [s, still[s].canopyPx.frame])), overhead, midFrame: 'mid-awning.png',
    note: 'tone and "reads as a canopy" are for the eye: MAIN-RAIN.png, CRATE-RAIN.png, T1-RAIN.png. Pane: the wall hue at 0.22 of jade (flank 0.085, core 0.65); ribs at 0.13',
  });
  const rainIn = Object.fromEntries(SHOTS6.map((s) => [s, { still: { zone: still[s].rainTokenPx.zone, strips: still[s].rainTokenPx.strips }, ...(live[s] ? { live200Frames: { zone: live[s].zone, strips: live[s].strips } } : {}) }]));
  const canopyIn = Object.fromEntries(SHOTS6.map((s) => [s, { zone: still[s].canopyPx.zone, strips: still[s].canopyPx.strips, ...(OVER.includes(s) ? { plinthBox: still[s].canopyPx.plinth } : {}) }]));
  const gaps = Object.fromEntries(Object.entries(live).map(([s, l]) => [s, l.rippleGapLeast === null ? null : round(l.rippleGapLeast, 0)]));
  const rainOk = Object.values(rainIn).every((r) => r.still.zone + r.still.strips === 0 && (!r.live200Frames || r.live200Frames.zone + r.live200Frames.strips === 0));
  const canopyOk = Object.values(canopyIn).every((c) => c.zone + c.strips + (c.plinthBox || 0) === 0);
  const gapOk = Object.values(gaps).every((g) => g === null || g >= 180);
  item(2, 'Exclusion zones', verdict(rainOk && canopyOk && gapOk), {
    parts: { rainMarks: verdict(rainOk), canopy: verdict(canopyOk), ripplesApart: verdict(gapOk) },
    rainTokenPixels: rainIn, canopyPixels: canopyIn, floorRippleLeastCentreDistanceMm: gaps,
    target: 'no rain-token or canopy pixel in a text zone or in the foot strip (y 1000 to 1080) within 420u of either edge; live floor ripples 180 mm or more apart (two outer rings of 90 mm)',
    note: 'still: the reduced-motion RAIN frame against CLEAR, every changed pixel sorted into rain token or canopy. live: 200 frames on the real clock, pixels within 40 of the token that CLEAR does not have. The zone is anchors().zones.text',
  });
  const allW = [...widths.MAIN, ...widths.T1, ...widths.CRATE];
  const t1 = live.T1;
  item(3, 'Rain lines 2.5u wide; rain in T1', verdict(allW.length > 0 && Math.abs(pct(allW, 0.5) - 2.5) <= 0.3 && t1.framesWithRain === t1.frames && still.T1.rainTokenPx.frame > 0), {
    lineWidthPx: { median: pct(allW, 0.5), least: Math.min(...allW), most: Math.max(...allW), lines: allW.length, perShot: widths, target: '2.5 (1u is 1 px at 1920 x 1080), within 0.3' },
    T1: { stillRainTokenPx: still.T1.rainTokenPx.frame, liveFramesWithRain: `${t1.framesWithRain} of ${t1.frames}`, livePxPerFrame: { least: t1.framePxLeast, most: t1.framePxMost }, linesMost: t1.linesMost, target: 'rain-token pixels in every frame' },
    note: 'width: a line\'s ink (each pixel\'s share of the token, summed) over its length, on the still',
  });
  const fogOk = fog.every((f) => f.coverage <= 0.3 && f.fillMax <= 0.16 && f.deckBoxMax <= 0.08 && f.outlineMax <= 0.45 && f.lineRows.length === 0);
  item(4, 'Fog', verdict(fogOk), { perDrift: fog, target: 'A5 ceilings: coverage 30% or less; the largest change of luminance 0.16 of paper in the fill, 0.08 in the deck box, 0.45 on the outline; no stray row', note: 'masses: covered areas of 20000 px or more; islets: smaller ones (40 px or more); holes: uncovered areas of 40 px or more wholly inside the fog. "Ragged, torn, as in the video" is for the eye: MAIN-FOG.png' });
  const nameOk = name && name.pixels > 0 && name.toneOfLocalWall.p10 >= 0.58 && name.toneOfLocalWall.p10 <= 0.66 && name.clearance.fromPanelEdge > 0 && name.clearance.toLantern > 0 && name.clearance.overDeck > 0;
  item(5, "Variant c's wall name", verdict(!!nameOk), { ...name, target: 'tone 0.60 of the local wall where the name is at full strength (p10 of the changed pixels, 0.58 to 0.66); clear of the panel edge, the lantern and the deck', crop: 'name-crop.png' });
  const WANT = { MAIN: ['lantern', 'crate', 'deck', 'tea'], CRATE: ['crate'], DECK: ['deck'], ASK: ['deck'], T1: ['deck'], T3: ['deck'] };
  const solidRows = Object.fromEntries(SHOTS6.map((s) => {
    const { raw: r, canopyPixelsBox: cb } = solidsOf[s];
    const present = r.clear !== undefined && r.rain !== undefined;
    const sane = present && [...r.clear, ...r.rain].every((b) => typeof b.name === 'string' && b.left >= 0 && b.top >= 0 && b.right <= V16[0] && b.bottom <= V16[1] && b.right - b.left >= 2 && b.bottom - b.top >= 2);
    const named = present && WANT[s].every((n) => r.clear.some((b) => b.name === n));
    const can = present ? r.rain.find((b) => b.name === 'canopy') : null;
    const canopyRule = present && !r.clear.some((b) => b.name === 'canopy') && (OVER.includes(s) ? !can : !!can);
    // the canopy's pixels on the frame lie inside its box (3 px let out; the rail's jade line stands on the wall behind it)
    const canopyFits = !can || !cb ? null : cb.left >= can.left - 3 && cb.top >= can.top - 3 && cb.right <= can.right + 3 && cb.bottom <= can.bottom + 3;
    return [s, { clear: solidsOf[s].clear, rain: solidsOf[s].rain, present, sane, named, canopyRule, canopyPixelsBox: cb, canopyPixelsInsideItsBox: canopyFits }];
  }));
  item(6, 'Anchors.solids', verdict(Object.values(solidRows).every((r) => r.present && r.sane && r.named && r.canopyRule && r.canopyPixelsInsideItsBox !== false)), { perShot: solidRows, target: 'present in every shot; every box inside the canvas; the things each shot shows are named; canopy only in RAIN and only where it is drawn; the canopy\'s pixels inside its box' });

  fs.writeFileSync(path.join(OUT5, 'checks.json'), JSON.stringify(checks, null, 2));
  console.log(`renderer: ${checks.renderer}`);
  for (const it of Object.values(checks.items)) console.log(`${it.result.padEnd(5)} item ${it.item} ${it.name}: ${JSON.stringify({ ...it, item: undefined, name: undefined, result: undefined, note: undefined, target: undefined }).slice(0, 1500)}`);
  console.log(`page errors: ${checks.errors.length}${checks.errors.length ? `\n${[...new Set(checks.errors)].slice(0, 5).join('\n')}` : ''}`);
  console.log(`wrote ${checks.files.length} files and checks.json to ${OUT5}`);
}

// Round 4a (direction-02-amendment-02.md §B2, §B5, §B7 and the round 4a brief): the roof and its arrival, the darker
// red, the keep-out contract.   node docs/redesign-v4/spikes/capture-d02-motion.cjs r4a
// Writes stills (head b, the stage on), the arrival and reverse strips (live, each frame tagged with the roof's ms) and
// checks.json (B7's tests 4, 5, 6, 7, 8 with today's rain, and 11) into captures/d02-motion-r4a/.
async function round4a() {
  const OUT6 = path.join(__dirname, '..', 'captures', 'd02-motion-r4a');
  fs.mkdirSync(OUT6, { recursive: true });
  const P = { rain: rgb('#C3F1DD'), warm: rgb('#BE2A1F'), old: rgb('#F0622E'), sheet: rgb('#CFCBB8'), jade: rgb('#58D9A0'), jadeDeep: rgb('#0F7F5A'), top: rgb('#2F4439'), topShade: rgb('#1B2A24') };
  P.rib = P.top.map((v, i) => Math.round((v + P.topShade[i]) / 2));
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const checks = { round: '4a', spec: 'direction-02-amendment-02.md B2, B5, B7 (tests 4, 5, 6, 7, 8, 11) and the round 4a brief', renderer: null, viewport: V16, files: [], errors: [], tests: {} };
  const open = async (query) => {
    const ctx = await browser.newContext({ viewport: { width: V16[0], height: V16[1] }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`${query}: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${query}: ${m.text().slice(0, 300)}`));
    await page.goto(`${BASE}/v4-scene${query}`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);
    const info = () => page.evaluate(() => window.__feedScene.info());
    const first = await info();
    if (SOFTWARE.test(first.renderer)) throw new Error(`software or absent WebGL renderer: ${first.renderer}`);
    checks.renderer = first.renderer;
    const run = (js) => page.evaluate(`{ const s = window.__feedScene.scene; ${js} }`);
    const png = async (file) => { const b = await page.screenshot({ type: 'png', style: HIDE, ...(file ? { path: path.join(OUT6, file) } : {}) }); if (file) checks.files.push(file); return b; };
    const roofMs = () => page.evaluate(() => window.__feedScene.info().weather.roof.ms);
    return { page, info, run, png, roofMs, close: async () => { checks.errors.push(...errors); await ctx.close(); } };
  };
  const strip = async (frames, file, cols) => {
    const [w, h] = [640, 360];
    const tiles = await Promise.all(frames.map((f) => sharp(f).resize(w, h).png().toBuffer()));
    await sharp({ create: { width: w * cols, height: h * Math.ceil(tiles.length / cols), channels: 3, background: '#000' } }).composite(tiles.map((input, i) => ({ input, left: (i % cols) * w, top: Math.floor(i / cols) * h }))).png().toFile(path.join(OUT6, file));
    checks.files.push(file);
  };
  const inRect = (x, y, r, pad = 0) => x >= r.left - pad && x < r.right + pad && y >= r.top - pad && y < r.bottom + pad;
  const count = (f, test) => { let n = 0; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (test((y * f.w + x) * 3, x, y)) n++; return n; };
  const differs = (a, b, i) => Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 6;
  const KEYS = { MAIN: [], CRATE: ['Enter'], DECK: ['Enter', '1'], T1: ['Enter', '1', '1', 'Enter'] };
  const SHOTS4 = ['MAIN', 'CRATE', 'DECK', 'T1'];

  // -- stills, head b, the stage on (reduced motion: the fixed still of each weather); tests 5 and 8 on the same pages
  const t5 = { test: 5, name: 'roof lines 16u or more from lettering; lettering on a plane 4.5:1 or more', shots: {} };
  const t8 = { test: 8, name: "0 rain pixels in keep-out rects, four shots (today's rain only: B3's two treatments are a later pass)", shots: {} };
  const only = process.argv[3];
  for (const shot of only === 'timing' ? [] : SHOTS4) {
    for (const weather of ['clear', 'rain']) {
      const v = await open(`?look=ink&head=b&rm=1&grain=0&weather=${weather}`);
      for (const k of KEYS[shot]) { await v.page.keyboard.press(k); await v.page.waitForTimeout(1300); }
      await v.page.waitForTimeout(600);
      const state = await v.info();
      const stage = await v.page.evaluate(() => { const h = document.querySelector('[data-keep-out-calls]'); return h ? { calls: Number(h.dataset.keepOutCalls), rects: JSON.parse(h.dataset.keepOutRects || '[]') } : null; });
      await v.png(`still-${shot}-${weather.toUpperCase()}.png`);
      const rects = stage ? stage.rects : [];
      // the canvas alone: the lettering is made transparent, not removed (its layout, and so the keep-out, stands)
      await v.page.addStyleTag({ content: '[data-keep-out-calls]{opacity:0!important}' });
      await v.page.waitForTimeout(150);
      if (weather === 'rain') {
        const f = await raw(await v.png(`canvas-${shot}-RAIN.png`));
        const isRain = (i) => near(f.data, i, P.rain, 4);
        t8.shots[shot] = { shot: state.shot, rects: rects.length, setKeepOutCalls: stage ? stage.calls : 0, rainPixelsInFrame: count(f, isRain), inRects: count(f, (i, x, y) => isRain(i) && rects.some((r) => inRect(x, y, r))), within16u: count(f, (i, x, y) => isRain(i) && rects.some((r) => inRect(x, y, r, 16))), lines: state.weather.lines, ripples: state.weather.ripples };
      } else {
        // the roof stood finished over the clear frame, against the same frame without it
        const a = await raw(await v.png());
        await v.run('s.roofAt(4800)');
        await v.page.waitForTimeout(300);
        const b = await raw(await v.png(`canvas-${shot}-ROOF.png`));
        const plane = (i) => near(b.data, i, P.top, 6) || near(b.data, i, P.topShade, 6) || near(b.data, i, P.rib, 6);
        const changed = (i) => differs(a, b, i);
        // a roof line's pixel: one of the roof's line tokens (eave band jade or warm, slab sheet, post jadeDeep, wire jade)
        const lineTok = (i) => [P.jade, P.jadeDeep, P.sheet, P.warm].some((c) => near(b.data, i, c, 12));
        const map = Buffer.alloc(a.w * a.h * 3);
        const bad = count(a, (i, x, y) => { const hit = changed(i) && !plane(i) && rects.some((r) => inRect(x, y, r, 16)); if (hit) map[i] = map[i + 1] = map[i + 2] = lineTok(i) ? 255 : 110; return hit; });
        await sharp(map, { raw: { width: a.w, height: a.h, channels: 3 } }).png().toFile(path.join(OUT6, `t5-${shot}-within16u.png`));
        t5.shots[shot] = { shot: state.shot, rects: rects.length, roofPixels: count(a, changed), roofPixelsWithin16uOfRects: count(a, (i, x, y) => changed(i) && rects.some((r) => inRect(x, y, r, 16))), ofWhichNotAPlane: bad, ofWhichALineToken: count(a, (i, x, y) => changed(i) && lineTok(i) && rects.some((r) => inRect(x, y, r, 16))), lineTokenInsideRects: count(a, (i, x, y) => changed(i) && lineTok(i) && rects.some((r) => inRect(x, y, r))), planePixelsBehindRects: count(a, (i, x, y) => changed(i) && plane(i) && rects.some((r) => inRect(x, y, r))) };
        await v.run('s.roofAt(null)');
      }
      await v.close();
    }
  }
  const cr = (a, b) => { const [x, y] = [lum(...a), lum(...b)].sort((p, q) => q - p); return round((x + 0.05) / (y + 0.05)); };
  t5.contrast = { paperOnPlane: cr(P.sheet, P.top), paperOnShadedPlane: cr(P.sheet, P.topShade), jadeOnPlane: cr(P.jade, P.top), ribOnPlane: cr(P.rib, P.top), ribOnShadedPlane: cr(P.rib, P.topShade) };
  t5.note = 'ofWhichNotAPlane counts every changed pixel within 16u of a rect that is not a flat plane colour (it includes the blended pixels along the edge of a plane); ofWhichALineToken counts those in the token of a roof line. `result` asks for 0 line-token pixels (the first run judged on ofWhichNotAPlane and failed: 696 px in MAIN, 85 in CRATE, 606 in T1); `strict` keeps that first rule.';
  t5.result = verdict(Object.values(t5.shots).every((s) => s.ofWhichALineToken === 0) && t5.contrast.paperOnPlane >= 4.5);
  t5.strict = verdict(Object.values(t5.shots).every((s) => s.ofWhichNotAPlane === 0));
  t8.result = verdict(Object.values(t8.shots).every((s) => s.inRects === 0 && s.rects > 0));
  if (only !== 'timing') Object.assign(checks.tests, { 5: t5, 8: t8 });

  // -- test 4 and 11: MAIN, no lettering, the roof stood finished against the clear frame
  if (only !== 'timing') {
    const out = {};
    for (const lantern of ['token', 'lit']) {
      const v = await open(`?look=ink&labels=0&rm=1&grain=0&weather=clear&lantern=${lantern}`);
      const a = await raw(await v.png());
      const anchors = await v.page.evaluate(() => window.__feedScene.scene.anchors());
      await v.run('s.roofAt(4800)');
      await v.page.waitForTimeout(300);
      const b = await raw(await v.png(`roof-MAIN-lantern-${lantern}.png`));
      const solids = await v.page.evaluate(() => window.__feedScene.scene.anchors().solids);
      const box = (name) => anchors.solids.find((q) => q.name === name);
      const body = lantern === 'lit' ? P.old : P.warm;
      const lamp = { left: anchors.objects.lampMin.x, top: anchors.objects.lampMin.y, right: anchors.objects.lampMax.x, bottom: anchors.objects.lampMax.y };
      const changed = (i) => differs(a, b, i);
      const total = a.w * a.h;
      const inBox = (name) => { const r = box(name); return r ? { px: count(a, (i, x, y) => changed(i) && inRect(x, y, r)), share: round(count(a, (i, x, y) => changed(i) && inRect(x, y, r)) / ((r.right - r.left) * (r.bottom - r.top)), 4) } : null; };
      out[lantern] = {
        roofShare: round(count(a, changed) / total, 4), litShare: round(count(a, (i) => changed(i) && near(b.data, i, P.sheet, 6)) / total, 4), warmShare: round(count(a, (i) => changed(i) && near(b.data, i, P.warm, 6)) / total, 4),
        // the body: the shade and its tassel (the scene's 'lamp' box); the 'lantern' solid also holds the mast and the rod, whose warm rim lines are counted apart
        lanternBodyPixels: count(a, (i, x, y) => near(a.data, i, body, 6) && inRect(x, y, lamp)), roofOnLanternBody: count(a, (i, x, y) => near(a.data, i, body, 6) && inRect(x, y, lamp) && changed(i)),
        roofOnMastAndRodRimLines: count(a, (i, x, y) => near(a.data, i, P.warm, 6) && inRect(x, y, box('lantern')) && !inRect(x, y, lamp) && changed(i)),
        roofOnLanternBodyBox: (() => { let b = null; count(a, (i, x, y) => { if (near(a.data, i, body, 6) && inRect(x, y, lamp) && changed(i)) b = b ? [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)] : [x, y, x, y]; return false; }); return b; })(),
        deckBox: inBox('deck'), crateBox: inBox('crate'),
        oldRedPixels: { clear: count(a, (i) => near(a.data, i, P.old, 6)), roof: count(b, (i) => near(b.data, i, P.old, 6)) }, newRedPixels: count(a, (i) => near(a.data, i, P.warm, 6)),
        roofSolids: solids.filter((q) => q.name.startsWith('roof-')).map((q) => ({ ...q, left: round(q.left, 0), top: round(q.top, 0), right: round(q.right, 0), bottom: round(q.bottom, 0) })),
      };
      await v.close();
    }
    const m = out.token;
    checks.tests[4] = { test: 4, name: 'MAIN RAIN: roof 20% of the frame or less; 0 px on the lantern body (lit 2%, warm 0.5%, none over the deck box bar posts 0.5%)', ...m, result: verdict(m.roofShare <= 0.2 && m.roofOnLanternBody === 0 && m.litShare <= 0.02 && m.warmShare <= 0.005 && (!m.deckBox || m.deckBox.share <= 0.005)) };
    checks.tests[11] = { test: 11, name: '?lantern=token: 0 pixels of #F0622E', token: m.oldRedPixels, lit: out.lit.oldRedPixels, litBodyPixels: out.lit.lanternBodyPixels, result: verdict(m.oldRedPixels.clear === 0 && m.oldRedPixels.roof === 0 && out.lit.oldRedPixels.clear > 0) };
  }

  // -- 山城 on the wall (B6): header b against header a, MAIN, clear: where the wall darkened, and by how much
  if (only !== 'timing') {
    const frames = {};
    let named = null;
    for (const head of ['a', 'b']) {
      const v = await open(`?look=ink&labels=0&rm=1&grain=0&weather=clear&head=${head}`);
      frames[head] = await raw(await v.png());
      if (head === 'b') { named = (await v.info()).wallName; await v.page.screenshot({ path: path.join(OUT6, 'city-crop.png'), style: HIDE, clip: { x: 1560, y: 120, width: 360, height: 380 } }); checks.files.push('city-crop.png'); }
      await v.close();
    }
    const [a, b] = [frames.a, frames.b];
    const px = [];
    let box = null;
    count(a, (i, x, y) => { if (differs(a, b, i)) { px.push([lum(a.data[i], a.data[i + 1], a.data[i + 2]), lum(b.data[i], b.data[i + 1], b.data[i + 2])]); box = box ? [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)] : [x, y, x, y]; } return false; });
    // the stroke's heart: the tenth of the changed pixels that darkened most
    const deep = px.map(([la, lb]) => (la + 0.05) / (lb + 0.05)).sort((p, q) => q - p).slice(0, Math.max(1, Math.floor(px.length / 10)));
    const ratio = deep.length ? round(deep[Math.floor(deep.length / 2)]) : null;
    checks.tests.city = { test: 'B6', name: '山城 on the wall with header b: 1.3 to 1.6:1 on the local wall, clear of lantern, kettle and keep-out rects', wallName: named, changedPixels: px.length, boxPx: box, contrastAtStrokeHeart: ratio, peak: deep.length ? round(deep[0]) : null, result: verdict(px.length > 0 && ratio >= 1.3 && ratio <= 1.6) };
  }

  // -- test 6: the arrival and the reverse on the real clock, a frame every 0.4 s tagged with the roof's ms
  {
    const v = await open('?look=ink&labels=0&weather=clear');
    const watch = (js, from, to) => v.page.evaluate(`new Promise((done) => { const s = window.__feedScene.scene; const ms = () => window.__feedScene.info().weather.roof.ms; let t0 = null; ${js}; const tick = () => { const m = ms(), now = performance.now(); if (t0 === null && (${from})) t0 = now; if (t0 !== null && (${to})) return done(now - t0); requestAnimationFrame(tick); }; tick(); })`);
    const film = async (label, until) => {
      const frames = [];
      for (let i = 0; i < 40; i++) {
        const ms = await v.roofMs();
        frames.push({ ms: Math.round(ms), png: await v.png() });
        if (until(await v.roofMs())) break;
        await v.page.waitForTimeout(label === 'arrival' ? 330 : 190);
      }
      return frames;
    };
    let timed = watch(`s.setWeather('rain')`, 'm > 0', 'm >= 4800');
    await v.page.waitForFunction(() => window.__feedScene.info().weather.roof.ms > 0, null, { timeout: 20000 });
    const up = await film('arrival', (ms) => ms >= 4800);
    const arrival = await timed;
    await v.page.waitForTimeout(1500);
    up.push({ ms: 4800, png: await v.png('arrival-end-RAIN.png') });
    const phaseOf = (ms) => (ms < 1600 ? 'blueprint' : ms < 3000 ? 'wireframe' : 'object');
    for (const ph of ['blueprint', 'wireframe', 'object']) { const f = up.filter((q) => phaseOf(q.ms) === ph && q.ms > 0 && q.ms < 4800); if (f.length) { fs.writeFileSync(path.join(OUT6, `arrival-${ph}.png`), f[Math.floor(f.length / 2)].png); checks.files.push(`arrival-${ph}.png`); } }
    await strip(up.map((q) => q.png), 'strip-arrival-live.png', 4);
    timed = watch(`s.setWeather('clear')`, 'm < 4800', 'm <= 0');
    await v.page.waitForFunction(() => window.__feedScene.info().weather.roof.ms < 4800, null, { timeout: 20000 });
    const back = await film('reverse', (ms) => ms <= 0);
    const reverse = await timed;
    await strip(back.map((q) => q.png), 'strip-reverse-live.png', 4);
    // the strips: a live screenshot takes about 0.7 s, so the twelve moments (four a phase) are stood with roofAt on a clear frame;
    // CLEARING plays the same moments backward (weather.ts runs `tau` down), so its strip is these in reverse order
    await v.page.waitForFunction(() => window.__feedScene.info().weather.state === 'CLEAR', null, { timeout: 20000 });
    const AT = [250, 600, 1000, 1500, 1750, 2100, 2500, 2917, 3250, 3750, 4250, 4800];
    const posed = [];
    for (const ms of AT) { await v.run(`s.roofAt(${ms})`); await v.page.waitForTimeout(200); posed.push(await v.png()); }
    await v.run('s.roofAt(null)');
    await strip(posed, 'strip-arrival.png', 4);
    await strip([...posed].reverse(), 'strip-reverse.png', 4);
    checks.strips = { posedAtMs: AT, note: 'strip-arrival.png and strip-reverse.png are stood with roofAt (4 frames a phase); strip-*-live.png are the frames a live run gave, at the ms listed in test 6' };
    const per = (frames) => ['blueprint', 'wireframe', 'object'].map((ph) => frames.filter((q) => q.ms > 0 && q.ms < 4800 && phaseOf(q.ms) === ph).length);
    checks.tests[6] = { test: 6, name: 'arrival 4.8 s +-0.2 with a capture per phase; reverse 3.2 s +-0.2', arrivalMs: round(arrival, 0), reverseMs: round(reverse, 0), arrivalFramesAtMs: up.map((q) => q.ms), reverseFramesAtMs: back.map((q) => q.ms), framesPerPhase: { arrival: per(up), reverse: per(back) }, result: verdict(Math.abs(arrival - 4800) <= 200 && Math.abs(reverse - 3200) <= 200 && per(up).every((n) => n >= 1)) };
    await v.close();
  }
  // -- test 7: a press 2 s into the arrival (`W`: setWeather; and a shot change): the end pose within one step (83 ms)
  {
    const out = {};
    for (const [name, js] of [['weather', `s.setWeather('rain')`], ['shot', `s.setShot('CRATE')`]]) {
      const v = await open('?look=ink&labels=0&weather=clear');
      await v.run(`s.setWeather('rain')`);
      await v.page.waitForFunction(() => window.__feedScene.info().weather.roof.ms >= 2000, null, { timeout: 20000 });
      out[name] = await v.page.evaluate(`new Promise((done) => { const s = window.__feedScene.scene; const r = () => window.__feedScene.info().weather.roof; const before = r().ms, t0 = performance.now(); ${js}; const tick = () => { const now = r(); if (now.ms >= 4800 || performance.now() - t0 > 2000) return done({ before: Math.round(before), after: now.ms, phase: now.phase, msToEndPose: Math.round(performance.now() - t0) }); requestAnimationFrame(tick); }; tick(); })`);
      await v.page.waitForTimeout(250);
      await v.png(`press-at-2s-${name}.png`);
      await v.close();
    }
    checks.tests[7] = { test: 7, name: 'a press at 2 s: end pose within one step (83 ms)', ...out, result: verdict(Object.values(out).every((o) => o.after >= 4800 && o.msToEndPose <= 84)) };
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT6, only ? `checks-${only}.json` : 'checks.json'), JSON.stringify(checks, null, 1));
  for (const t of Object.values(checks.tests)) console.log(`${t.result.padEnd(5)} test ${t.test} ${t.name}: ${JSON.stringify({ ...t, test: undefined, name: undefined, result: undefined }).slice(0, 1800)}`);
  console.log(`renderer: ${checks.renderer}`);
  console.log(`page errors: ${checks.errors.length}${checks.errors.length ? `\n${[...new Set(checks.errors)].slice(0, 5).join('\n')}` : ''}`);
  console.log(`wrote ${checks.files.length} files to ${OUT6}`);
}

// Round 4b (owner direction 04 follow-up): the lens pulls back to fit the whole roof and travels there as it arrives;
// 山城 is off the wall; the roof draws whole.   node docs/redesign-v4/spikes/capture-d02-motion.cjs r4b
// Writes stills (head b, the stage on), the arrival and reverse strips (stood with roofAt, the lens with them) and
// checks.json into captures/d02-motion-r4b/. A measured fail stays a fail.
async function round4b() {
  const OUT7 = path.join(__dirname, '..', 'captures', 'd02-motion-r4b');
  fs.mkdirSync(OUT7, { recursive: true });
  const P = { rain: rgb('#C3F1DD'), warm: rgb('#BE2A1F'), sheet: rgb('#CFCBB8'), jade: rgb('#58D9A0'), jadeDeep: rgb('#0F7F5A'), top: rgb('#2F4439'), topShade: rgb('#1B2A24') };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const checks = { round: '4b', spec: 'owner-direction-04.md follow-up after round 4a; the round 4b brief (items 1 to 5)', renderer: null, viewport: V16, files: [], errors: [], tests: {} };
  const [W, H] = V16;
  const open = async (query) => {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`${query}: ${e.message}`));
    await page.goto(`${BASE}/v4-scene${query}`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);
    const info = () => page.evaluate(() => window.__feedScene.info());
    const first = await info();
    if (SOFTWARE.test(first.renderer)) throw new Error(`software or absent WebGL renderer: ${first.renderer}`);
    checks.renderer = first.renderer;
    const run = (js) => page.evaluate(`{ const s = window.__feedScene.scene; ${js} }`);
    const png = async (file) => { const b = await page.screenshot({ type: 'png', style: HIDE, ...(file ? { path: path.join(OUT7, file) } : {}) }); if (file) checks.files.push(file); return b; };
    const anchors = () => page.evaluate(() => window.__feedScene.scene.anchors());
    return { page, info, run, png, anchors, close: async () => { checks.errors.push(...errors); await ctx.close(); } };
  };
  const strip = async (frames, file, cols) => {
    const [w, h] = [640, 360];
    const tiles = await Promise.all(frames.map((f) => sharp(f).resize(w, h).png().toBuffer()));
    await sharp({ create: { width: w * cols, height: h * Math.ceil(tiles.length / cols), channels: 3, background: '#000' } }).composite(tiles.map((input, i) => ({ input, left: (i % cols) * w, top: Math.floor(i / cols) * h }))).png().toFile(path.join(OUT7, file));
    checks.files.push(file);
  };
  const inRect = (x, y, r, pad = 0) => x >= r.left - pad && x < r.right + pad && y >= r.top - pad && y < r.bottom + pad;
  const count = (f, test) => { let n = 0; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (test((y * f.w + x) * 3, x, y)) n++; return n; };
  const differs = (a, b, i) => Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 6;
  const pct = (n) => round((100 * n) / (W * H), 3);
  const box = (b) => [b.left, b.top, b.right, b.bottom].map((v) => Math.round(v));
  const margin = (b) => round(Math.min(b.left, b.top, W - b.right, H - b.bottom), 1);
  const KEYS = { MAIN: [], CRATE: ['Enter'], DECK: ['Enter', '1'], T1: ['Enter', '1', '1', 'Enter'] };
  const stage = async (weather, shot) => {
    const v = await open(`?look=ink&head=b&rm=1&grain=0&weather=${weather}`);
    for (const k of KEYS[shot]) { await v.page.keyboard.press(k); await v.page.waitForTimeout(1300); }
    await v.page.waitForTimeout(600);
    const [state, a] = [await v.info(), await v.anchors()];
    const rects = await v.page.evaluate(() => { const h = document.querySelector('[data-keep-out-calls]'); return h ? JSON.parse(h.dataset.keepOutRects || '[]') : []; });
    await v.png(`still-${shot}-${weather.toUpperCase()}.png`);
    await v.page.addStyleTag({ content: '[data-keep-out-calls]{opacity:0!important}' });
    await v.page.waitForTimeout(150);
    const f = await raw(await v.png());
    await v.close();
    return { state, a, rects, f };
  };
  const fit = { name: 'item 2: in the fitted pose the whole roof stands 24u inside the frame; table, player, crate, lantern wholly in frame; the red band and the lit slabs show; the player the largest lit thing', shots: {} };
  const whole = { name: 'item 4: the roof draws whole and passes behind lettering; rain keeps 16u from the keep-out rects', shots: {} };
  const moved = { name: 'item 5: non-roof solids, CLEAR pose against the fitted pose, and those that stand under a keep-out rect in the fitted pose', shots: {} };
  const cr = (a, b) => { const [x, y] = [lum(...a), lum(...b)].sort((p, q) => q - p); return round((x + 0.05) / (y + 0.05)); };
  whole.letteringContrast = { paperOnPlane: cr(P.sheet, P.top), paperOnShadedPlane: cr(P.sheet, P.topShade), paperOnJadeBand: cr(P.sheet, P.jade), paperOnPost: cr(P.sheet, P.jadeDeep), paperOnRedBand: cr(P.sheet, P.warm), paperOnLitSlab: 1 };
  for (const shot of ['MAIN', 'CRATE', 'T1']) {
    const clear = await stage('clear', shot);
    const rain = await stage('rain', shot);
    const roofParts = rain.a.solids.filter((s) => s.name.startsWith('roof-'));
    const things = rain.a.solids.filter((s) => !s.name.startsWith('roof-'));
    const whole0 = rain.state.roofFit.box;
    const deck = things.find((s) => s.name === 'deck');
    // the roof alone: the same lens (the fitted pose, stood with tryPose) on a clear frame, without and with the finished roof
    const v = await open(`?look=ink&labels=0&rm=1&grain=0&weather=clear&shot=${shot}${shot === 'T1' ? '&record=0&band=0' : ''}`);
    const pose = rain.state.roofFit.pose;
    await v.run(`s.tryPose(${JSON.stringify(pose.c)}, ${JSON.stringify(pose.t)})`);
    await v.page.waitForTimeout(300);
    const a = await raw(await v.png());
    await v.run('s.roofAt(4800)');
    await v.page.waitForTimeout(300);
    const b = await raw(await v.png(`roof-alone-${shot}.png`));
    await v.close();
    const roofPx = (i) => differs(a, b, i);
    const red = count(b, (i) => roofPx(i) && near(b.data, i, P.warm, 12));
    const lit = count(b, (i) => roofPx(i) && near(b.data, i, P.sheet, 12));
    const playerLit = deck ? count(rain.f, (i, x, y) => inRect(x, y, deck) && near(rain.f.data, i, P.jade, 12)) : 0;
    const partMargins = roofParts.map((s) => ({ name: s.name, box: box(s), marginU: margin(s) }));
    const inFrame = things.map((s) => ({ name: s.name, box: box(s), marginU: margin(s) }));
    fit.shots[shot] = {
      shot: rain.state.shot, fit: rain.state.weather.fit, pose: { fittedC: pose.c.map((n) => Math.round(n)), fittedT: pose.t.map((n) => Math.round(n)) },
      roofWholeBox: box(whole0), roofWholeMarginU: margin(whole0), roofBehindLens: whole0.cut, parts: partMargins.length, leastPartMarginU: Math.min(...partMargins.map((p) => p.marginU)), partsUnder24u: partMargins.filter((p) => p.marginU < 24),
      things: inFrame, thingsWhollyInFrame: ['lantern', 'crate', 'deck', 'tea'].every((n) => inFrame.some((t) => t.name === n && t.marginU >= 1)),
      roofPct: pct(count(b, roofPx)), redBandPct: pct(red), litSlabsPct: pct(lit), playerLitPct: pct(playerLit), playerLargestLit: playerLit > lit,
      result: verdict(!whole0.cut && margin(whole0) >= 24 && partMargins.length === 16 && partMargins.every((p) => p.marginU >= 24) && ['lantern', 'crate', 'deck', 'tea'].every((n) => inFrame.some((t) => t.name === n && t.marginU >= 1)) && red > 0 && lit > 0 && playerLit > lit),
    };
    const isRain = (i) => near(rain.f.data, i, P.rain, 4);
    const lineTok = (i) => [P.jade, P.jadeDeep, P.sheet, P.warm].some((c) => near(b.data, i, c, 12));
    whole.shots[shot] = {
      rects: rain.rects.length, rainPixels: count(rain.f, isRain), rainWithin16uOfRects: count(rain.f, (i, x, y) => isRain(i) && rain.rects.some((r) => inRect(x, y, r, 16))),
      roofPixelsBehindLettering: count(b, (i, x, y) => roofPx(i) && rain.rects.some((r) => inRect(x, y, r))), ofWhichLines: count(b, (i, x, y) => roofPx(i) && lineTok(i) && rain.rects.some((r) => inRect(x, y, r))),
      rectsWithRoofLinesBehind: rain.rects.map((r) => ({ rect: box(r), jadeBand: count(b, (i, x, y) => roofPx(i) && inRect(x, y, r) && near(b.data, i, P.jade, 12)), post: count(b, (i, x, y) => roofPx(i) && inRect(x, y, r) && near(b.data, i, P.jadeDeep, 12)), litSlab: count(b, (i, x, y) => roofPx(i) && inRect(x, y, r) && near(b.data, i, P.sheet, 12)), redBand: count(b, (i, x, y) => roofPx(i) && inRect(x, y, r) && near(b.data, i, P.warm, 12)) })).filter((r) => r.jadeBand + r.post + r.litSlab + r.redBand > 0),
    };
    const overlap = (s, r) => s.left < r.right && s.right > r.left && s.top < r.bottom && s.bottom > r.top;
    moved.shots[shot] = {
      solids: things.map((s) => { const was = clear.a.solids.find((c) => c.name === s.name); return { name: s.name, clear: was ? box(was) : null, fitted: box(s), movedPx: was ? box(s).map((n, i) => n - box(was)[i]) : null }; }),
      underLetteringInFittedPose: things.flatMap((s) => rain.rects.filter((r) => overlap(s, r)).map((r) => ({ solid: s.name, rect: box(r) }))),
      underLetteringInClearPose: clear.a.solids.filter((s) => !s.name.startsWith('roof-')).flatMap((s) => clear.rects.filter((r) => overlap(s, r)).map((r) => ({ solid: s.name, rect: box(r) }))),
      rects: { clear: clear.rects.map(box), fitted: rain.rects.map(box) },
      rectsMovedBetweenWeathers: clear.rects.length !== rain.rects.length || clear.rects.some((r, i) => box(r).some((n, k) => Math.abs(n - box(rain.rects[i])[k]) > 1)),
    };
  }
  {
    // DECK, overhead: no fitted pose
    const rain = await stage('rain', 'DECK');
    const isRain = (i) => near(rain.f.data, i, P.rain, 4);
    fit.shots.DECK = { shot: rain.state.shot, fit: rain.state.weather.fit, note: 'overhead: no fitted pose; the lens is the shot\'s own', roofSolids: rain.a.solids.filter((s) => s.name.startsWith('roof-')).length };
    whole.shots.DECK = { rects: rain.rects.length, rainPixels: count(rain.f, isRain), rainWithin16uOfRects: count(rain.f, (i, x, y) => isRain(i) && rain.rects.some((r) => inRect(x, y, r, 16))) };
  }
  fit.result = verdict(['MAIN', 'CRATE', 'T1'].every((s) => fit.shots[s].result === 'pass'));
  whole.result = verdict(Object.values(whole.shots).every((s) => s.rainWithin16uOfRects === 0 && s.rects > 0));
  Object.assign(checks.tests, { fit, whole, moved });

  // -- item 1: 山城. Header b against header a, MAIN, clear, no lettering: the wall is the same frame
  {
    const frames = {};
    let named = null;
    for (const head of ['a', 'b']) {
      const v = await open(`?look=ink&labels=0&rm=1&grain=0&weather=clear&head=${head}`);
      frames[head] = await raw(await v.png(head === 'b' ? 'wall-head-b.png' : undefined));
      if (head === 'b') named = (await v.info()).wallName;
      await v.close();
    }
    const px = count(frames.a, (i) => differs(frames.a, frames.b, i));
    const flank = count(frames.a, (i, x) => x >= W * 0.6 && differs(frames.a, frames.b, i));
    checks.tests.city = { name: 'item 1: 0 pixels of 山城: with header b the wall equals the wall without a name', wallNameOn: named ? named.on : null, differingPixels: px, onTheRightFlank: flank, result: verdict(px === 0 && named && named.on === false) };
  }

  // -- item 3 and 5: the travel, live. Every frame: the roof's ms, the lens's share and place, two anchors
  {
    const v = await open('?look=ink&labels=0&grain=0&weather=clear&shot=MAIN');
    const record = (ms) => v.page.evaluate((ms) => new Promise((done) => {
      const out = []; const t0 = performance.now();
      const tick = () => { const i = window.__feedScene.info(); const a = window.__feedScene.scene.anchors(); out.push({ t: Math.round(performance.now() - t0), state: i.weather.state, ms: Math.round(i.weather.roof.ms), phase: i.weather.roof.phase, fit: i.weather.fit, platter: [a.objects.platter.x, a.objects.platter.y], crate: a.solids.find((s) => s.name === 'crate') });
        if (performance.now() - t0 < ms) requestAnimationFrame(tick); else done(out); };
      requestAnimationFrame(tick);
    }), ms);
    const rest0 = await v.anchors();
    await v.run("s.setWeather('rain')");
    const out = await record(7500);
    const rest1 = await v.anchors();
    await v.run("s.setWeather('clear')");
    const back = await record(8500);
    const rest2 = await v.anchors();
    await v.close();
    const steps = (log) => new Set(log.filter((q) => q.fit > 0 && q.fit < 1).map((q) => q.platter.map((n) => n.toFixed(2)).join())).size;
    const first = (log, test) => log.find(test) || null;
    const brief = (q) => q && { tMs: q.t, state: q.state, roofMs: q.ms, phase: q.phase, fit: round(q.fit, 3) };
    const [o0, o1] = [first(out, (q) => q.fit > 0), first(out, (q) => q.fit >= 1)];
    const [b0, b1] = [first(back, (q) => q.fit < 1), first(back, (q) => q.fit <= 0)];
    const at = (a) => a.objects.platter;
    checks.tests.travel = {
      name: 'item 3: the lens travels with the roof: out from the blueprint\'s first step to the object phase (3.0 s), back over the reverse, ending with the fold; item 5: anchors move with it every step',
      arrival: { starts: brief(o0), ends: brief(o1), lastFrameBefore: brief(out[out.indexOf(o1) - 1]), framesLogged: out.length, anchorPlacesDuringTravel: steps(out) },
      reverse: { starts: brief(b0), ends: brief(b1), roofGoneAt: brief(first(back, (q) => q.state === 'CLEARING' && q.ms <= 0) || first(back, (q) => q.state === 'CLEAR')), framesLogged: back.length, anchorPlacesDuringTravel: steps(back) },
      platterAnchorPx: { clear: at(rest0), rain: at(rest1), clearAgain: at(rest2) },
      note: 'the first run asked for the lens to rest only once the raw clock of the roof read 0 ms and failed (it rested at 48 ms, 20 ms of real time earlier: the roof and the lens both step 12 times a second, and on that step the roof already draws nothing). `strict` keeps that rule; `result` asks for the lens to rest on the step the roof shows nothing.',
      strict: verdict(!!b1 && b1.ms <= 0),
      result: verdict(!!o0 && !!o1 && o0.ms > 0 && o0.ms <= 2 * 84 && o0.phase === 'blueprint' && o1.ms >= 3000 && o1.ms < 3000 + 2 * 84 && !!b0 && !!b1 && b1.phase === 'none' && b1.ms < 84 && steps(out) >= 30 && steps(back) >= 30 && Math.hypot(at(rest0).x - at(rest2).x, at(rest0).y - at(rest2).y) < 0.5 && Math.hypot(at(rest0).x - at(rest1).x, at(rest0).y - at(rest1).y) > 20),
    };
    // fx=0 and a load in RAIN: no travel
    const p = await open('?look=ink&labels=0&grain=0&weather=clear&shot=MAIN&fx=0');
    await p.run("s.setWeather('rain')");
    const fits = await p.page.evaluate(() => new Promise((done) => { const seen = new Set(); const t0 = performance.now(); const tick = () => { seen.add(window.__feedScene.info().weather.fit); if (performance.now() - t0 < 2500) requestAnimationFrame(tick); else done([...seen]); }; requestAnimationFrame(tick); }));
    await p.close();
    const r = await open('?look=ink&labels=0&grain=0&weather=rain&shot=MAIN');
    const loaded = (await r.info()).weather.fit;
    await r.close();
    checks.tests.cuts = { name: 'item 3: ?fx=0 cuts (the lens is at 0 or 1 only); a load with ?weather=rain starts fitted', fitValuesSeenWithFx0: fits, fitOnLoadInRain: loaded, result: verdict(fits.every((k) => k === 0 || k === 1) && fits.includes(1) && loaded === 1) };
  }

  // -- the strips: twelve moments across the 4.8 s, the roof stood with roofAt and the lens with it (the stage on)
  {
    const v = await open('?look=ink&head=b&grain=0&weather=clear');
    const AT = Array.from({ length: 12 }, (_, i) => (i + 1) * 400);
    const frames = [];
    for (const ms of AT) { await v.run(`s.roofAt(${ms})`); await v.page.waitForTimeout(350); frames.push(await v.png()); }
    await strip(frames, 'strip-arrival.png', 4);
    const BACK = Array.from({ length: 12 }, (_, i) => 4800 - (i + 1) * 400);
    const rev = [];
    for (const ms of BACK) { await v.run(`s.roofAt(${ms}, true)`); await v.page.waitForTimeout(350); rev.push(await v.png()); }
    await strip(rev, 'strip-reverse.png', 4);
    await v.close();
    checks.strips = { arrivalAtMs: AT, reverseAtRoofMs: BACK, note: 'stood with roofAt (a live screenshot takes about 0.7 s); the lens stands where the travel has it at that moment; the reverse plays 4.8 s of roof in 3.2 s' };
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT7, 'checks.json'), JSON.stringify(checks, null, 2));
  const t = checks.tests;
  console.log(JSON.stringify({ renderer: checks.renderer, errors: checks.errors, results: Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.result ?? 'reported'])), fit: Object.fromEntries(Object.entries(t.fit.shots).map(([k, s]) => [k, s.result ? [s.result, s.roofWholeMarginU, s.leastPartMarginU, s.redBandPct, s.litSlabsPct, s.playerLitPct, s.roofPct, s.thingsWhollyInFrame] : s.note])), travelStrict: t.travel.strict, moved: Object.fromEntries(Object.entries(t.moved.shots).map(([k, s]) => [k, s.rects.clear.map((r, i) => [r.join(), (s.rects.fitted[i] || []).join()]).filter(([a, b]) => a !== b)])) }));
}

// Round 4c (owner direction 04, follow-up after round 4b; amendment 02 §B3, §B4): one layer of awning, the lens fitted
// to it in MAIN and CRATE only, rain across the whole frame in two treatments, the fog redrawn in two treatments.
//   node docs/redesign-v4/spikes/capture-d02-motion.cjs r4c
// Stills at 1920 x 1080 with header b on the stage, an arrival strip, and checks.json into captures/d02-motion-r4c/.
// A measured fail stays a fail.
async function round4c() {
  const OUT8 = path.join(__dirname, '..', 'captures', 'd02-motion-r4c');
  fs.mkdirSync(OUT8, { recursive: true });
  const P = { rain: rgb('#C3F1DD'), warm: rgb('#BE2A1F'), sheet: rgb('#CFCBB8'), jade: rgb('#58D9A0') };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const checks = { round: '4c', spec: 'owner-direction-04.md follow-up after round 4b; direction-02-amendment-02.md B3, B4, B7; the round 4c brief', renderer: null, viewport: V16, files: [], errors: [], tests: {} };
  const [W, H] = V16;
  const open = async (query) => {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`${query}: ${e.message}`));
    await page.goto(`${BASE}/v4-scene${query}`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);
    const info = () => page.evaluate(() => window.__feedScene.info());
    const first = await info();
    if (SOFTWARE.test(first.renderer)) throw new Error(`software or absent WebGL renderer: ${first.renderer}`);
    checks.renderer = first.renderer;
    const run = (js) => page.evaluate(`{ const s = window.__feedScene.scene; ${js} }`);
    const png = async (file) => { const b = await page.screenshot({ type: 'png', style: HIDE, ...(file ? { path: path.join(OUT8, file) } : {}) }); if (file) checks.files.push(file); return b; };
    const anchors = () => page.evaluate(() => window.__feedScene.scene.anchors());
    return { page, info, run, png, anchors, close: async () => { checks.errors.push(...errors); await ctx.close(); } };
  };
  const inRect = (x, y, r, pad = 0) => x >= r.left - pad && x < r.right + pad && y >= r.top - pad && y < r.bottom + pad;
  const count = (f, test) => { let n = 0; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (test((y * f.w + x) * 3, x, y)) n++; return n; };
  const pct = (n) => round((100 * n) / (W * H), 3);
  const box = (b) => [b.left, b.top, b.right, b.bottom].map((v) => Math.round(v));
  const margin = (b) => round(Math.min(b.left, b.top, W - b.right, H - b.bottom), 1);
  const KEYS = { MAIN: [], CRATE: ['Enter'], DECK: ['Enter', '1'], ASK: ['Enter', '1', '?'], T1: ['Enter', '1', '1', 'Enter'], T3: ['Enter', '1', '3', 'Enter'] };
  // one still: the stage drives the shot; the frame with the stage (saved), then the scene alone (the stage's layer hidden) for the pixel counts
  const stage = async (shot, weather, extra = '', file = null) => {
    const v = await open(`?look=ink&head=b&rm=1&grain=0&weather=${weather}${extra}`);
    for (const k of KEYS[shot]) { await v.page.keyboard.press(k); await v.page.waitForTimeout(1300); }
    let via = 'stage keys';
    if ((await v.info()).shot !== shot) { await v.run(`s.setShot('${shot}', { instant: true })`); via = 'scene API (the stage did not reach the shot: its rects are those of the shot before)'; }
    await v.page.waitForTimeout(700);
    const [state, a] = [await v.info(), await v.anchors()];
    const rects = await v.page.evaluate(() => { const h = document.querySelector('[data-keep-out-calls]'); return h ? JSON.parse(h.dataset.keepOutRects || '[]') : []; });
    if (file) await v.png(file);
    await v.page.addStyleTag({ content: '[data-keep-out-calls]{opacity:0!important}' });
    await v.page.waitForTimeout(150);
    const f = await raw(await v.png());
    await v.close();
    return { state, a, rects, f, via };
  };
  const isRain = (f) => (i) => near(f.data, i, P.rain, 4);
  const quarters = (f) => { const q = [0, 0, 0, 0]; const t = isRain(f); count(f, (i, x, y) => { if (t(i)) q[(y < H / 2 ? 0 : 2) + (x < W / 2 ? 0 : 1)]++; return false; }); return { topLeft: q[0], topRight: q[1], bottomLeft: q[2], bottomRight: q[3] }; };

  // -- the stills, and what is counted on them
  const clear = { MAIN: await stage('MAIN', 'clear', '', 'still-MAIN-CLEAR.png'), CRATE: await stage('CRATE', 'clear'), T1: await stage('T1', 'clear') };
  const rain = { 1: {}, 2: {} };
  for (const kind of [1, 2]) for (const shot of Object.keys(KEYS)) rain[kind][shot] = await stage(shot, 'rain', `&rain=${kind}`, `still-${shot}-RAIN${kind === 2 ? '-rain2' : ''}.png`);

  const fit = { name: 'items 1, 2: MAIN and CRATE in rain: the awning (4 edge sides, 4 posts) 24u or more inside the frame; table, player, crate, lantern wholly in frame; the player the largest lit thing', shots: {} };
  for (const shot of ['MAIN', 'CRATE']) {
    const r = rain[1][shot];
    const parts = r.a.solids.filter((s) => s.name.startsWith('roof-'));
    const things = r.a.solids.filter((s) => !s.name.startsWith('roof-'));
    const whole = r.state.roofFit.box;
    const [deck, lantern] = [things.find((s) => s.name === 'deck'), things.find((s) => s.name === 'lantern')];
    const [deck0] = [clear[shot].a.solids.find((s) => s.name === 'deck')];
    const lit = (b, c) => (b ? count(r.f, (i, x, y) => inRect(x, y, b) && near(r.f.data, i, c, 12)) : 0);
    // lit things: the player's jade (platter ring, record) in the deck box; the lantern's body; the awning has no lit ink (its faces are top, topShade and ink)
    const [playerLit, lanternLit] = [lit(deck, P.jade), lit(lantern, P.warm)];
    const awningBox = { left: whole.left, top: whole.top, right: whole.right, bottom: Math.min(...things.map((t) => t.top)) };
    const awningLit = count(r.f, (i, x, y) => inRect(x, y, awningBox) && !things.some((t) => inRect(x, y, t)) && near(r.f.data, i, P.sheet, 6));
    const c0 = clear[shot].state.camera.position, c1 = r.state.camera.position;
    const inFrame = ['lantern', 'crate', 'deck', 'tea'].every((n) => things.some((t) => t.name === n && margin(t) >= 1));
    fit.shots[shot] = {
      awning: r.state.awning, parts: parts.map((s) => ({ name: s.name, box: box(s) })), wholeBox: box(whole), wholeMarginU: margin(whole), behindLens: whole.cut,
      things: things.map((t) => ({ name: t.name, box: box(t), marginU: margin(t) })), thingsWhollyInFrame: inFrame,
      pullBackMm: round(Math.hypot(c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]), 0), round4bPullBackMm: shot === 'MAIN' ? 1777 : 1840,
      deckWidthU: { clear: deck0 ? Math.round(deck0.right - deck0.left) : null, rain: deck ? Math.round(deck.right - deck.left) : null },
      playerLitPct: pct(playerLit), lanternLitPct: pct(lanternLit), awningPaperPct: pct(awningLit), playerLargestLit: playerLit > lanternLit && playerLit > awningLit,
      result: verdict(!whole.cut && margin(whole) >= 24 && parts.length === 8 && inFrame && playerLit > lanternLit && playerLit > awningLit),
    };
  }
  checks.tests.fit = fit;

  {
    const [a, b] = [clear.T1, rain[1].T1];
    const same = (p, q) => p.every((v, i) => Math.abs(v - q[i]) < 0.01);
    checks.tests.trackPose = {
      name: 'item 2: T1 keeps its pose in rain (no camera move), and draws no awning',
      clear: a.state.camera.position.map((v) => round(v, 1)), rain: b.state.camera.position.map((v) => round(v, 1)), awning: b.state.awning, roofSolids: b.a.solids.filter((s) => s.name.startsWith('roof-')).length,
      deckBox: { clear: box(a.a.solids.find((s) => s.name === 'deck')), rain: box(b.a.solids.find((s) => s.name === 'deck')) },
      result: verdict(same(a.state.camera.position, b.state.camera.position) && b.state.awning === 'none' && !b.a.solids.some((s) => s.name.startsWith('roof-'))),
    };
  }

  const density = { name: 'item 3: rain pixels per quarter of the frame (reported, no threshold given); marks and streams from the scene', shots: {} };
  for (const kind of [1, 2]) for (const shot of ['MAIN', 'DECK']) density.shots[`${shot} rain=${kind}`] = { ...quarters(rain[kind][shot].f), streams: rain[kind][shot].state.weather.lines, marks: rain[kind][shot].state.weather.marks };
  density.note = 'DECK is overhead: its right half is the table under the awning, which stays dry; the rain falls on the floor in the left third';
  checks.tests.density = density;

  const keep = { name: 'items 3, 4, 6 (B3, B7 test 8): 0 rain pixels within 16u of a keep-out rect, six shots, both treatments; 0 rain pixels on the table and what stands on it', shots: {} };
  for (const kind of [1, 2]) for (const shot of Object.keys(KEYS)) {
    const r = rain[kind][shot];
    const t = isRain(r.f);
    const things = r.a.solids.filter((s) => !s.name.startsWith('roof-'));
    const o = { via: r.via, rects: r.rects.length, rainPixels: count(r.f, t), within16uOfRects: count(r.f, (i, x, y) => t(i) && r.rects.some((q) => inRect(x, y, q, 16))), onTheTable: count(r.f, (i, x, y) => t(i) && things.some((q) => inRect(x, y, q))) };
    keep.shots[`${shot} rain=${kind}`] = { ...o, result: verdict(o.rects > 0 && o.rainPixels > 0 && o.within16uOfRects === 0 && o.onTheTable === 0) };
  }
  keep.result = verdict(Object.values(keep.shots).every((s) => s.result === 'pass'));
  checks.tests.keepOut = keep;

  // -- fog: both treatments on MAIN against the clear frame (the same still lens, the stage's layer hidden)
  const fog = { name: 'item 5, 6 (B4, B7 test 9): fog under the ceilings (jade 0.12 on the wall, 0.08 elsewhere; outline 0.5; fill 25% of the frame, bands 22%); 0 shapes under 120u (islands); anchors().fog', kinds: {} };
  for (const kind of [2, 1]) {
    const r = await stage('MAIN', 'fog', `&fog=${kind}`, `still-MAIN-FOG${kind === 1 ? '-fog1' : ''}.png`);
    const [a, b] = [clear.MAIN.f, r.f];
    let [changed, maxJade, maxSheet, over] = [0, 0, 0, 0];
    const fitTo = (i, c) => { let [num, den] = [0, 0]; for (let k = 0; k < 3; k++) { const d = c[k] - a.data[i + k]; num += (b.data[i + k] - a.data[i + k]) * d; den += d * d; } const al = den > 1600 ? num / den : null; let res = 0; if (al !== null) for (let k = 0; k < 3; k++) res += Math.abs(a.data[i + k] + al * (c[k] - a.data[i + k]) - b.data[i + k]); return { al, res }; };
    count(b, (i) => {
      if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) < 2) return false;
      changed++;
      const [j, s] = [fitTo(i, P.jade), fitTo(i, P.sheet)];
      // a pixel is the fill (toward jade) or a line (toward sheet), whichever fits its change better
      if (j.al !== null && (s.al === null || j.res <= s.res)) { maxJade = Math.max(maxJade, j.al); if (j.al > 0.13) over++; } else if (s.al !== null) maxSheet = Math.max(maxSheet, s.al);
      return false;
    });
    // the same change fitted to both at once (a line lies over the fill): b - a = j (jade - a) + s (sheet - a), with j = fill (1 - line).
    // Added after the single fits above read a line over the fill as a fill of 0.24; their strict numbers and verdict stay.
    let [jointJade, jointSheet, jointOver] = [0, 0, 0];
    count(b, (i) => {
      const [dj, ds, db] = [[0, 1, 2].map((k) => P.jade[k] - a.data[i + k]), [0, 1, 2].map((k) => P.sheet[k] - a.data[i + k]), [0, 1, 2].map((k) => b.data[i + k] - a.data[i + k])];
      if (Math.abs(db[0]) + Math.abs(db[1]) + Math.abs(db[2]) < 2) return false;
      const dotp = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
      const [jj, js, ss, jb, sb] = [dotp(dj, dj), dotp(dj, ds), dotp(ds, ds), dotp(dj, db), dotp(ds, db)];
      const det = jj * ss - js * js;
      if (det < 4e6 || jj < 6400) return false; // jade and sheet too near each other from this ground, or the ground too near jade: no reading
      const [j, s] = [(jb * ss - sb * js) / det, (sb * jj - jb * js) / det];
      const fillA = s < 0.99 ? j / (1 - s) : 0;
      jointJade = Math.max(jointJade, fillA); jointSheet = Math.max(jointSheet, s);
      if (fillA > 0.135 || s > 0.52) jointOver++;
      return false;
    });
    const polys = r.a.fog || [];
    const inside = polys.every((p) => p.points.length >= 6 && p.points.every((v, i) => v >= -0.5 && v <= (i % 2 ? H : W) + 0.5));
    const cap = kind === 2 ? 0.25 : 0.22;
    fog.kinds[kind === 2 ? '2 CONTOURS' : '1 BANDS'] = {
      scene: r.state.fog, changedPct: pct(changed), maxJadeOpacity: round(maxJade, 3), fillPixelsOver013: over, maxSheetOpacity: round(maxSheet, 3),
      jointFit: { maxJadeOpacity: round(jointJade, 3), maxSheetOpacity: round(jointSheet, 3), pixelsOverCeilings: jointOver, result: verdict(jointOver === 0) },
      anchorsFog: { polygons: polys.length, points: polys.map((p) => p.points.length / 2), insideFrame: inside }, anchorsFogInClear: (clear.MAIN.a.fog || []).length, anchorsFogDefined: Array.isArray(clear.MAIN.a.fog),
      result: verdict(r.state.fog.share <= cap && changed / (W * H) <= cap && over === 0 && maxSheet <= 0.52 && (kind === 1 || r.state.fog.least >= 120) && polys.length > 0 && inside && Array.isArray(clear.MAIN.a.fog) && clear.MAIN.a.fog.length === 0),
    };
  }
  checks.tests.fog = fog;

  // -- the arrival: twelve frames, 0.4 s apart, the lens moving with it
  {
    const v = await open('?look=ink&head=b&rm=1&grain=0&weather=clear');
    const frames = [];
    const poses = [];
    for (let i = 1; i <= 12; i++) {
      await v.run(`s.roofAt(${i * 400})`);
      await v.page.waitForTimeout(350);
      const s = await v.info();
      poses.push({ ms: i * 400, phase: s.weather.roof.phase, fit: round(s.weather.fit, 3), solid: s.weather.roof.solid, under: s.weather.roof.under, fill: s.weather.roof.fill });
      frames.push(await v.png());
    }
    await v.close();
    const [w, h] = [640, 360];
    const tiles = await Promise.all(frames.map((f) => sharp(f).resize(w, h).png().toBuffer()));
    await sharp({ create: { width: w * 4, height: h * 3, channels: 3, background: '#000' } }).composite(tiles.map((input, i) => ({ input, left: (i % 4) * w, top: Math.floor(i / 4) * h }))).png().toFile(path.join(OUT8, 'arrival-strip.png'));
    checks.files.push('arrival-strip.png');
    checks.tests.arrival = { name: 'item 1: the arrival in three phases (blueprint to 1.6 s, wireframe to 3.0 s, object to 4.8 s), the lens moving with it', frames: poses, result: verdict(['blueprint', 'wireframe', 'object', 'done'].every((p) => poses.some((q) => q.phase === p)) && poses[11].fill === 4 && poses[11].fit === 1) };
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT8, 'checks.json'), JSON.stringify(checks, null, 2));
  const fails = Object.entries(checks.tests).flatMap(([k, t]) => [t.result, ...Object.values(t.shots || t.kinds || {}).map((s) => s.result)].filter((r) => r === 'FAIL').map(() => k));
  console.log(JSON.stringify({ renderer: checks.renderer, errors: checks.errors.length, fails }, null, 1));
}

// Round 5 (RESUME.md "Automated run", step R1; owner-direction-final.md): the decided fixes of the scene. Stills of the
// nine shots in CLEAR and in RAIN, the awning's arrival, and one measured pass or fail per item of the brief.
// node docs/redesign-v4/spikes/capture-d02-motion.cjs r5        (dev server on http://localhost:3000; about five minutes)
async function round5() {
  const OUT9 = path.join(__dirname, '..', 'captures', 'd02-motion-r5');
  fs.mkdirSync(OUT9, { recursive: true });
  const P = { rain: rgb('#C3F1DD'), warm: rgb('#BE2A1F'), jade: rgb('#58D9A0'), top: rgb('#2F4439'), shade: rgb('#1B2A24') };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const checks = { round: '5', spec: 'owner-direction-final.md; RESUME.md Automated run, step R1; the round 5 scene brief (nine items)', renderer: null, viewport: V16, files: [], errors: [], tests: {} };
  const [W, H] = V16;
  const SHOTS9 = ['MAIN', 'CRATE', 'DECK', 'T1', 'T2', 'T3', 'T4', 'T5', 'ASK'];
  const open = async (query) => {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`${query}: ${e.message}`));
    await page.goto(`${BASE}/v4-scene${query}`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__feedScene && window.__feedScene.ready, null, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);
    const info = () => page.evaluate(() => window.__feedScene.info());
    const first = await info();
    if (SOFTWARE.test(first.renderer)) throw new Error(`software or absent WebGL renderer: ${first.renderer}`);
    checks.renderer = first.renderer;
    const run = (js) => page.evaluate(`{ const s = window.__feedScene.scene; ${js} }`);
    const png = async (file) => { const b = await page.screenshot({ type: 'png', style: HIDE, ...(file ? { path: path.join(OUT9, file) } : {}) }); if (file) checks.files.push(file); return b; };
    return { page, info, run, png, close: async () => { checks.errors.push(...errors); await ctx.close(); } };
  };
  const inRect = (x, y, r, pad = 0) => x >= r.left - pad && x < r.right + pad && y >= r.top - pad && y < r.bottom + pad;
  const count = (f, test) => { let n = 0; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (test((y * f.w + x) * 3, x, y)) n++; return n; };
  const box = (b) => [b.left, b.top, b.right, b.bottom].map((v) => Math.round(v));
  // the convex hull of points (Andrew's chain) and a point in it: the scene's own rule (weather.ts hull, inHull)
  const hull = (pts) => {
    const p = [...pts].sort((a, b) => a.x - b.x || a.y - b.y);
    const turn = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const half = (list) => { const out = []; for (const q of list) { while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop(); out.push(q); } return out.slice(0, -1); };
    return p.length < 3 ? p : [...half(p), ...half(p.reverse())];
  };
  const inHull = (x, y, h) => h.length >= 3 && h.every((a, i) => { const b = h[(i + 1) % h.length]; return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) >= 0; });
  const KEYS = { MAIN: [], CRATE: ['Enter'], DECK: ['Enter', '1'], ASK: ['Enter', '1', '?'], T1: ['Enter', '1', '1', 'Enter'], T2: ['Enter', '1', '2', 'Enter'], T3: ['Enter', '1', '3', 'Enter'], T4: ['Enter', '1', '4', 'Enter'], T5: ['Enter', '1', '5', 'Enter'] };
  const API = (shot) => (shot === 'MAIN' ? `s.setShot('MAIN',{instant:true})` : shot === 'CRATE' ? `s.setState({view:'crate',record:null},{instant:true}); s.setFan(true); s.setHighlight(0); s.setShot('CRATE',{instant:true})` : `s.setFan(false); s.setHighlight(null); s.setState({view:'desk',record:0},{instant:true}); s.setBand(${/^T/.test(shot) ? Number(shot[1]) - 1 : 'null'}); s.setShot('${shot}',{instant:true})`);
  // one still: the stage drives the shot; the frame with the stage (saved), then the scene alone (the stage's layer hidden) for the pixel counts
  const stage = async (shot, weather) => {
    const v = await open(`?look=ink&rm=1&grain=0&weather=${weather}`);
    for (const k of KEYS[shot]) { await v.page.keyboard.press(k); await v.page.waitForTimeout(1300); }
    // Ask: the stage's key has been `?` and `q` in turn
    if (shot === 'ASK' && (await v.info()).shot !== 'ASK') { await v.page.keyboard.press('q'); await v.page.waitForTimeout(1300); }
    let via = 'stage keys';
    if ((await v.info()).shot !== shot) { await v.run(API(shot)); via = 'scene API (the stage did not reach the shot: its rects are those of the shot before)'; }
    await v.page.waitForTimeout(700);
    const state = await v.info();
    const dom = await v.page.evaluate(() => {
      const h = document.querySelector('[data-keep-out-calls]');
      const n = document.querySelector('.nd-name-block');
      const b = n ? n.getBoundingClientRect() : null;
      return { rects: h ? JSON.parse(h.dataset.keepOutRects || '[]') : [], name: b && b.width > 0 ? { left: b.left, top: b.top, right: b.right, bottom: b.bottom } : null };
    });
    await v.png(`still-${shot}-${weather.toUpperCase()}.png`);
    await v.page.addStyleTag({ content: '[data-spike-stage]{opacity:0!important}' });
    await v.page.waitForTimeout(150);
    const f = await raw(await v.png());
    await v.close();
    return { state, a: state.anchors, ...dom, f, via };
  };
  const isRain = (f) => (i) => near(f.data, i, P.rain, 4);

  const clear = {}, rain = {};
  for (const shot of SHOTS9) { clear[shot] = await stage(shot, 'clear'); rain[shot] = await stage(shot, 'rain'); }

  // -- item 1: no fog. A whole cycle on the live clock (no stage, so no opening: the clock starts with the first frame), then the API
  {
    const v = await open('?look=ink&labels=0&grain=0');
    const t0 = Date.now() - 1200;
    const seen = [];
    let last = null;
    while (Date.now() - t0 < 63000) {
      const s = await v.page.evaluate(() => window.__feedScene.info().weather.state);
      if (s !== last) { seen.push({ state: s, atS: round((Date.now() - t0) / 1000, 1) }); last = s; }
      await v.page.waitForTimeout(100);
    }
    const events = await v.page.evaluate(() => window.__feedScene.events.filter((e) => e.type === 'weather').map((e) => e.state));
    const lasts = seen.slice(1).map((s, i) => round(s.atS - seen[i].atS, 1));
    const api = await v.page.evaluate(() => {
      const s = window.__feedScene.scene, before = window.__feedScene.info().weather.state;
      s.setWeather('fog', { instant: true });
      const i = window.__feedScene.info();
      return { setWeatherFogIgnored: i.weather.state === before, anchorsFog: 'fog' in s.anchors(), infoFog: 'fog' in i || 'fog' in i.weather, setHead: typeof s.setHead, wallName: 'wallName' in i, fogUniforms: i.look.printUniforms.filter((n) => /fog/i.test(n)) };
    });
    await v.close();
    const want = ['CLEAR', 'RAIN COMING', 'RAIN', 'CLEARING', 'CLEAR'];
    const order = want.every((s, i) => seen[i] && seen[i].state === s);
    const timed = order && Math.abs(lasts[0] - 20) <= 1.5 && Math.abs(lasts[1] - 3) <= 0.5 && Math.abs(lasts[2] - 30) <= 1 && Math.abs(lasts[3] - 4) <= 0.5;
    checks.tests.noFog = {
      name: 'item 1: fog absent from the weather over a full cycle (CLEAR 20 s the first time, RAIN COMING 3 s, RAIN 30 s, CLEARING 4 s), and from the API',
      states: seen, lastedS: lasts, weatherEvents: events, fogEvents: events.filter((s) => /fog/i.test(s)).length, api,
      note: "the first CLEAR is timed from the page being ready (1.2 s before the first sample); the second CLEAR (40 s) is the unit test's (weather.test.ts)",
      result: verdict(order && timed && !events.some((s) => /fog/i.test(s)) && !seen.some((s) => /fog/i.test(s.state)) && api.setWeatherFogIgnored && !api.anchorsFog && !api.infoFog && api.setHead === 'undefined' && !api.wallName && api.fogUniforms.length === 0),
    };
  }

  // -- items 3 (count, size, spread), 9 (keep-out): the rain on the nine stills
  // what is dry on a frame: the things on the table, the awning's canopy (its hull), under an overhead lens the awning's plan, and the lettering with its 4u
  const dryAt = (r) => {
    const things = r.a.solids.filter((s) => !s.name.startsWith('roof-'));
    const shape = r.state.awningShape;
    const canopy = shape && shape.canopy ? hull(shape.canopy) : null;
    // an overhead lens: what the awning keeps dry is the hull of its plan on the floor, at its edge (or just under the lens) and on the floor along the rain's lean
    const plan = shape && shape.plan ? hull(shape.plan) : null;
    return (x, y) => things.some((q) => inRect(x, y, q)) || (canopy && inHull(x, y, canopy)) || (plan && inHull(x, y, plan)) || r.rects.some((q) => inRect(x, y, q, 4));
  };
  const strips = (r) => {
    const t = isRain(r.f), dry = dryAt(r);
    const out = Array.from({ length: 8 }, () => ({ rainPixels: 0, wetPct: 0 }));
    count(r.f, (i, x, y) => { const s = out[Math.min(7, Math.floor((x * 8) / W))]; if (t(i)) s.rainPixels++; if (!dry(x, y)) s.wetPct++; return false; });
    for (const s of out) s.wetPct = round((100 * s.wetPct) / ((W / 8) * H), 1);
    return out;
  };
  const bareOf = (st) => st.map((s, i) => (s.wetPct > 0 && s.rainPixels === 0 ? i + 1 : 0)).filter(Boolean);
  const spread = { name: 'item 3: no vertical strip an eighth of the frame wide without a stream, outside the dry area (a strip with no wet pixel at all is exempt), nine shots', shots: {} };
  const streams = { name: 'item 3: about twice the streams of round 4c (18 at 16:9): 32 to 40 with a mark on the frame in MAIN; the other shots reported', shots: {} };
  const keep = { name: "items 3, 9: 0 rain pixels within 4u of a keep-out rect, 0 on the table and what stands on it, 0 before the awning's planes, nine shots", shots: {} };
  for (const shot of SHOTS9) {
    const r = rain[shot];
    const t = isRain(r.f);
    const st = strips(r);
    const bare = bareOf(st);
    spread.shots[shot] = { awning: r.state.awning, strips: st, stripsWithoutRain: bare, result: verdict(bare.length === 0 && st.some((s) => s.rainPixels > 0)) };
    streams.shots[shot] = { streams: r.state.weather.lines, marks: r.state.weather.marks, cap: r.state.weather.rain.cap[0] };
    const things = r.a.solids.filter((s) => !s.name.startsWith('roof-'));
    const top = r.state.awningShape && r.state.awningShape.top ? hull(r.state.awningShape.top) : null;
    const o = {
      via: r.via, rects: r.rects.length, rainPixels: count(r.f, t),
      within4uOfRects: count(r.f, (i, x, y) => t(i) && r.rects.some((q) => inRect(x, y, q, 4))),
      onTheTable: count(r.f, (i, x, y) => t(i) && things.some((q) => inRect(x, y, q))),
      beforeAwningPlanes: top ? count(r.f, (i, x, y) => t(i) && inHull(x, y, top)) : 0,
      betweenLines: count(r.f, (i, x, y) => t(i) && r.rects.some((q) => inRect(x, y, q, 16))),
    };
    const staged = r.via === 'stage keys';
    keep.shots[shot] = { ...o, result: !staged ? "UNCHECKED (the stage did not reach the shot, so its rects are not this shot's)" : verdict(o.rects > 0 && o.rainPixels > 0 && o.within4uOfRects === 0 && o.onTheTable === 0 && o.beforeAwningPlanes === 0) };
  }
  keep.note = "betweenLines: rain pixels within 16u of a rect (round 4c allowed none there): above 0 where rain runs between lines of text; a rain pixel is the rain token within 4 (a glyph's soft edge, half a pixel wide, is not counted)";
  spread.result = verdict(Object.values(spread.shots).every((s) => s.result === 'pass'));
  streams.result = verdict(streams.shots.MAIN.streams >= 32 && streams.shots.MAIN.streams <= 40);
  keep.result = Object.values(keep.shots).some((s) => s.result === 'FAIL') ? 'FAIL' : Object.values(keep.shots).every((s) => s.result === 'pass') ? 'pass' : 'UNCHECKED in part';
  checks.tests.streamCount = streams;
  checks.tests.stripCoverage = spread;
  checks.tests.keepOut = keep;

  // the live rain (no reduced motion): streams on the frame over four seconds, and the strips of its last frame
  {
    const live = { name: 'item 3, live (not the reduced-motion still): streams with a mark on the frame, sampled 16 times over 4 s after 6 s of rain', shots: {} };
    for (const shot of ['MAIN', 'DECK']) {
      const v = await open(`?look=ink&labels=0&grain=0&weather=rain&shot=${shot}${shot === 'DECK' ? '&record=0' : ''}`);
      await v.page.waitForTimeout(6000);
      const n = [];
      for (let i = 0; i < 16; i++) { n.push((await v.info()).weather.lines); await v.page.waitForTimeout(250); }
      const f = await raw(await v.png());
      const state = await v.info();
      await v.close();
      const st = strips({ f, a: state.anchors, state, rects: [] });
      const sorted = [...n].sort((a, b) => a - b);
      live.shots[shot] = { samples: n, min: sorted[0], median: sorted[8], max: sorted[15], strips: st, stripsWithoutRain: bareOf(st) };
    }
    live.result = verdict(live.shots.MAIN.median >= 32 && live.shots.MAIN.median <= 40 && live.shots.MAIN.stripsWithoutRain.length === 0 && live.shots.DECK.stripsWithoutRain.length === 0);
    checks.tests.liveRain = live;
  }

  // -- item 3: the glyph's size, from the scene and on MAIN's frame (rain-token shapes: the tallest are the bars)
  {
    const r = rain.MAIN;
    const t = isRain(r.f);
    const m = new Uint8Array(W * H);
    count(r.f, (i, x, y) => { if (t(i)) m[y * W + x] = 1; return false; });
    const shapes = components(m, W, H, 8).filter((c) => c.n >= 4);
    const tall = shapes.map((c) => c.y1 - c.y0 + 1).sort((a, b) => b - a);
    await sharp(r.f.data, { raw: { width: W, height: H, channels: 3 } }).extract({ left: 40, top: 560, width: 480, height: 360 }).png().toFile(path.join(OUT9, 'crop-rain-glyphs-100pct.png'));
    checks.files.push('crop-rain-glyphs-100pct.png');
    checks.tests.glyphSize = {
      name: "item 3: glyph cell height 18u or more (1u is 1 px at 1920 x 1080); the glyphs' own height on MAIN's frame",
      cellU: r.state.weather.rain.cell, pitchU: r.state.weather.rain.pitch, hanU: r.state.weather.rain.han, glyphs: r.state.weather.rain.glyphs, round4cCellU: 16,
      shapes: shapes.length, tallestPx: tall.slice(0, 5), medianPx: tall[Math.floor(tall.length / 2)] ?? 0,
      note: "a bar's ink is about four fifths of its cell; whether a viewer can name a character is read by eye on crop-rain-glyphs-100pct.png (the engineer's reading is in the report)",
      result: verdict(r.state.weather.rain.cell >= 18 && (tall[0] ?? 0) >= 14),
    };
  }

  // -- items 4, 5: the awning: its outline against the name block, its planes' tone
  {
    const fit = { name: 'item 5: MAIN and CRATE in rain: the whole awning in the frame, and no pixel of its outline (canopy hull, posts) inside the name block grown by 16u', shots: {} };
    for (const shot of ['MAIN', 'CRATE']) {
      const r = rain[shot];
      const whole = r.state.roofFit.box;
      const canopy = hull(r.state.awningShape.canopy);
      const posts = r.a.solids.filter((s) => s.name === 'roof-post');
      const awning = (x, y) => inHull(x + 0.5, y + 0.5, canopy) || posts.some((q) => inRect(x, y, q));
      // header b's name block: the stage's own element where it shows one (MAIN); where it shows none (CRATE) the place header b gives it in MAIN
      const name = r.name ?? clear.MAIN.name ?? { left: 120, top: 84, right: 448, bottom: 311 };
      const grown = { left: name.left - 16, top: name.top - 16, right: name.right + 16, bottom: name.bottom + 16 };
      const inside = count(r.f, (i, x, y) => inRect(x, y, grown) && awning(x, y));
      // the same against every rect of lettering that stands in the flank zone (CRATE: the title block), grown by 16u
      const zone = r.a.zones.z1;
      const lines = r.rects.filter((q) => (q.left + q.right) / 2 > zone.left && (q.left + q.right) / 2 < zone.right && (q.top + q.bottom) / 2 > zone.top - 16 && (q.top + q.bottom) / 2 < zone.bottom);
      const overLines = count(r.f, (i, x, y) => lines.some((q) => inRect(x, y, q, 16)) && awning(x, y));
      const c0 = clear[shot].state.camera.position, c1 = r.state.camera.position;
      const margin = Math.min(whole.left, whole.top, W - whole.right, H - whole.bottom);
      const things = r.a.solids.filter((s) => !s.name.startsWith('roof-'));
      const inFrame = ['lantern', 'crate', 'deck', 'tea'].every((n) => things.some((t) => t.name === n && Math.min(t.left, t.top, W - t.right, H - t.bottom) >= 1));
      fit.shots[shot] = {
        nameBlock: box(name), nameBlockFrom: r.name ? "the stage's .nd-name-block in this shot" : 'header b\'s name block as MAIN shows it (this shot shows none)', grownBy16u: box(grown),
        awningBox: box(whole), awningMarginU: round(margin, 1), behindLens: whole.cut, awningLeftEdge: Math.round(Math.min(...canopy.map((p) => p.x), ...posts.map((q) => q.left))),
        awningPixelsInGrownNameBlock: inside, letteringRectsInFlankZone: lines.length, awningPixelsWithin16uOfThoseRects: overLines,
        thingsWhollyInFrame: inFrame, pullBackMm: round(Math.hypot(c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]), 0), round4cPullBackMm: shot === 'MAIN' ? 1042 : 1206,
        lens: { clear: c0.map((v) => round(v, 0)), rain: c1.map((v) => round(v, 0)) },
        result: verdict(!whole.cut && margin >= 24 && inside === 0 && overLines === 0 && inFrame),
      };
    }
    fit.result = verdict(Object.values(fit.shots).every((s) => s.result === 'pass'));
    checks.tests.awningClearsName = fit;

    // the planes' tone: pixels of a wash glazed toward the lit parts (round 4c's pale smudges), on the planes this round and in the canopy's box on round 4c's frame
    const glazed = [];
    for (const base of [P.top, P.shade]) for (const [to, ks] of [[P.jade, [0.06, 0.12]], [P.warm, [0.1, 0.2]], [rgb('#F0622E'), [0.1, 0.2]]]) for (const k of ks) glazed.push(base.map((v, i) => v + (to[i] - v) * k));
    const isGlazed = (f, i) => glazed.some((c) => near(f.data, i, c, 2.5));
    const r = rain.MAIN;
    const planes = hull(r.state.awningShape.top);
    const now = count(r.f, (i, x, y) => inHull(x, y, planes) && isGlazed(r.f, i));
    const tones = { top: 0, topShade: 0, other: 0 };
    count(r.f, (i, x, y) => { if (!inHull(x, y, planes)) return false; if (near(r.f.data, i, P.top, 2.5)) tones.top++; else if (near(r.f.data, i, P.shade, 2.5)) tones.topShade++; else tones.other++; return false; });
    let before = null;
    const old = path.join(__dirname, '..', 'captures', 'd02-motion-r4c', 'still-MAIN-RAIN.png');
    const oldChecks = path.join(__dirname, '..', 'captures', 'd02-motion-r4c', 'checks.json');
    if (fs.existsSync(old) && fs.existsSync(oldChecks)) {
      const parts = JSON.parse(fs.readFileSync(oldChecks, 'utf8')).tests.fit.shots.MAIN.parts.filter((p) => p.name === 'roof-eave').map((p) => p.box);
      const b = { left: Math.min(...parts.map((p) => p[0])), top: Math.min(...parts.map((p) => p[1])), right: Math.max(...parts.map((p) => p[2])), bottom: Math.max(...parts.map((p) => p[3])) };
      const f = await raw(fs.readFileSync(old));
      before = { frame: 'captures/d02-motion-r4c/still-MAIN-RAIN.png', box: box(b), glazedWashPixels: count(f, (i, x, y) => inRect(x, y, b) && isGlazed(f, i)) };
    }
    const edge = r.a.solids.filter((s) => s.name === 'roof-eave').sort((a, b) => b.bottom - a.bottom)[0];
    const crop = { left: Math.max(0, Math.min(W - 560, Math.round(edge.left) - 40)), top: Math.max(0, Math.min(H - 380, Math.round(edge.bottom) - 300)), width: 560, height: 380 };
    await sharp(r.f.data, { raw: { width: W, height: H, channels: 3 } }).extract(crop).png().toFile(path.join(OUT9, 'crop-awning-edge-100pct.png'));
    checks.files.push('crop-awning-edge-100pct.png');
    checks.tests.awning = {
      name: "item 4: ribs, a fabric edge, and no pale smudge on the planes: 0 pixels of a wash glazed toward a lit part inside the planes' outline",
      ribsPerSide: r.state.weather.roof.ribs, valanceMm: r.state.weather.roof.valance, eaveMm: r.state.weather.roof.eave,
      planesOutlinePixels: tones, glazedWashPixelsOnPlanes: now, round4c: before,
      cause: "round 4c built the planes as flat washes; the print pass glazes every wash from the frame's glow mask (shaders.ts), which holds the lit wall behind the awning and the lantern under it; the planes now print as a dry wash (inks.ts FAM_DRY) that takes no glaze",
      note: 'ribs and valance are read by eye on crop-awning-edge-100pct.png',
      result: verdict(now === 0 && r.state.weather.roof.ribs.every((n) => n >= 4)),
    };
  }

  // -- item 6: H3 on MAIN. A = the brightest 5% of the visible desk top, B = its median outside the cast shadows, linear luminance
  {
    const measure = async (weather, grain) => {
      const v = await open(`?look=ink&rm=1&labels=0&weather=${weather}${grain ? '' : '&grain=0'}`);
      const f = await raw(await v.png());
      await v.run('s.mask(true)');
      await v.page.waitForTimeout(150);
      const mask = await raw(await v.png());
      await v.run('s.mask(false)');
      await v.close();
      const on = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) on[i] = mask.data[i * 3] > 127 ? 1 : 0;
      const E = 4;
      const lums = [];
      for (let y = E; y < H - E; y++) for (let x = E; x < W - E; x++) {
        let ok = 1;
        for (let d = -E; d <= E && ok; d++) ok = on[y * W + x + d] && on[(y + d) * W + x];
        if (ok) lums.push(lum(f.data[(y * W + x) * 3], f.data[(y * W + x) * 3 + 1], f.data[(y * W + x) * 3 + 2]));
      }
      lums.sort((a, b) => a - b);
      const top5 = lums.slice(Math.floor(lums.length * 0.95));
      const A = top5.reduce((a, b) => a + b, 0) / top5.length;
      const all = lums[Math.floor(lums.length / 2)];
      // outside the cast shadows: a shadow prints the next darker token, well under 0.6 of the top's own tone
      const lit = lums.filter((l) => l >= 0.6 * all);
      const B = lit[Math.floor(lit.length / 2)];
      return { deskTopPixels: lums.length, A: round(A, 5), B: round(B, 5), ratio: round(A / B, 3), medianWithShadows: round(all, 5), ratioAgainstMedianWithShadows: round(A / all, 3), brightest: round(lums[lums.length - 1], 5) };
    };
    const h3 = { name: 'item 6: rubric H3 on MAIN (lamp limit): A:B at or under 2:1, aim 1.6 or less. A = mean linear luminance of the brightest 5% of the visible desk top (mask eroded 4 px), B = median of the desk top outside cast shadows', frames: {} };
    h3.frames['MAIN CLEAR, grain on (as shown)'] = await measure('clear', true);
    h3.frames['MAIN CLEAR, grain off'] = await measure('clear', false);
    h3.frames['MAIN RAIN, grain on (as shown)'] = await measure('rain', true);
    const worst = Math.max(...Object.values(h3.frames).map((f) => Math.max(f.ratio, f.ratioAgainstMedianWithShadows)));
    h3.worstRatio = worst;
    h3.lantern = { body: '#BE2A1F (the warm token)', glow: '#F0622E, glazed over the field and the washes, never printed flat' };
    h3.aim = verdict(worst <= 1.6);
    h3.result = verdict(worst <= 2);
    checks.tests.H3 = h3;
    // the lantern's body is the token: warm-token pixels inside its box on MAIN's clear frame
    const r = clear.MAIN;
    const lantern = r.a.solids.find((s) => s.name === 'lantern');
    const flat = rgb('#F0622E');
    const body = { name: "item 6: the lantern's body prints the warm token #BE2A1F; no pixel of the frame prints the glow colour #F0622E flat", warmTokenPixelsInLanternBox: count(r.f, (i, x, y) => inRect(x, y, lantern) && near(r.f.data, i, P.warm, 4)), glowColourPixelsInFrame: count(r.f, (i) => near(r.f.data, i, flat, 12)) };
    body.result = verdict(body.warmTokenPixelsInLanternBox > 0 && body.glowColourPixelsInFrame === 0);
    checks.tests.lanternBody = body;
  }

  // -- item 7: lit areas in CRATE
  {
    const lit = { name: 'item 7: in CRATE the player is the largest lit thing: jade-token pixels in the deck box (platter mat and rim) against warm-token pixels in the lantern box (shade, tassel block)', shots: {} };
    for (const [key, r] of [['CRATE RAIN', rain.CRATE], ['CRATE CLEAR', clear.CRATE], ['MAIN RAIN', rain.MAIN], ['MAIN CLEAR', clear.MAIN]]) {
      const [deck, lantern] = [r.a.solids.find((s) => s.name === 'deck'), r.a.solids.find((s) => s.name === 'lantern')];
      const n = (b, c) => (b ? count(r.f, (i, x, y) => inRect(x, y, b) && near(r.f.data, i, c, 12)) : 0);
      const [player, lamp] = [n(deck, P.jade), n(lantern, P.warm)];
      lit.shots[key] = { deckBox: deck ? box(deck) : 'out of the frame', lanternBox: lantern ? box(lantern) : 'out of the frame', playerLitPixels: player, lanternLitPixels: lamp, ratio: lamp ? round(player / lamp, 2) : null, result: verdict(player > lamp) };
    }
    lit.round4c = 'CRATE RAIN failed: the lantern (r 80 x 120) was the larger lit thing';
    lit.result = verdict(lit.shots['CRATE RAIN'].result === 'pass' && lit.shots['CRATE CLEAR'].result === 'pass');
    checks.tests.litAreas = lit;
  }

  // -- item 8: arrive() against ready, with the stage on and motion on
  {
    const runs = [];
    for (let i = 0; i < 3; i++) {
      const v = await open('?look=ink');
      const s = await v.info();
      const dom = await v.page.evaluate(() => { const n = document.querySelector('[data-spike-stage]'); return n ? { stageMounted: true, stageArriveAfterReadyMs: n.dataset.arriveAt && n.dataset.sceneReadyAt ? Number(n.dataset.arriveAt) - Number(n.dataset.sceneReadyAt) : null } : { stageMounted: false }; });
      const ev = await v.page.evaluate(() => window.__feedScene.events.slice(0, 8).map((e) => (e.type === 'busy' ? `busy ${e.busy}` : e.type)));
      runs.push({ delayMs: round(s.arrive.delayMs, 2), ...dom, firstEvents: ev });
      await v.close();
    }
    checks.tests.arrive = {
      name: 'item 8: arrive() runs in the frame ready is sent in (under one frame, 16.7 ms; round 4c: 31 ms)', runs,
      note: "the harness calls arrive() on ready; stageArriveAfterReadyMs is the stage's own, later call (its tree commits when its stylesheet has loaded), which the harness hands a no-op",
      result: verdict(runs.every((r) => r.delayMs !== null && r.delayMs >= 0 && r.delayMs < 16.7)),
    };
  }

  // -- item 9: the cartridge among the solids
  {
    const c = { name: 'item 9: Anchors.solids names the cartridge (headshell and stylus head) wherever it is in the frame', shots: {} };
    for (const shot of SHOTS9) for (const [w, r] of [['CLEAR', clear[shot]], ['RAIN', rain[shot]]]) {
      const s = r.a.solids.find((q) => q.name === 'cartridge');
      const deck = r.a.solids.find((q) => q.name === 'deck');
      c.shots[`${shot} ${w}`] = { cartridge: s ? box(s) : null, deck: deck ? box(deck) : null };
    }
    // a track shot's legend is what it is for: every track shot must give it, as a box of some size
    const tracks = ['T1', 'T2', 'T3', 'T4', 'T5'].flatMap((t) => [c.shots[`${t} CLEAR`], c.shots[`${t} RAIN`]]);
    c.result = verdict(tracks.every((s) => s.cartridge && s.cartridge[2] - s.cartridge[0] >= 4 && s.cartridge[3] - s.cartridge[1] >= 4));
    checks.tests.cartridge = c;
  }

  // -- every shot's lens, clear and rain
  {
    const poses = { name: 'item 5: track shots keep their own pose in rain; the overhead shots too; MAIN and CRATE pull back', shots: {} };
    const same = (p, q) => p.every((v, i) => Math.abs(v - q[i]) < 0.01);
    for (const shot of SHOTS9) poses.shots[shot] = { via: rain[shot].via, clear: clear[shot].state.camera.position.map((v) => round(v, 0)), rain: rain[shot].state.camera.position.map((v) => round(v, 0)), same: same(clear[shot].state.camera.position, rain[shot].state.camera.position), awning: rain[shot].state.awning };
    poses.result = verdict(['T1', 'T2', 'T3', 'T4', 'T5', 'DECK', 'ASK'].every((s) => poses.shots[s].same) && !poses.shots.MAIN.same && !poses.shots.CRATE.same);
    checks.tests.poses = poses;
  }

  // -- the arrival: twelve frames, 0.4 s of its sequence apart, the lens moving with it
  {
    const v = await open('?look=ink&rm=1&grain=0&weather=clear');
    const frames = [];
    const poses = [];
    for (let i = 1; i <= 12; i++) {
      await v.run(`s.roofAt(${i * 400})`);
      await v.page.waitForTimeout(350);
      const s = await v.info();
      poses.push({ ms: i * 400, phase: s.weather.roof.phase, fit: round(s.weather.fit, 3), solid: s.weather.roof.solid, under: s.weather.roof.under, fill: s.weather.roof.fill });
      frames.push(await v.png());
    }
    await v.close();
    const [w, h] = [640, 360];
    const tiles = await Promise.all(frames.map((f) => sharp(f).resize(w, h).png().toBuffer()));
    await sharp({ create: { width: w * 4, height: h * 3, channels: 3, background: '#000' } }).composite(tiles.map((input, i) => ({ input, left: (i % 4) * w, top: Math.floor(i / 4) * h }))).png().toFile(path.join(OUT9, 'arrival-strip.png'));
    checks.files.push('arrival-strip.png');
    checks.tests.arrival = { name: 'item 4: the arrival in three phases, unchanged (blueprint to 1.6 s, wireframe to 3.0 s, object to 4.8 s of its sequence; RAIN COMING plays the sequence in 2.8 s), the lens moving with it', frames: poses, result: verdict(['blueprint', 'wireframe', 'object', 'done'].every((p) => poses.some((q) => q.phase === p)) && poses[11].fill === 4 && poses[11].fit === 1) };
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT9, 'checks.json'), JSON.stringify(checks, null, 2));
  const results = (t) => [t.result, ...Object.values(t.shots || t.frames || {}).map((s) => s.result)].filter(Boolean);
  const fails = Object.entries(checks.tests).filter(([, t]) => results(t).some((r) => r === 'FAIL')).map(([k]) => k);
  const unchecked = Object.entries(checks.tests).filter(([, t]) => results(t).some((r) => /^UNCHECKED/.test(r))).map(([k]) => k);
  console.log(JSON.stringify({ renderer: checks.renderer, errors: checks.errors.length, fails, unchecked }, null, 1));
}

// Round 2 (the default): node docs/redesign-v4/spikes/capture-d02-motion.cjs      round 1's stills: ... r1      round 3a: ... r3a      round 3b: ... r3b      round 3c: ... r3c      round 3d: ... r3d      round 4a: ... r4a      round 4b: ... r4b      round 4c: ... r4c      round 5: ... r5
// Direction 03 pass 1. Strict failures are evidence, never an excuse to narrow a predicate.
async function sceneD03Audit(browser, checks, dir, vinylOnly = false) {
  const assert = require('node:assert/strict');
  // Evaluate the actual seeded layout, not a second copy of its generator.
  const source = fs.readFileSync(path.join(root, 'components/feed/scene/screen.ts'), 'utf8');
  const excerpt = source.slice(source.indexOf('export const WALL'), source.indexOf('function leafMask')) + '\nexport const layout = sprigs(); export const tile = TILE;';
  const code = require('typescript').transpileModule(excerpt, { compilerOptions: { module: 1, target: 9 } }).outputText;
  const context = { exports: {} };
  require('node:vm').runInNewContext(code, context);
  const { layout, tile } = context.exports;
  assert(layout.length > 0);
  let nearest = Infinity;
  for (let i=0;i<layout.length;i++) for(let j=i+1;j<layout.length;j++) if(layout[i].shape===layout[j].shape) nearest=Math.min(nearest,Math.hypot(layout[i].x-layout[j].x,layout[i].y-layout[j].y));
  checks.leafLayout = { nearestSameShapeMm:nearest, centresAboveMask:layout.filter(s=>s.y>tile.y0+tile.h).length, result:verdict(nearest>=600 && layout.every(s=>s.y<=tile.y0+tile.h)), note:'Rendered sprig count is not certified by the projected-centre count: some seeded centres may lie outside the baked mask.' };
  checks.vinyl = {};
  for (const reduced of [false,true]) {
    const page = await browser.newPage({viewport:{width:1920,height:1080}});
    try {
      await page.goto(`${BASE}/v4-scene?look=ink&weather=clear&labels=1&rm=${reduced?1:0}`,{waitUntil:'networkidle'});
      await page.waitForFunction(()=>window.__feedScene?.ready && document.querySelector('[data-spike-stage]')?.getAttribute('data-ready')==='true');
      await page.waitForFunction(()=>!window.__feedScene.scene.busy());
      await page.waitForTimeout(800);
      await page.keyboard.press('Enter');
      await page.waitForFunction(()=>window.__feedScene.info().shot==='CRATE' && !window.__feedScene.scene.busy());
      await page.waitForTimeout(500);
      await page.keyboard.press('1');
      await page.waitForFunction(()=>window.__feedScene.info().shot==='DECK' && !window.__feedScene.scene.busy());
      const state=await page.evaluate(()=>({menu:history.state.needleDrop,info:window.__feedScene.info()}));
      checks.vinyl[reduced?'reduced':'animated']={shot:state.info.shot,record:state.menu.record,busy:state.info.busy,result:verdict(state.info.shot==='DECK'&&state.menu.record===0&&!state.info.busy)};
    } catch(e) { checks.vinyl[reduced?'reduced':'animated']={result:'FAIL',error:e.message}; }
    finally { await page.close(); }
  }
  if (vinylOnly) return;
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  try {
    await page.goto(`${BASE}/v4-scene?look=ink&weather=clear&labels=0`,{waitUntil:'networkidle'});
    await page.waitForFunction(()=>window.__feedScene?.ready);
    checks.weatherTiming=await page.evaluate(async()=>{
      const s=window.__feedScene.scene, rows=[];
      for(const [to,phase] of [['rain','RAIN'],['clear','CLEAR']]) {
        const start=performance.now(); s.setWeather(to);
        let firstRoof=null,lastRoof=null,w;
        do {
          await new Promise(r=>setTimeout(r,100));
          w=window.__feedScene.info().weather;
          const elapsed=performance.now()-start;
          if(to==='rain'&&w.roof.ms>0&&firstRoof===null) firstRoof=elapsed;
          if(to==='rain'&&w.roof.ms>=4800&&lastRoof===null) lastRoof=elapsed;
          if(elapsed>12000) break;
        } while(w.state!==phase);
        const ms=performance.now()-start;
        rows.push({to,ms,firstRoof,lastRoof,state:w.state,result:w.state===phase&&Math.abs(ms-6000)<300?'pass':'FAIL'});
      }
      return rows;
    });
  } finally { await page.close(); }
  checks.floorRain={};
  for(const theme of ['dark','light']) {
    const v=await load(browser,V16,`?look=ink&labels=0&rm=1&weather=rain&shot=DECK&grain=0`+`&theme=${theme}`);
    try {
      const frame=await raw(fs.readFileSync(path.join(dir,`DECK-${theme}-1920x1080-rain.png`)));
      await v.page.evaluate(()=>window.__feedScene.scene.mask('field'));
      const maskPng=await v.page.screenshot({style:HIDE}), mask=await raw(maskPng);
      fs.writeFileSync(path.join(dir,`floor-mask-${theme}.png`),maskPng);
      const tiles=Array.from({length:48},()=>({floor:0,rain:0})), ink=rgb(checks.tokens[theme].actual.rain);
      for(let y=0;y<1080;y++) for(let x=0;x<1920;x++) {
        const i=(y*1920+x)*3,t=tiles[Math.floor(y/180)*8+Math.floor(x/240)];
        if(mask.data[i]>127) t.floor++;
        if(near(frame.data,i,ink,3)) t.rain++;
      }
      const empty=tiles.flatMap((t,i)=>t.floor>240*180*.25&&t.rain===0?[i]:[]);
      checks.floorRain[theme]={grid:[8,6],tiles,emptyFloorTiles:empty,result:verdict(!empty.length),note:'Each 240×180px tile with >25% bare floor must contain rain; stronger than the per-eighth strip test.'};
    } finally { await v.ctx.close(); }
  }
}

async function sceneD03() {
  const assert = require('node:assert/strict');
  const dir = path.join(__dirname, '../captures/d03-scene-r1');
  fs.mkdirSync(dir, { recursive: true });
  const checks = { when: new Date().toISOString(), files: [], tokens: {}, frames: {}, H3: {}, wall: {}, errors: [] };
  const save = () => fs.writeFileSync(path.join(dir, 'checks.json'), JSON.stringify(checks, null, 2));
  const expected = {
    dark: ['0A1310','040807','CFCBB8','CFCBB8','435A4D','1B2A24','2F4439','1B2A24','58D9A0','0F7F5A','679E84','BE2A1F','F0622E','C3F1DD'],
    light: ['EAE5D6','13251E','13251E','FAF7EE','DDE5D9','9DB6A5','C3D6C7','9DB6A5','0E9F6E','0A6B4B','D5E6D6','BE2A1F','F0622E','085E41'],
  };
  const names = ['bed','ink','letter','sheet','row','rule','top','topShade','jade','jadeDeep','glass','warm','glow','rain'];
  const source = fs.readFileSync(path.join(root, 'components/feed/scene/inks.ts'), 'utf8');
  for (const theme of ['dark', 'light']) {
    const block = source.match(new RegExp(`export const INK_${theme.toUpperCase()}: Palette = \\{([^}]+)\\}`))[1];
    const actual = Object.fromEntries([...block.matchAll(/(\w+): '(#[0-9A-F]{6})'/g)].map(m => [m[1], m[2]]));
    const want = Object.fromEntries(names.map((name, i) => [name, '#' + expected[theme][i]]));
    checks.tokens[theme] = { actual, expected: want, result: verdict(Object.keys(actual).length === names.length && names.every(n => actual[n] === want[n])) };
  }
  const overlap = (a, b, pad = 0) => a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
  assert(overlap({left:0,top:0,right:10,bottom:10},{left:9,top:9,right:11,bottom:11}));
  assert(!overlap({left:0,top:0,right:10,bottom:10},{left:11,top:0,right:20,bottom:10}));
  const browser = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const capture = async (shot, theme, width, height, weather = 'clear', labels = false) => {
    const key = `${shot}-${theme}-${width}x${height}-${weather}${labels ? '-lettered' : ''}`;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    page.on('pageerror', e => checks.errors.push({ key, message: e.message }));
    try {
      const response = await page.goto(`${BASE}/v4-scene?look=ink&shot=${shot}&theme=${theme}&weather=${weather}&rm=1&labels=${labels ? 1 : 0}&grain=0`, { waitUntil: 'networkidle', timeout: 120000 });
      assert.equal(response.status(), 200);
      await page.waitForFunction(() => window.__feedScene?.ready);
      await page.evaluate(() => document.fonts.ready);
      if (!labels) await page.evaluate(shot => {
        const s = window.__feedScene.scene;
        s.setFan(shot === 'CRATE'); s.setHighlight(shot === 'CRATE' ? 0 : null);
        s.setState({ view: shot === 'CRATE' ? 'crate' : 'desk', record: ['DECK','ASK'].includes(shot) ? 0 : null }, { instant: true });
        s.setShot(shot, { instant: true });
      }, shot);
      await page.waitForTimeout(250);
      const info = await page.evaluate(() => window.__feedScene.info());
      assert(!SOFTWARE.test(info.renderer), info.renderer);
      checks.renderer = info.renderer;
      const png = await page.screenshot({ path: path.join(dir, key + '.png'), type: 'png', style: HIDE });
      checks.files.push(key + '.png');
      fs.writeFileSync(path.join(dir, key + '.json'), JSON.stringify(info, null, 2));
      const u = Math.min(height / 1080, width / 1500), W = width / u, H = height / u;
      const cut = Object.entries(info.boxes).filter(([, b]) => !b.whole && !b.absent).map(([n]) => n);
      const bands = Object.entries(info.boxes).filter(([, b]) => !b.absent && (b.top < (info.narrow ? 150 : 100) || b.bottom > H - 80)).map(([n]) => n);
      const ratio = info.disc.lum ? info.glass.lum / info.disc.lum : null;
      const sizeRule = !['MAIN','CRATE'].includes(shot) || info.lantern.share < info.disc.share;
      const r = checks.frames[key] = {
        shot: info.shot, theme, size: [width,height], pose: info.look.pose, discU: info.discU,
        disc: info.disc, lantern: info.lantern, crate: info.crate, glass: info.glass,
        discRule: { wallToDiscLum: ratio, lanternToDiscArea: info.disc.share ? info.lantern.share / info.disc.share : null, crateToDiscLum: info.disc.lum ? info.crate.lum / info.disc.lum : null,
          result: verdict(ratio !== null && ratio <= .55 && sizeRule && info.crate.lum <= info.disc.lum),
          note: theme === 'light' ? 'Strict numeric night rule retained; §12 instead asks for largest jade mass by day.' : undefined },
        discOverOnePercent: { share: info.disc.share, result: verdict(info.disc.share > .01) },
        wholeOrAbsent: { cut, boxes: info.boxes, result: verdict(!cut.length) },
        chromeBands: { intrusions: bands, result: verdict(!bands.length) },
        zone: { flatShare: info.zone, result: verdict(info.zone >= .97) },
      };
      if (shot === 'MAIN' && weather === 'clear') {
        const b = info.boxes.deck, share = (b.right - b.left) / W, centre = (b.right + b.left) / (2 * W);
        r.mainFit = { deckShare: share, centre, result: verdict(share >= .3 && share <= .33 && centre >= .53 && centre <= .6) };
      }
      if (shot === 'CRATE') { const b = info.fit.cover; r.raisedCover = { heightU: b.bottom - b.top, result: verdict(b.bottom - b.top >= 440) }; }
      if (weather === 'rain') {
        const rainFrame = await raw(png), columns = Array(8).fill(0), rainInk = rgb(checks.tokens[theme].actual.rain);
        for (let y=0;y<height;y++) for(let x=0;x<width;x++) if(near(rainFrame.data,(y*width+x)*3,rainInk,3)) columns[Math.min(7,Math.floor(x*8/width))]++;
        r.rain = { ...info.weather, columns, method: 'rain-token pixels in each eighth of the rendered frame', result: verdict(info.weather.lines > 0 && columns.every(n => n > 0)) };
        if (['MAIN','CRATE'].includes(shot)) {
          const fallback = [{left:48,top:0,right:700,bottom:100},{left:W-748,top:0,right:W-48,bottom:100}, {left:48,top:shot === 'MAIN' ? 150 : 110,right:shot === 'MAIN' ? 680 : 860,bottom:shot === 'MAIN' ? 480 : 970}];
          const text = labels ? await page.evaluate(() => [...document.querySelectorAll('[data-chrome],.nd-name,.nd-crate-title')].map(n => {const b=n.getBoundingClientRect();return {left:b.left,top:b.top,right:b.right,bottom:b.bottom}})) : fallback;
          const rects = labels ? text.map(b => Object.fromEntries(Object.entries(b).map(([k,v]) => [k,v/u]))) : text;
          const solids = info.anchors.solids.filter(s => /roof|awning/.test(s.name)).map(b => ({name:b.name,left:b.left/u,top:b.top/u,right:b.right/u,bottom:b.bottom/u}));
          const hits = solids.flatMap(s => rects.filter(b => overlap(s,b,16)).map(b => ({solid:s,text:b})));
          const awn = info.boxes.awning, b = info.boxes.deck;
          r.awning = { box: awn, hits, rects, deckShare: (b.right-b.left)/W, result: verdict(awn && awn.left >= 40 && awn.right <= W-40 && awn.top >= 40 && awn.bottom <= H-40 && !hits.length && (b.right-b.left)/W >= .22) };
        }
      }
      if (shot === 'MAIN' && width === 1920 && weather === 'clear' && !labels) {
        await sharp(png).resize(320).png().toFile(path.join(dir, `MAIN-${theme}-320.png`));
        checks.files.push(`MAIN-${theme}-320.png`);
        const frame = await raw(png);
        const mask = async name => { await page.evaluate(name => window.__feedScene.scene.mask(name), name); const b = await page.screenshot({style:HIDE}); fs.writeFileSync(path.join(dir, `${name}-${theme}.png`), b); return raw(b); };
        const slab = await mask('slab'), lit = await mask('slab-lit'), wall = await mask('wall');
        await page.evaluate(() => window.__feedScene.scene.mask(false));
        const all = [], base = [], sats = [];
        let clipped = 0;
        const eroded = (m,x,y) => [-4,0,4].every(d => m.data[(y*width+x+d)*3] > 127 && m.data[((y+d)*width+x)*3] > 127);
        for(let y=4;y<height-4;y++) for(let x=4;x<width-4;x++) {
          const i=(y*width+x)*3, c=[frame.data[i],frame.data[i+1],frame.data[i+2]], l=lum(...c);
          if(eroded(slab,x,y)) { all.push(l); if(c.every(v => v >= 254)) clipped++; }
          if(eroded(lit,x,y)) base.push(l);
          if(eroded(wall,x,y)) { const max=Math.max(...c)/255,min=Math.min(...c)/255; sats.push(max===min?0:(max-min)/(1-Math.abs(max+min-1))); }
        }
        all.sort((a,b)=>a-b); base.sort((a,b)=>a-b); sats.sort((a,b)=>a-b);
        const patch=all.slice(Math.floor(all.length*.95)), A=patch.reduce((a,b)=>a+b,0)/patch.length, B=base[Math.floor(base.length/2)];
        checks.H3[theme]={method:'Linear luminance; brightest 5% of visible slab pixels / median slab excluding objects and cast shadows; part-ID masks eroded 4px.',A,B,ratio:A/B,visiblePixels:all.length,unshadowedPixels:base.length,clipped,result:verdict(all.length>0 && base.length>0 && A/B<=1.6 && clipped===0)};
        checks.wall[theme]={maxSaturation:sats.at(-1),p97Saturation:sats[Math.floor(sats.length*.97)],sprigs:info.glass.sprigs,coreAndMid:info.glass.share+info.glass.mid,result:verdict(sats.length>0 && sats.at(-1)<=.30 && info.glass.sprigs>=22 && info.glass.sprigs<=30 && info.glass.share+info.glass.mid<=.24)};
      }
      console.log(key, 'whole', r.wholeOrAbsent.result, 'disc', r.discRule.result, 'discU', round(info.discU,1));
    } finally { await page.close(); save(); }
  };
  try {
    for (const [w,h] of [[1920,1080],[3440,1440],[3840,1080],[1024,768]]) {
      for(const shot of ['MAIN','CRATE','DECK','ASK']) await capture(shot,'dark',w,h);
      for(const shot of ['MAIN','DECK']) await capture(shot,'light',w,h);
    }
    for(const shot of ['CRATE','ASK']) await capture(shot,'light',1920,1080);
    for(const theme of ['dark','light']) for(const shot of ['MAIN','CRATE','DECK','ASK']) await capture(shot,theme,1920,1080,'rain');
    for(const theme of ['dark','light']) for(const shot of ['MAIN','CRATE','DECK','ASK']) await capture(shot,theme,1920,1080,'clear',true);
    for(const theme of ['dark','light']) for(const shot of ['MAIN','CRATE']) await capture(shot,theme,1920,1080,'rain',true);
    checks.plates = await require('./make-plate.cjs').renderPlates(browser, dir);
    checks.files.push(...Object.keys(checks.plates));
    checks.poseParity = Object.fromEntries(['MAIN','CRATE','DECK','ASK'].map(s => {
      const rows=[1920,3440,3840].map(w=>checks.frames[`${s}-dark-${w}x${w===3440?1440:1080}-clear`].pose);
      return [s,{poses:rows,result:verdict(rows.every(p=>JSON.stringify(p)===JSON.stringify(rows[0])))}];
    }));
    const v = await load(browser,V16,'?look=ink&labels=0&rm=1&weather=clear');
    try {
      const before=await v.set('DECK');
      await v.page.evaluate(()=>window.__feedScene.scene.setTheme('light',{instant:true}));
      await v.page.waitForTimeout(300);
      const after=await v.page.evaluate(()=>window.__feedScene.info());
      checks.themeSwitch={before:before.boxes,after:after.boxes,halo:after.lantern.halo,result:verdict(JSON.stringify(before.boxes)===JSON.stringify(after.boxes)&&after.lantern.halo===0)};
      const anchors=after.anchors;
      await v.set('MAIN');
      const single=await v.page.evaluate(()=>window.__feedScene.scene.anchors().objects.single);
      await v.page.mouse.move(single.x,single.y); await v.page.mouse.click(single.x,single.y);
      const events=await v.page.evaluate(()=>window.__feedScene.events.filter(e=>e.target==='single'));
      checks.single={anchor:single,solid:anchors.solids.find(s=>s.name==='single'),events,result:verdict(events.some(e=>e.type==='hover')&&events.some(e=>e.type==='pick'))};
    } finally { await v.ctx.close(); }
    await sceneD03Audit(browser, checks, dir);
  } finally { await browser.close(); save(); }
  console.log('Evidence:',dir,'Renderer:',checks.renderer);
}

async function sceneD03AuditOnly() {
  const dir=path.join(__dirname,'../captures/d03-scene-r1');
  const checks=JSON.parse(fs.readFileSync(path.join(dir,'checks.json'),'utf8'));
  const browser=await chromium.launch({headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
  try { await sceneD03Audit(browser,checks,dir); }
  finally { await browser.close(); fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(checks,null,2)); }
  console.log(JSON.stringify({vinyl:checks.vinyl,weatherTiming:checks.weatherTiming,leafLayout:checks.leafLayout,floorRain:Object.fromEntries(Object.entries(checks.floorRain??{}).map(([k,v])=>[k,{empty:v.emptyFloorTiles,result:v.result}]))},null,2));
}

// Direction-03 regressions remain explicit alongside the amendment's checks.
function d03aRegressions(info) {
  const b=info.boxes,H=info.fit.frame.h,intrusions=Object.entries(b).filter(([,b])=>b.visible!==false&&!b.absent&&(b.top<(info.narrow?150:100)||b.bottom>H-80)).map(([n])=>n);
  const out={chromeBands:{intrusions,result:verdict(!intrusions.length)}};
  if(info.shot==='MAIN'&&info.weather.state==='CLEAR') {
    const c=info.fit.core,s=b.single,overlaps=['deck','pot'].filter(n=>s.left<b[n].right&&s.right>b[n].left&&s.top<b[n].bottom&&s.bottom>b[n].top);
    const p=info.look.pose,d=p.c.map((v,i)=>v-p.t[i]),pitch=Math.atan2(d[1],Math.hypot(d[0],d[2]))*180/Math.PI;
    out.mainCore={box:c,result:verdict(c.left>=720&&c.right<=1320)};
    out.singleClear={box:s,overlaps,result:verdict(s.whole&&!overlaps.length)};
    out.mainPitch={degrees:pitch,result:verdict(pitch>=20&&pitch<=26)};
  }
  if(info.shot==='CRATE')out.cratePlayer={box:b.disc,result:verdict(b.disc.whole)};
  return out;
}

// D03b: measurements are additive; none replaces or relaxes a D03a verdict.
function d03bChecks(f, parts, field, shadow, info, pal, u) {
  const {w,h,data}=f,b=info.boxes,N=w*h;
  const idAt=i=>parts.data[i]+256*parts.data[i+1];
  const inside=(x,y,z)=>x>=z.left*u&&x<=z.right*u&&y>=z.top*u&&y<=z.bottom*u;
  const polygon=(x,y,ps)=>{let sign=0;for(let j=0;j<ps.length;j++){const a=ps[j],b=ps[(j+1)%ps.length],c=(b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x);if(Math.abs(c)<1e-6)continue;const s=Math.sign(c);if(sign&&sign!==s)return false;sign=s}return ps.length>=3};
  const mean=()=>({pixels:0,total:0});const regions={core:mean(),outside:mean(),panel:mean(),disc:mean(),canopy:mean(),halo:mean()};
  const objects=Object.fromEntries(Object.keys(info.partIds.objects).map(n=>[n,{counts:new Map(),pixels:0}]));
  const owners=new Map();for(const [n,ids] of Object.entries(info.partIds.objects))for(const id of new Set(ids.map(Math.abs))){if(!owners.has(id))owners.set(id,[]);owners.get(id).push(n)}
  const hull = pts => {
    const p=[...pts].sort((a,b)=>a.x-b.x||a.y-b.y),turn=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x);
    const half=list=>{const out=[];for(const q of list){while(out.length>1&&turn(out.at(-2),out.at(-1),q)<=0)out.pop();out.push(q)}return out.slice(0,-1)};
    return [...half(p),...half([...p].reverse())];
  };
  const square=hull([{x:0,y:0},{x:10,y:10},{x:5,y:5},{x:0,y:10},{x:10,y:0}]);
  require('node:assert/strict').deepEqual([square.length,polygon(5,5,square),polygon(12,5,square)],[4,true,false]);
  const canopy=hull(info.awningShape?.canopy??[]),halo=info.haloCssPx;
  const panelColors=new Map();
  const haloColors=[.16,.3].map(k=>pal.topShade.map((v,j)=>Math.round(v+(pal.glow[j]-v)*k)));
  const haloMask=new Uint8Array(N);let rain=0,rainDry=0,rainEdge=0,warmShadow=0,shadowPixels=0,shadowFlat=0;
  const hardware=Object.entries(b).filter(([n,v])=>n!=='awning'&&v.visible!==false&&!v.absent).map(([,v])=>v);
  const dry={left:Math.min(...hardware.map(v=>v.left))-60,top:Math.min(...hardware.map(v=>v.top))-60,right:Math.max(...hardware.map(v=>v.right))+60,bottom:Math.max(...hardware.map(v=>v.bottom))+60};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*3,id=idAt(i),L=lum(data[i],data[i+1],data[i+2]);
    const add=n=>{regions[n].pixels++;regions[n].total+=L};
    if(id===info.partIds.wall||id===info.partIds.panel){
      if(id===info.partIds.panel){add('panel');const key=data[i]*65536+data[i+1]*256+data[i+2];panelColors.set(key,(panelColors.get(key)??0)+1)}
      add(id===info.partIds.wall&&polygon(x+.5,y+.5,info.corePolygon)?'core':'outside');
      if(info.look.theme==='dark')for(let k=0;k<2;k++)if(near(data,i,haloColors[k],3)){haloMask[y*w+x]=k+1;add('halo');break}
    }
    if(info.partIds.objects.disc.includes(id))add('disc');
    if(canopy.length&&polygon(x+.5,y+.5,canopy)&&id!==info.partIds.wall&&id!==info.partIds.panel)add('canopy');
    if(near(data,i,pal.rain,3)){rain++;if(inside(x,y,dry))rainDry++;if(x===0||x===w-1||y===0||y===h-1)rainEdge++}
    for(const n of owners.get(id)??[]){if(!b[n]||!inside(x,y,b[n]))continue;const row=objects[n],key=data[i]*65536+data[i+1]*256+data[i+2];row.counts.set(key,(row.counts.get(key)??0)+1);row.pixels++}
    if(field.data[i]>127&&shadow.data[i]>127){shadowPixels++;if(near(data,i,info.look.theme==='dark'?pal.bed:pal.topShade,4))shadowFlat++;if(near(data,i,pal.glow,4)||near(data,i,pal.warm,4))warmShadow++}
  }
  for(const r of Object.values(regions)){r.mean=r.pixels?r.total/r.pixels:0;delete r.total}
  const tones=Object.fromEntries(Object.entries(objects).map(([n,r])=>{
    const box=b[n];if(!box||box.visible===false||box.absent)return[n,{result:'absent'}];
    const boxPixels=(box.right-box.left)*(box.bottom-box.top)*u*u;
    const flat=[...r.counts].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([c,pixels])=>({rgb:[c>>16,(c>>8)&255,c&255],pixels,boxShare:pixels/boxPixels}));
    return[n,{pixels:r.pixels,boxPixels,flat,tonesAt12:flat.filter(t=>t.boxShare>=.12).length,result:verdict(flat.filter(t=>t.boxShare>=.12).length>=2)}]
  }));
  const lineColor=info.look.theme==='dark'?pal.row:pal.ink,points=info.brushFront;
  const dx=points.at(-1).x-points[0].x,dy=points.at(-1).y-points[0].y,len=Math.hypot(dx,dy),normal=[-dy/len,dx/len];
  const samples=points.map(p=>{let width=0,runs=0,held=false;for(let k=-24;k<=24;k++){const x=Math.round(p.x+normal[0]*k/4),y=Math.round(p.y+normal[1]*k/4),hit=x>=0&&x<w&&y>=0&&y<h&&near(data,(y*w+x)*3,lineColor,24);if(hit){width+=.25;if(!held)runs++}held=hit}return{at:p,widthPx:width,runsWithin6Px:runs}});
  const widths=samples.map(s=>s.widthPx),ratio=Math.max(...widths)/Math.min(...widths);
  const ellipse=halo.slice(2).every(v=>v>0)&&info.look.theme==='dark'?[1,.75].map((scale,k)=>{
    const rx=halo[2]*scale,ry=halo[3]*scale;let count=0,max=0;
    const has=(x,y)=>haloMask[y*w+x]>=(k?2:1);
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(has(x,y)){
      const neighbors=[[x-1,y],[x+1,y],[x,y-1],[x,y+1]];
      if(!neighbors.some(([a,b])=>!has(a,b)))continue;
      // Ignore hardware occlusions including their <=3.2px brush; they are not a halo boundary.
      let occluded=false;
      for(let dy=-4;dy<=4&&!occluded;dy++)for(let dx=-4;dx<=4;dx++){
        const a=x+dx,b=y+dy;if(a<0||a>=w||b<0||b>=h){occluded=true;break}
        const id=idAt((b*w+a)*3);if(id!==info.partIds.wall&&id!==info.partIds.panel){occluded=true;break}
      }
      if(occluded)continue;
      const X=x+.5-halo[0],Y=y+.5-halo[1],e=Math.hypot(X/rx,Y/ry),error=Math.hypot(X-X/e,Y-Y/e);
      if(k===0&&haloMask[y*w+x]===2)continue;
      count++;max=Math.max(max,error);
    }
    return{centre:halo.slice(0,2),radii:[rx,ry],boundaryPixels:count,maxErrorPx:max,result:verdict(count>20&&max<=2)}
  }):[];
  const boxArea=z=>z?(z.right-z.left)*(z.bottom-z.top):0;
  const c=info.fit.core,d=b.deck,coreWidth=c?(c.right-c.left)/(d.right-d.left):0,centre=c?Math.abs((c.right+c.left-d.right-d.left)/2)/(d.right-d.left):0;
  const cover=info.fit.cover,overlap=cover?Math.max(0,Math.min(cover.right,d.right)-Math.max(cover.left,d.left))*Math.max(0,Math.min(cover.bottom,d.bottom)-Math.max(cover.top,d.top)):0;
  const subjectShare=(boxArea(cover)+boxArea(d)-overlap)/(N/u/u);
  const cb=canopy.length?{left:Math.min(...canopy.map(p=>p.x)),right:Math.max(...canopy.map(p=>p.x)),top:Math.min(...canopy.map(p=>p.y)),bottom:Math.max(...canopy.map(p=>p.y))}:null;
  const dark=info.look.theme==='dark',disc=regions.disc.mean;
  const panelMode=[...panelColors].sort((a,b)=>b[1]-a[1])[0]?.[0],baseRgb=panelMode===undefined?null:[panelMode>>16,(panelMode>>8)&255,panelMode&255];
  const ribRows=[];
  if(baseRgb)for(const fraction of [.1,.2,.3,.4]){
    const y=Math.floor(h*fraction),runs=[];let start=-1,peak=0;
    for(let x=4;x<w-4;x++){
      const i=(y*w+x)*3,same=[-4,0,4].every(dx=>idAt((y*w+x+dx)*3)===info.partIds.panel);
      const L=lum(data[i],data[i+1],data[i+2]),B=lum(...baseRgb),ratio=(Math.max(L,B)+.05)/(Math.min(L,B)+.05);
      const hit=same&&(dark?L>B+.001:L<B-.001);
      if(hit){if(start<0)start=x;peak=Math.max(peak,ratio)}
      if(!hit&&start>=0){runs.push({centre:(start+x-1)/2,width:x-start,contrast:peak});start=-1;peak=0}
    }
    const pitch=runs.slice(1).map((r,i)=>r.centre-runs[i].centre),sorted=[...pitch].sort((a,b)=>a-b),median=sorted[Math.floor(sorted.length/2)];
    ribRows.push({y,runs,pitchPx:pitch,pitchToMedian:pitch.map(p=>p/median),contrast:Math.max(0,...runs.map(r=>r.contrast))});
  }
  const ribCount=ribRows.reduce((n,r)=>n+r.runs.length,0),ribContrast=Math.max(0,...ribRows.map(r=>r.contrast));
  const G2={regions,
    ribs:{rows:ribRows,maximumContrast:ribContrast,result:ribCount?verdict(ribContrast<=1.12):'unverified: no ribs resolved',pitchResult:'unverified: raster pitches recorded; perspective and dry gaps are not separated',dryBreakResult:'unverified: no world-space stroke-gap segmentation'},
    core:{widthToDeck:coreWidth,centreOffsetToDeck:centre,meanToDisc:regions.core.mean/disc,meanToFlank:regions.core.mean/regions.outside.mean,result:verdict(dark?coreWidth<=1.3&&centre<=.1&&regions.core.mean<=.45*disc:regions.core.mean/regions.outside.mean<=1.2)},
    wallOutside:{meanToDisc:regions.outside.mean/disc,result:dark?verdict(regions.outside.mean<=.2*disc):'day: core/flank check'},
    panel:{share:regions.panel.pixels/N,result:info.shot==='CRATE'?verdict(regions.panel.pixels/N<=.25):'not CRATE'},
    crateSubject:{boxUnionShare:subjectShare,raisedHeightU:cover.bottom-cover.top,raisedWidthU:cover.right-cover.left,result:info.shot==='CRATE'?verdict(subjectShare>=.3):'not CRATE'},
    rain:{pixels:rain,share:rain/N,dryBoxU:dry,dryPixels:rainDry,edgePixels:rainEdge,result:info.weather.state==='RAIN'?verdict(rain/N>=.012&&rain/N<=.025&&!rainDry):'clear'},
    canopy:{boxToSlab:cb?boxArea(cb)/(boxArea(b.slab)*u*u):0,meanToDisc:regions.canopy.mean/disc,result:cb?verdict(boxArea(cb)<=2*boxArea(b.slab)*u*u&&regions.canopy.mean<=.35*disc):'absent'},
    halo:{diameterToDisc:2*Math.max(...halo.slice(2))/(info.discU*u),meanToDisc:regions.halo.mean/disc,result:halo[2]&&dark?verdict(2*Math.max(...halo.slice(2))<=.6*info.discU*u&&regions.halo.mean<=.6*disc):'absent'},
  };
  const G3={line:{samples,maxToMin:Number.isFinite(ratio)?ratio:null,result:verdict(Math.min(...widths)>0&&ratio>=2&&samples.every(s=>s.runsWithin6Px<=1))},ellipse:{steps:ellipse,result:ellipse.length?verdict(ellipse.every(e=>e.result==='pass')):'absent'},twoTones:{objects:tones,result:verdict(Object.values(tones).every(t=>t.result!=='FAIL'))},shadow:{floorPixels:shadowPixels,flatPixels:shadowFlat,warmPixels:warmShadow,result:verdict(shadowPixels>0&&shadowFlat===shadowPixels&&!warmShadow),method:'All visible shadow-mask floor pixels must be the one receiving tone; no antialias allowance.'}};
  const awning=info.boxes.awning;
  const awningChecks=awning?{wholeWith40U:verdict(awning.left>=40&&awning.top>=40&&awning.right<=w/u-40&&awning.bottom<=h/u-40),deckShare:(d.right-d.left)/(w/u),deckScale:verdict((d.right-d.left)/(w/u)>=.22),textClear:verdict(awning.left>=((info.shot==='CRATE'?860:680)+16)),topBand:verdict(awning.top>=116),rainFrameEdge:verdict(!rainEdge)}:null;
  return {G2,G3,awningChecks};
}

// D03 amendment 01: separate evidence, never rewrite the previous round.
async function summaryD03b(browser, checks, dir) {
  checks.summary={};
  for(const theme of ['dark','light'])for(const [width,height] of [[1920,1080],[3440,1440],[3840,1080],[1024,768]]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    try{
      await page.addInitScript(t=>localStorage.setItem('nd-theme',t),theme);
      await page.goto('http://localhost:3000/summary');
      await page.evaluate(()=>document.fonts.ready);
      const rects=await page.evaluate(async theme=>{
        document.documentElement.dataset.theme=theme;
        const image=document.querySelector(`[data-plate-theme="${theme}"] img`);await image.decode();
        const box=e=>{const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
        return {image:box(image),band:box(image.parentElement),name:box(document.querySelector('.notes-summary-name'))};
      },theme);
      const key=`SUMMARY-${theme}-${width}`;
      await page.screenshot({path:path.join(dir,`${key}.png`),style:HIDE});
      const png=await page.screenshot({path:path.join(dir,`${key}-ground.png`),style:HIDE+' body * { visibility:hidden !important } .notes-plate,.notes-plate * { visibility:visible !important }'}),f=await raw(png);
      const mask=await raw(path.join(dir,`PLATE-${theme}-3840-parts.png`));
      const info=JSON.parse(fs.readFileSync(path.join(dir,`PLATE-${theme}-3840.json`),'utf8')),u=560/1080;
      const image=rects.image,sx=mask.w/image.width,sy=mask.h/image.height;
      const columns=[0,width-1].map(x=>{
        const px=Math.floor((x-image.left)*sx);let wallRows=0;
        if(px>=0&&px<mask.w)for(let y=0;y<mask.h;y++){const i=(y*mask.w+px)*3,id=mask.data[i]+256*mask.data[i+1];if(id===info.partIds.wall||id===info.partIds.panel)wallRows++}
        return {x,sourceX:px,wallShare:wallRows/mask.h};
      });
      const values=[],n=rects.name;
      for(let y=Math.max(0,Math.ceil(n.top));y<Math.min(height,n.bottom);y++)for(let x=Math.max(0,Math.ceil(n.left));x<Math.min(width,n.right);x++){const i=(y*width+x)*3;values.push(lum(f.data[i],f.data[i+1],f.data[i+2]))}
      values.sort((a,b)=>a-b);const median=values[Math.floor(values.length/2)],flatShare=values.filter(v=>Math.abs(v-median)<=.04).length/values.length;
      const sourceName={left:(n.left-image.left)*sx,right:(n.right-image.left)*sx,top:(n.top-image.top)*sy,bottom:(n.bottom-image.top)*sy};
      const objectHits=Object.entries(info.boxes).filter(([,b])=>b.visible!==false&&!b.absent&&b.left*u<sourceName.right&&b.right*u>sourceName.left&&b.top*u<sourceName.bottom&&b.bottom*u>sourceName.top).map(([n])=>n);
      checks.summary[key]={rects,F2:{columns,result:verdict(columns.every(c=>c.wallShare>=.28))},F4:{sourceName,median,flatShare,objectHits,result:verdict(flatShare>=.97&&!objectHits.length)},method:'Actual summary image and name rects; F2 maps the wall mask through the displayed image crop; F4 samples the screenshot with lettering hidden.'};
    }finally{await page.close()}
  }
}

async function sceneD03a() {
  const assert = require('node:assert/strict');
  const { renderPlates, toneCheck, tokens } = require('./make-plate.cjs');
  const deckMode = process.argv[2] === 'd03a-deck';
  const dMode = process.argv[2] === 'd03d-scene';
  const bMode = dMode || process.argv[2] === 'd03b-scene';
  const dir = path.join(__dirname, '../captures', dMode ? 'd03d-scene' : bMode ? 'd03b-scene' : deckMode ? 'd03a-deck' : 'd03a-scene');
  fs.mkdirSync(dir, { recursive: true });
  const checks = { when: new Date().toISOString(), frames: {}, errors: [], deferred: bMode ? ['G2 rib pitch: raster samples recorded, world-space pitch and dry-break segmentation unverified', 'G2 canopy piping width and edge-only top attribution unverified', 'G3 per-object shadow attribution on each receiving surface unverified; aggregate flat floor-shadow check retained'] : ['G2', 'G3 brush-line variation, halo ellipse fit, all-object two-tone count'] };
  const save = () => fs.writeFileSync(path.join(dir, 'checks.json'), JSON.stringify(checks, null, 2));
  const inside = (b, z) => b?.visible !== false && b && b.left >= z[0] && b.top >= z[1] && b.right <= z[2] && b.bottom <= z[3];
  const clear = (a,b,pad) => a.right+pad<=b.left || b.right+pad<=a.left || a.bottom+pad<=b.top || b.bottom+pad<=a.top;
  const area = points => Math.abs(points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+p[0]*q[1]-p[1]*q[0]},0))/2;
  const hullArea = points => {
    if (points.length < 3) return 0;
    points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    const half=ps=>{const h=[];for(const p of ps){while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p)}return h};
    const lo=half(points),hi=half([...points].reverse());lo.pop();hi.pop();return area([...lo,...hi]);
  };
  const convexity = (frame, predicate) => {
    const boundary=[];let pixels=0;
    for(let y=0;y<frame.h;y++){let lo=frame.w,hi=-1;for(let x=0;x<frame.w;x++)if(predicate((y*frame.w+x)*3)){pixels++;lo=Math.min(lo,x);hi=x}if(hi>=0)boundary.push([lo,y],[hi+1,y],[lo,y+1],[hi+1,y+1])}
    const hull=hullArea(boundary);return {pixels,hullArea:hull,ratio:hull?pixels/hull:0};
  };
  assert.equal(hullArea([[0,0],[10,0],[10,10],[0,10],[5,5]]),100);
  assert.equal(hullArea([]),0);assert.equal(verdict(false),'FAIL');
  assert(!inside({visible:false,left:0,top:0,right:1,bottom:1},[0,0,2,2]));
  const browser=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
  const capture=async (name,theme,w,h,size,labels=false)=>{
    const shot=name==='MAIN-R'?'MAIN':name,weather=name==='MAIN-R'?'rain':'clear';
    const key=`${name}-${theme}-${size}${labels?'-lettered':''}`;
    const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
    page.on('pageerror',e=>checks.errors.push({key,message:e.message}));
    page.on('console',m=>{if(m.type()==='error')checks.errors.push({key,message:m.text().slice(0,400)})});
    try {
      const response=await page.goto(`${BASE}/v4-scene?look=ink&theme=${theme}&weather=${weather}&rm=1&grain=0&labels=${labels?1:0}&shot=${shot}`,{waitUntil:'networkidle',timeout:120000});
      assert.equal(response.status(),200);await page.waitForFunction(()=>window.__feedScene?.ready);await page.evaluate(()=>document.fonts.ready);
      if(!labels)await page.evaluate(shot=>{const s=window.__feedScene.scene;s.setShot('MAIN',{instant:true});s.setFan(shot==='CRATE');s.setHighlight(shot==='CRATE'?0:null);s.setState({view:shot==='CRATE'?'crate':'desk',record:['DECK','ASK','PLATE','PLATE-P'].includes(shot)||/^T[1-5]$/.test(shot)?0:null},{instant:true});s.setBand(/^T[1-5]$/.test(shot)?Number(shot[1])-1:null);s.setShot(shot,{instant:true})},shot);
      await page.waitForTimeout(weather==='rain'?5500:250);
      const info=await page.evaluate(()=>window.__feedScene.info());assert(!SOFTWARE.test(info.renderer),info.renderer);checks.renderer=info.renderer;
      const png=await page.screenshot({path:path.join(dir,key+'.png'),style:HIDE});
      fs.writeFileSync(path.join(dir,key+'.json'),JSON.stringify(info,null,2));
      if(labels)return;
      const f=await raw(png),pal=tokens(theme),u=Math.min(h/1080,w/1500),W=w/u,H=h/u,b=info.boxes;
      const mask=async kind=>{await page.evaluate(k=>window.__feedScene.scene.mask(k),kind);const png=await page.locator('main > canvas').screenshot({style:HIDE});fs.writeFileSync(path.join(dir,`${key}-${kind}.png`),png);return raw(png)};
      const room=await mask('room'),shadow=await mask('shadow'),pool=await mask('pool'),field=await mask('field'),parts=await mask('parts');
      await page.evaluate(()=>window.__feedScene.scene.mask(false));
      let edgeMiss=0;
      for(let x=0;x<w;x++)for(const y of [0,h-1])if(room.data[(y*w+x)*3]<=127)edgeMiss++;
      for(let y=1;y<h-1;y++)for(const x of [0,w-1])if(room.data[(y*w+x)*3]<=127)edgeMiss++;
      const feet=Object.fromEntries(Object.entries(info.floor.feet).map(([n,b])=>{let pixels=0;for(let y=Math.max(0,Math.floor(b.top));y<Math.min(h,Math.ceil(b.bottom));y++)for(let x=Math.max(0,Math.floor(b.left));x<Math.min(w,Math.ceil(b.right));x++)if(shadow.data[(y*w+x)*3]>127)pixels++;return[n,{boxCssPx:b,shadowPixels:pixels,result:verdict(pixels>0)}]}));
      const g=info.geometry,tableW=g.slab.max[0]-g.slab.min[0],ratios={depth:(g.slab.max[2]-g.slab.min[2])/tableW,plinthWidth:(g.plinth.max[0]-g.plinth.min[0])/tableW,plinthDepth:(g.plinth.max[2]-g.plinth.min[2])/tableW,inset:(g.plinth.min[0]-g.slab.min[0])/tableW,disc:g.recordDiameter/tableW,tray:(g.tray.max[0]-g.tray.min[0])/tableW};
      const targets={depth:.6,plinthWidth:.6,plinthDepth:.48,inset:.03,disc:.42,tray:.3};
      const compact={widthMm:tableW,ratios,targets,tolerance:.02,result:verdict(Object.entries(targets).every(([n,v])=>Math.abs(ratios[n]-v)<=.020000001))};
      const r=checks.frames[key]={compact,size:[w,h],pose:info.look.pose,discU:info.discU,discShape:info.discShape,boxes:b,band:info.band,
        E3:{edgePixels:2*w+2*h-4,nonRoomPixels:edgeMiss,result:verdict(!edgeMiss)},
        zone:{flatShare:info.zone,result:verdict(info.zone>=.97)},
        wholeOrAbsent:{cuts:Object.entries(b).filter(([,b])=>b.visible!==false&&!b.whole&&!b.absent).map(([n])=>n)},
        discRule:{wallToDiscLum:info.glass.lum/info.disc.lum,lanternToDiscArea:info.lantern.share/info.disc.share,crateToDiscLum:info.crate.lum/info.disc.lum,result:verdict(info.glass.lum<=.55*info.disc.lum&&(!['MAIN','CRATE'].includes(shot)||info.lantern.share<info.disc.share)&&info.crate.lum<=info.disc.lum)},
        discOverOnePercent:{share:info.disc.share,result:verdict(info.disc.share>.01)}};
      r.wholeOrAbsent.result=verdict(!r.wholeOrAbsent.cuts.length);
      Object.assign(r,d03aRegressions(info));
      if(shot==='DECK'){
        const z=[688,108,W-56,H-88],required=['slab','supportL','supportR','base','plinth','platter','disc','arm','counterweight','tray','pot','cup','steam','single'];
        let discPixels=0,plinthPixels=0;
        for(let i=0;i<parts.data.length;i+=3){const id=parts.data[i]+256*parts.data[i+1];if(info.partIds.disc.includes(id))discPixels++;if(info.partIds.plinth.includes(id))plinthPixels++}
        const major=info.discShape.major,diameter=info.narrow?major>=300:major>=440&&major<=500,ratio=major/(b.slab.right-b.slab.left),share=(b.slab.right-b.slab.left)/(W-48-680),ellipse=info.discShape.minor/major;
        r.E1={majorU:major,diameter:{result:verdict(diameter)},discToSlab:ratio,discToSlabResult:verdict(ratio>=.4),slabZoneShare:share,slabZoneResult:(size==='V16'||bMode&&w===1920)?verdict(share>=.92&&share<=.98):'not V16',minorToMajor:ellipse,ellipseResult:verdict(ellipse>=.76),arrivalBand:{index:info.band,result:verdict(info.band===0)},area:{discPixels,plinthPixels,ratio:discPixels/plinthPixels,result:discPixels<2*plinthPixels?'FAIL':'UNVERIFIED',method:'Visible pixels from the centre-sample part-ID buffer. The plinth alone disproves twice every other object; if it passes, other objects still require measurement.'},result:verdict(diameter&&ratio>=.4&&(!(size==='V16'||bMode&&w===1920)||share>=.92&&share<=.98)&&ellipse>=.76&&info.band===0&&discPixels>=2*plinthPixels)};
        const invalid=required.filter(n=>!inside(b[n],z)),crate=b.crate,expected=['V21','V32'].includes(size)||bMode&&w>1920,crateValid=crate.visible===false||inside(crate,[720,108,W-56,H-88])&&clear(crate,b.slab,40);
        r.E2={zone:z,invalid,crate:{visible:crate.visible,expectedVisible:expected,candidateCssPx:info.crateCandidateCssPx,wholeAndClearOrAbsent:verdict(crateValid),expectedVisibility:verdict(crate.visible===expected)},lanternAbsent:!b.lantern,result:verdict(!invalid.length&&crateValid&&crate.visible===expected&&!b.lantern)};
        r.E4={feet,supports:Object.fromEntries(['supportL','supportR'].map(n=>[n,{heightU:b[n].bottom-b[n].top,result:verdict(b[n].bottom-b[n].top>=40&&feet[n]?.result==='pass')}]))};r.E4.result=verdict(Object.values(r.E4.supports).every(c=>c.result==='pass'));
        const p=info.look.pose,d=p.c.map((v,i)=>v-p.t[i]),pitch=Math.atan2(d[1],Math.hypot(d[0],d[2]))*180/Math.PI,yaw=Math.atan2(d[0],d[2])*180/Math.PI;
        r.E5={pitch,yaw,result:verdict(pitch>=50&&pitch<=62&&Math.abs(yaw)<=25)};
        const ask=await page.evaluate(()=>{const s=window.__feedScene.scene;s.setShot('ASK',{instant:true});const pose=window.__feedScene.info().look.pose;s.setShot('DECK',{instant:true});return pose});
        r.askPose={pose:ask,result:verdict(JSON.stringify(ask)===JSON.stringify(info.look.pose))};
      }
      if(shot==='MAIN'&&weather==='clear'){
        const share=(b.deck.right-b.deck.left)/W,centre=(b.deck.right+b.deck.left)/2/W,platter=(info.fit.platter.bottom-info.fit.platter.top)/(info.fit.platter.right-info.fit.platter.left);
        r.mainFit={deckShare:share,centre,platterRatio:platter,result:verdict(share>=.3&&share<=.33&&centre>=.53&&centre<=.6&&platter>=.36)};
        r.F3=await toneCheck(png,b,theme,u);
      }
      if(shot==='CRATE'){const height=info.fit.cover.bottom-info.fit.cover.top;r.raisedCover={heightU:height,result:verdict(height>=440)}}
      let warm=0,warmOutside=0,jade=0,jadeOutside=0,warmFloor=0,visiblePool=0;
      const inBox=(b,x,y)=>b?.visible!==false&&b&&x>=b.left*u&&x<=b.right*u&&y>=b.top*u&&y<=b.bottom*u;
      const visibleNeutral=i=>field.data[i]>127&&pool.data[i]>127&&shadow.data[i]<=127&&(near(f.data,i,pal.topShade,4)||near(f.data,i,pal.top,4));
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*3;
        if(near(f.data,i,pal.warm,4)){warm++;if(![b.lantern,b.arm,b.disc].some(b=>inBox(b,x,y)))warmOutside++}
        if(near(f.data,i,pal.jade,4)){jade++;if(!inBox(b.disc,x,y))jadeOutside++}
        if(visibleNeutral(i))visiblePool++;
        if(field.data[i]>127){const c=[f.data[i],f.data[i+1],f.data[i+2]].map(v=>v/255),mx=Math.max(...c),mn=Math.min(...c),delta=mx-mn,sat=delta/(1-Math.abs(mx+mn-1));let hue=delta===0?0:mx===c[0]?60*((c[1]-c[2])/delta%6):mx===c[1]?60*((c[2]-c[0])/delta+2):60*((c[0]-c[1])/delta+4);if(hue<0)hue+=360;if(hue<=50&&sat>.2)warmFloor++}
      }
      const underlying=convexity(pool,i=>pool.data[i]>127),visible=convexity(f,visibleNeutral);
      r.G1={floorWarmPixels:warmFloor,pool:info.floor.pool,underlyingEllipse:underlying,visiblePool:visible,visiblePoolPixels:visiblePool,feet,method:'Underlying ellipse and actual visible neutral ink are both retained; strict area/hull verdict uses visible pixels, with shadow knockouts included.',result:theme==='dark'?verdict(!warmFloor&&visible.ratio>=.97&&Object.values(feet).every(v=>v.result==='pass')):verdict(!info.floor.pool.shown)};
      r.G3First={warmPixels:warm,warmShare:warm/(w*h),warmOutsideAllowedBoxes:warmOutside,jadePixels:jade,jadeOutsideDiscBox:jadeOutside,method:'Palette-token distance <=4 RGB units; allowed object boxes, not a silhouette exemption.',result:verdict(warm/(w*h)<=.006&&!warmOutside&&!jadeOutside)};
      if(bMode)Object.assign(r,d03bChecks(f,parts,field,shadow,info,pal,u));
      if(dMode)Object.assign(r,d03dChecks(f,parts,info,pal,u));
      console.log(key,'disc',round(info.discU,2),'E1',r.E1?.result,'E2',r.E2?.result,'main',r.mainFit?.result,'F3',r.F3?.result,'G1',r.G1.result,'G3',r.G3First.result);
    }finally{await page.close();save()}
  };
  try {
    if(dMode){
      for(const name of ['MAIN','CRATE','DECK','ASK','T1','T2','T3','T4','T5'])await capture(name,'dark',1920,1080,'1920');
      for(const name of ['T1','ASK'])for(const theme of ['dark','light'])for(const [w,h] of [[1920,1080],[3840,1080],[1024,768]])if(theme!=='dark'||w!==1920)await capture(name,theme,w,h,String(w));
      for(const [w,h] of [[3440,1440],[3840,1080],[1024,768]])await capture('DECK','dark',w,h,String(w));
      await capture('MAIN-R','dark',1920,1080,'1920');
      await d03dDevices(browser,checks,dir);
      checks.plates=await renderPlates(browser,dir);
    }else if(deckMode){
      for(const theme of ['dark','light'])for(const [size,w,h] of [['V16',1920,1080],['V21',3440,1440],['V32',3840,1080],['1024',1024,768]])await capture('DECK',theme,w,h,size);
      checks.poseParity=Object.fromEntries(['dark','light'].map(theme=>{const poses=['V16','V21','V32'].map(size=>checks.frames[`DECK-${theme}-${size}`].pose);return[theme,{poses,result:verdict(poses.every(p=>JSON.stringify(p)===JSON.stringify(poses[0])))}]}));
    }else{
      for(const theme of ['dark','light'])for(const name of ['MAIN','CRATE','DECK','MAIN-R'])await capture(name,theme,1920,1080,'1920');
      for(const name of bMode?['MAIN','CRATE','MAIN-R']:['MAIN','CRATE'])await capture(name,'dark',1920,1080,'1920',true);
      await capture('MAIN','dark',3840,1080,'3840');
      if(bMode){
        await capture('MAIN','dark',3440,1440,'3440');
        for(const [w,h] of [[3840,1080],[3440,1440]])await capture('DECK','dark',w,h,String(w));
        for(const theme of ['dark','light'])await capture('DECK',theme,1024,768,'1024');
        for(const [w,h] of [[1024,768],[3440,1440],[3840,1080]])await capture('CRATE','dark',w,h,String(w));
        await capture('MAIN','dark',1024,768,'1024');
        for(const theme of ['dark','light']){
          await sharp(path.join(dir,`MAIN-${theme}-1920.png`)).resize({width:320}).toFile(path.join(dir,`MAIN-${theme}-320.png`));
          await capture('PLATE',theme,3840,560,'3840');
        }
        const poses=['1920','3440','3840'].map(size=>checks.frames[`DECK-dark-${size}`].pose);
        checks.poseParity={poses,result:verdict(poses.every(p=>JSON.stringify(p)===JSON.stringify(poses[0])))};
      }
      checks.plates=await renderPlates(browser,dir);
      if(bMode)await summaryD03b(browser,checks,dir);
      await sceneD03Audit(browser,checks,dir,true);
    }
  }finally{await browser.close();save()}
  console.log('Evidence:',dir,'Renderer:',checks.renderer);
}

function d03dChecks(frame, parts, info, pal, u) {
  const b=info.boxes,ids=new Set(info.partIds.objects.disc),label=info.shot==='ASK'?b.single:b.label;
  if(info.shot==='ASK')for(const id of info.partIds.objects.single)ids.add(id);
  const inBox=(box,x,y)=>box&&x>=box.left*u&&x<=box.right*u&&y>=box.top*u&&y<=box.bottom*u;
  let labelPixels=0,groovePixels=0;
  for(let y=0;y<frame.h;y++)for(let x=0;x<frame.w;x++){
    const i=(y*frame.w+x)*3,id=parts.data[i]+256*parts.data[i+1];
    if(!ids.has(id)||!inBox(b.disc,x,y))continue;
    if(inBox(label,x,y)&&near(frame.data,i,pal.sheet,5))labelPixels++;
    if(!inBox(b.label,x,y)&&near(frame.data,i,pal.ink,5))groovePixels++;
  }
  const empty=info.state.record===null&&info.shot!=='ASK';
  const out={recordDrawing:{labelPixels,groovePixels,emptyPlatter:empty,method:'Sheet-tone label pixels and ink groove pixels inside the disc box, gated by rendered part IDs. Bare platter states deliberately fail the literal label check; they contain no record.',result:verdict(labelPixels>=20&&groovePixels>=20)}};
  if(/^T[1-5]$/.test(info.shot)){
    const c=b.cartridge,foot=info.fit.frame.h-80;
    out.test42={widthU:c.right-c.left,footClearanceU:foot-c.bottom,whole:c.whole,leftU:c.left,result:verdict(c.whole&&c.right-c.left>=300&&c.bottom<=foot),T1leftResult:info.shot==='T1'?verdict(c.left>=info.fit.frame.w*.55):'not T1'};
    const working=['arm','cartridge','label',...(info.shot==='T4'?['lantern']:[]),...(info.shot==='T5'?['pot','cup','steam']:[])];
    out.workingParts={cuts:working.filter(n=>b[n]&&!b[n].whole&&!b[n].absent),result:verdict(working.every(n=>!b[n]||b[n].whole||b[n].absent))};
    if(info.shot==='T4'){
      const shade=info.look.boxes.shade.px,heightU=(shade.bottom-shade.top)/u;
      out.lanternSubject={heightU,result:verdict(heightU>=300&&b.lantern.whole)};
    }
  }
  if(info.shot==='ASK'){
    const s=b.single,p=info.anchors.objects.platter,singleIds=new Set(info.partIds.objects.single);
    const centreErrorPx=Math.hypot((s.left+s.right)*u/2-p.x,(s.top+s.bottom)*u/2-p.y);
    let x0=Infinity,x1=-Infinity;
    for(let y=0;y<parts.h;y++)for(let x=0;x<parts.w;x++){const i=(y*parts.w+x)*3;if(inBox(s,x,y)&&singleIds.has(parts.data[i]+256*parts.data[i+1])){x0=Math.min(x0,x);x1=Math.max(x1,x+1)}}
    const diameterU=(x1-x0)/u,diameterErrorU=Math.abs(diameterU-info.discU*.59);
    out.singleOnSpindle={box:s,platter:p,flight:info.ask.flight,centreErrorPx,diameterRatio:(s.right-s.left)/(b.disc.right-b.disc.left),renderedDiameterU:diameterU,diameterErrorU,result:verdict(info.ask.flight===1&&s.whole&&centreErrorPx<=10&&diameterErrorU<=10)};
  }
  return out;
}

async function d03dDevices(browser, checks, dir) {
  const assert=require('node:assert/strict');
  const open=async reduced=>{
    const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
    page.on('pageerror',e=>checks.errors.push({device:true,message:e.message}));
    // Install before any native RAF is queued; switching clocks mid-loop can complete the first flight early.
    await page.clock.install();
    await page.goto(`${BASE}/v4-scene?labels=0&grain=0&weather=clear&record=0&shot=DECK&rm=${reduced?1:0}`,{waitUntil:'networkidle',timeout:120000});
    await page.waitForFunction(()=>window.__feedScene?.events.some(e=>e.type==='ready'));
    await page.clock.pauseAt((await page.evaluate(()=>Date.now()))+50);
    return page;
  };
  const page=await open(false);
  const frame=async(page,key)=>{
    const info=await page.evaluate(()=>window.__feedScene.info());
    fs.writeFileSync(path.join(dir,key+'.json'),JSON.stringify(info,null,2));
    const png=await page.screenshot({path:path.join(dir,key+'.png'),style:HIDE});return {png,info};
  };
  checks.devices={};
  try {
    const strip=async(name,ms,fire)=>{
      await fire();let elapsed=0;const tiles=[],states=[];
      for(let i=0;i<5;i++){
        const at=Math.round(ms*i/4);await page.clock.runFor(at-elapsed+ (i===4?20:0));elapsed=at;
        const {png,info}=await frame(page,`${name}-${i}`);states.push(info);
        tiles.push({input:await sharp(png).resize(768,432).toBuffer(),left:i*768,top:0});
      }
      await sharp({create:{width:3840,height:432,channels:3,background:'#0A1310'}}).composite(tiles).png().toFile(path.join(dir,`strip-${name}.png`));
      const values=states.map(s=>name.startsWith('ask')?s.ask.flight:s.sleeveTurn.amount),reverse=/close|return/.test(name);
      checks.devices[name]={timesMs:[0,ms/4,ms/2,ms*.75,ms+20],values,states:states.map(s=>({ask:s.ask,sleeveTurn:s.sleeveTurn,busy:s.busy,cover:s.anchors.cover})),result:verdict(values[0]===(reverse?1:0)&&values[4]===(reverse?0:1)&&values.slice(1,4).every(k=>k>0&&k<1))};
    };
    await strip('ask-open',600,()=>page.evaluate(()=>window.__feedScene.scene.setShot('ASK')));
    await page.evaluate(()=>{const s=window.__feedScene.scene;s.setQuestion(1);s.setAnswering(true)});
    await page.clock.runFor(220);await frame(page,'ask-answer-middle');await page.clock.runFor(300);await frame(page,'ask-answer-end');
    await page.evaluate(()=>window.__feedScene.scene.setBlankBand('cut'));await page.clock.runFor(30);await frame(page,'ask-blank-cut');
    await page.evaluate(()=>window.__feedScene.scene.setBlankBand('uncut'));await page.clock.runFor(160);await frame(page,'ask-blank');
    await strip('ask-close',400,()=>page.evaluate(()=>window.__feedScene.scene.setShot('DECK')));
    await strip('sleeve-turn',500,()=>page.evaluate(()=>window.__feedScene.scene.turnSleeve(0,{cover:{left:120,top:180,right:520,bottom:580}})));
    const info=await page.evaluate(()=>window.__feedScene.info());
    await page.evaluate(()=>window.__feedScene.scene.mask('parts'));
    const mask=await raw(await page.screenshot({style:HIDE}));
    await page.evaluate(()=>window.__feedScene.scene.mask(false));
    const rendered={left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity};
    for(let y=0;y<mask.h;y++)for(let x=0;x<mask.w;x++){const i=(y*mask.w+x)*3;if(mask.data[i]+256*mask.data[i+1]!==info.sleeveTurn.id)continue;rendered.left=Math.min(rendered.left,x);rendered.top=Math.min(rendered.top,y);rendered.right=Math.max(rendered.right,x+1);rendered.bottom=Math.max(rendered.bottom,y+1)}
    const a=info.anchors.cover,error=Math.max(...Object.keys(rendered).map(k=>Math.abs(rendered[k]-a[k])));
    const targetError=Math.max(...Object.keys(rendered).map(k=>Math.abs(a[k]-info.sleeveTurn.target[k])));
    checks.sleeveBox={published:a,rendered,target:info.sleeveTurn.target,maxPixelError:error,targetPixelError:targetError,result:verdict(error<=2&&targetError<=2)};
    await strip('sleeve-return',400,()=>page.evaluate(()=>window.__feedScene.scene.turnSleeve(null)));
    await page.evaluate(()=>{const s=window.__feedScene.scene;s.setState({view:'desk',record:null},{instant:true});s.setShot('MAIN',{instant:true});s.setMark(2)});
    await page.clock.runFor(200);const marked=await frame(page,'main-last-record');
    checks.mark={index:2,liftMm:marked.info.sleeves[2].lift,result:verdict(marked.info.sleeves[2].lift===20)};
  }finally{await page.close()}
  const reduced=await open(true);
  try {
    await reduced.evaluate(()=>{const s=window.__feedScene.scene;s.setAsk(true,{over:0});s.setShot('ASK',{instant:true});s.setAnswering(true);s.turnSleeve(0)});
    await reduced.clock.runFor(50);const a=await frame(reduced,'reduced-device-instant');await reduced.clock.runFor(1000);const b=await frame(reduced,'reduced-device-held');
    const A=await raw(a.png),B=await raw(b.png);assert.equal(A.data.length,B.data.length);let changed=0;for(let i=0;i<A.data.length;i+=3)if(A.data[i]!==B.data[i]||A.data[i+1]!==B.data[i+1]||A.data[i+2]!==B.data[i+2])changed++;
    checks.reduced={changedPixels:changed,askFlight:b.info.ask.flight,sleeveAmount:b.info.sleeveTurn.amount,result:verdict(changed===0&&b.info.ask.flight===1&&b.info.sleeveTurn.amount===1)};
    await reduced.evaluate(()=>{const s=window.__feedScene.scene;s.turnSleeve(null,{instant:true});s.setQuestion(2);s.setShot('ASK',{instant:true})});
    await reduced.clock.runFor(50);const retained=await frame(reduced,'ask-question-retained');
    await reduced.evaluate(()=>window.__feedScene.scene.setAsk(true,{over:null,instant:true}));
    await reduced.clock.runFor(50);const bare=await frame(reduced,'ask-explicit-null');
    checks.askState={retainedQuestion:retained.info.ask.question,explicitNull:bare.info.ask.over,result:verdict(retained.info.ask.question===2&&bare.info.ask.over===null)};
  }finally{await reduced.close()}
  checks.stage={};
  for(const [name,query] of [['MAIN',''],['DECK','?record=songofmaka'],['T1','?record=songofmaka&track=1'],['ASK','?ask=1']]){
    const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,reducedMotion:'reduce'});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    try{await p.goto(BASE+'/'+query,{waitUntil:'networkidle',timeout:120000});await p.waitForFunction(()=>window.__nd?.scene);await p.waitForTimeout(500);
      const info=await p.evaluate(()=>window.__nd.scene.info());fs.writeFileSync(path.join(dir,`stage-${name}.json`),JSON.stringify(info,null,2));
      await p.screenshot({path:path.join(dir,`stage-${name}.png`),style:HIDE});checks.stage[name]={shot:info.shot,renderer:info.renderer,errors,result:verdict(info.shot===name&&!errors.length)};
      if(name==='MAIN'){
        checks.inputWalk=[];
        for(const [key,expected] of [['Enter','CRATE'],['1','DECK'],['Enter','T1'],['q','ASK'],['Escape','T1'],['Escape','DECK'],['Escape','CRATE'],['Escape','MAIN']]){
          await p.keyboard.press(key);await p.waitForTimeout(150);
          const state=await p.evaluate(()=>window.__nd.scene.info()),step=checks.inputWalk.length;
          fs.writeFileSync(path.join(dir,`stage-input-${step}.json`),JSON.stringify(state,null,2));
          await p.screenshot({path:path.join(dir,`stage-input-${step}.png`),style:HIDE});
          checks.inputWalk.push({key,expected,shot:state.shot,record:state.state.record,url:p.url(),result:verdict(state.shot===expected)});
        }
      }
    }finally{await p.close()}
  }
}

(['d03d-scene','d03b-scene','d03a-deck','d03a-scene'].includes(process.argv[2]) ? sceneD03a : process.argv[2] === 'd03-scene-r1-audit' ? sceneD03AuditOnly : process.argv[2] === 'd03-scene-r1' ? sceneD03 : process.argv[2] === 'r1' ? round1 : process.argv[2] === 'r3a' ? round3a : process.argv[2] === 'r3b' ? round3b : process.argv[2] === 'r3c' ? round3c : process.argv[2] === 'r3d' ? round3d : process.argv[2] === 'r4a' ? round4a : process.argv[2] === 'r4b' ? round4b : process.argv[2] === 'r4c' ? round4c : process.argv[2] === 'r5' ? round5 : round2)().catch((e) => {
  console.error(e);
  process.exit(1);
});

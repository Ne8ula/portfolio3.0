// Redesign v4, direction 02 "Needle Drop" motion spike, round 1: the composed still shots and their checks
// (direction-02.md §1 corrections, §3 shot list, §5 bands).
//   node docs/redesign-v4/spikes/capture-d02-motion.cjs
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

(async () => {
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
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

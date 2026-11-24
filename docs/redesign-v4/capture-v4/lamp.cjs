// capture-v4: L2, the lamp measurement of rubric cap H3, on the lossless E3 V16 frame of each theme.
// Rubric method, linear luminance: A = mean of the brightest patch covering about 5% of the visible
// desk top; B = median of the desk top excluding objects and their shadows.
//   node docs/redesign-v4/capture-v4/lamp.cjs --self-check
//   node docs/redesign-v4/capture-v4/lamp.cjs <frame.png> <dark|light> [mask.png]   (spec tokens, no scene hooks)
const path = require('path');
const assert = require('assert');
const { sharp, raw } = require('./lib.cjs');

// direction-03 §2's token table: used when the page exposes no --nd-* variables
const SPEC = {
  dark: { bed: '#0A1310', ink: '#040807', letter: '#CFCBB8', sheet: '#CFCBB8', row: '#435A4D', rule: '#1B2A24', top: '#2F4439', topshade: '#1B2A24', jade: '#58D9A0', jadedeep: '#0F7F5A', glass: '#679E84', warm: '#BE2A1F', glow: '#F0622E', rain: '#C3F1DD' },
  light: { bed: '#EAE5D6', ink: '#13251E', letter: '#13251E', sheet: '#FAF7EE', row: '#DDE5D9', rule: '#9DB6A5', top: '#C3D6C7', topshade: '#9DB6A5', jade: '#0E9F6E', jadedeep: '#0A6B4B', glass: '#D5E6D6', warm: '#BE2A1F', rain: '#085E41' },
};
// A pixel is named by its nearest token. These are things standing on or over the top; the
// shade tokens are cast shadow; every other token (top, row, glass, glow, light bed) is the
// surface itself, lit or reflecting, and counts as desk top.
const OBJECT = new Set(['ink', 'letter', 'sheet', 'jade', 'jadedeep', 'warm', 'rain']);
const SHADOW = new Set(['topshade', 'rule']);
const [TOP, SHADE, OBJ] = [1, 2, 3];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
/** Relative luminance from linearised sRGB (Rec. 709 weights). */
const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const f = (v) => v.toFixed(4);
const capCheck = (ratio, theme) => `${ratio > 3 ? 'FAIL' : 'PASS'} L2 ${theme}: ${ratio.toFixed(2)}:1; revision 3 H3 cap 3:1${theme === 'dark' && (ratio < 2.2 || ratio > 2.7) ? '; NOTE outside the 2.2–2.7 dark aim' : ''}`;

/** Page tokens (name -> #RRGGBB, names lower-case without dashes) over the spec's, when the page gives `top`. */
function tokensFor(theme, page) {
  const own = Object.fromEntries(Object.entries(page || {}).filter(([name, v]) => name in SPEC[theme] && /^#[0-9a-f]{6}$/i.test(v)));
  return own.top ? { tokens: { ...SPEC[theme], ...own }, from: 'the page\'s --nd-* variables (missing tokens use the spec)' } : { tokens: SPEC[theme], from: 'direction-03 §2\'s table (the page exposes no --nd-top)' };
}

/**
 * `data` is the raw RGB of a w x h frame. The desk top's extent is `polygon` (frame px) when the
 * scene gives it; otherwise it is found from the pixels: the largest 4-connected patch of pixels
 * nearest `top` inside `box`, and on each row everything between that patch's two ends (the top is
 * a convex quad, so that span lies on it; the slab's side faces fall outside it).
 */
function analyse(data, w, h, theme, tokens, { polygon, box, masks } = {}) {
  const names = Object.keys(tokens);
  const cols = names.map((n) => rgb(tokens[n]));
  const kind = names.map((n) => (SHADOW.has(n) ? SHADE : OBJECT.has(n) || (n === 'bed' && theme === 'dark') ? OBJ : TOP));
  const iTop = names.indexOf('top');
  const clampBox = box ? { x0: Math.max(0, Math.floor(box.left)), y0: Math.max(0, Math.floor(box.top)), x1: Math.min(w, Math.ceil(box.right)), y1: Math.min(h, Math.ceil(box.bottom)) } : { x0: 0, y0: 0, x1: w, y1: h };
  const { x0, y0, x1, y1 } = clampBox;
  const near = new Int8Array(w * h).fill(-1);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * w + x) * 3;
      let best = 0, bestD = Infinity;
      for (let k = 0; k < cols.length; k++) {
        const d = (data[i] - cols[k][0]) ** 2 + (data[i + 1] - cols[k][1]) ** 2 + (data[i + 2] - cols[k][2]) ** 2;
        if (d < bestD) { bestD = d; best = k; }
      }
      near[y * w + x] = best;
    }
  }
  const inside = new Uint8Array(w * h);
  if (masks) inside.set(masks.slab);
  else if (polygon && polygon.length >= 3) {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        let odd = false;
        for (let a = 0, b = polygon.length - 1; a < polygon.length; b = a++) {
          const [p, q] = [polygon[a], polygon[b]];
          if (p.y > y + 0.5 !== q.y > y + 0.5 && x + 0.5 < ((q.x - p.x) * (y + 0.5 - p.y)) / (q.y - p.y) + p.x) odd = !odd;
        }
        if (odd) inside[y * w + x] = 1;
      }
    }
  } else {
    // shortcut: without the polygon a lit pool or a shadow that touches the slab's edge and is no longer nearest
    // `top` falls outside the row span and is not measured; `anchors().slabTop` from the scene removes the limit.
    const seen = new Uint8Array(w * h);
    let largest = [];
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const s = y * w + x;
        if (near[s] !== iTop || seen[s]) continue;
        const patch = [];
        const stack = [s];
        seen[s] = 1;
        while (stack.length) {
          const p = stack.pop();
          patch.push(p);
          const px = p % w;
          for (const q of [px > x0 ? p - 1 : -1, px < x1 - 1 ? p + 1 : -1, p - w, p + w]) {
            if (q >= 0 && q < w * h && near[q] === iTop && !seen[q]) { seen[q] = 1; stack.push(q); }
          }
        }
        if (patch.length > largest.length) largest = patch;
      }
    }
    const ends = new Map(); // row -> [first x, last x] of the patch
    for (const p of largest) {
      const [x, y] = [p % w, Math.floor(p / w)];
      const e = ends.get(y);
      if (!e) ends.set(y, [x, x]); else { e[0] = Math.min(e[0], x); e[1] = Math.max(e[1], x); }
    }
    for (const [y, [a, b]] of ends) for (let x = a; x <= b; x++) inside[y * w + x] = 1;
  }
  const cls = new Uint8Array(w * h);
  const counts = { [TOP]: 0, [SHADE]: 0, [OBJ]: 0 };
  const byToken = {};
  const open = [];
  const bounds = { x0: w, y0: h, x1: 0, y1: 0 };
  let white = 0, maxChannel = 0;
  for (let p = 0; p < w * h; p++) {
    if (!inside[p]) continue;
    const i = p * 3, c = masks ? (masks['slab-lit'][p] ? TOP : SHADE) : kind[near[p]];
    cls[p] = c;
    counts[c]++;
    byToken[names[near[p]]] = (byToken[names[near[p]]] || 0) + 1;
    if (data[i] >= 250 && data[i + 1] >= 250 && data[i + 2] >= 250) white++;
    if (c === OBJ) continue;
    maxChannel = Math.max(maxChannel, data[i], data[i + 1], data[i + 2]);
    if (c === TOP) open.push(lum(data[i], data[i + 1], data[i + 2]));
    const [x, y] = [p % w, Math.floor(p / w)];
    bounds.x0 = Math.min(bounds.x0, x); bounds.y0 = Math.min(bounds.y0, y); bounds.x1 = Math.max(bounds.x1, x + 1); bounds.y1 = Math.max(bounds.y1, y + 1);
  }
  const n = counts[TOP] + counts[SHADE];
  if (!n || !open.length) return { n: 0, counts, cls, byToken };
  const sorted = Float64Array.from(open).sort();
  const b = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
  const target = Math.max(1, Math.round(n * 0.05));
  const window = brightestWindow(data, cls, w, bounds, target);
  return { n, counts, cls, byToken, target, a: window.mean, window, b, white, maxChannel, region: masks ? 'mask' : polygon && polygon.length >= 3 ? 'polygon' : 'pixels' };
}

/** The square window (six sizes) holding at least `target` desk-top pixels whose desk-top pixels have the highest mean luminance. */
function brightestWindow(data, cls, w, { x0, y0, x1, y1 }, target) {
  const [W, H] = [x1 - x0, y1 - y0];
  const cnt = new Float64Array((W + 1) * (H + 1));
  const sum = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = (y0 + y) * w + x0 + x, i = p * 3, k = (y + 1) * (W + 1) + x + 1;
      const on = cls[p] === TOP || cls[p] === SHADE ? 1 : 0;
      cnt[k] = on + cnt[k - 1] + cnt[k - W - 1] - cnt[k - W - 2];
      sum[k] = (on ? lum(data[i], data[i + 1], data[i + 2]) : 0) + sum[k - 1] + sum[k - W - 1] - sum[k - W - 2];
    }
  }
  const boxed = (a, x, y, s) => a[(y + s) * (W + 1) + x + s] - a[y * (W + 1) + x + s] - a[(y + s) * (W + 1) + x] + a[y * (W + 1) + x];
  let best = { mean: -1 };
  const base = Math.ceil(Math.sqrt(target));
  for (const k of [1, 1.15, 1.3, 1.5, 1.75, 2]) {
    const s = Math.min(Math.round(base * k), W, H);
    for (let y = 0; y + s <= H; y += 2) {
      for (let x = 0; x + s <= W; x += 2) {
        const c = boxed(cnt, x, y, s);
        if (c < target || c > Math.ceil(target * 1.2)) continue;
        const m = boxed(sum, x, y, s) / c;
        if (m > best.mean + 1e-12) best = { mean: m, x: x0 + x, y: y0 + y, side: s, pixels: c };
      }
    }
  }
  if (best.mean < 0) throw new Error('no patch covering 5–6% of the visible desk top was found');
  return best;
}

/**
 * Measure one theme's E3 V16 frame and write its mask. `hooks` is what the page gave at the frame:
 * { tokens, offset (canvas left/top in the frame), slabTop (polygon, canvas px) or null, box (slab box, canvas px) or null }.
 * Returns { lines, ratio }, or throws when no desk top is found.
 */
async function measure(frameFile, maskFile, theme, hooks = {}) {
  const { data, w, h } = await raw(frameFile);
  const { tokens, from } = tokensFor(theme, hooks.tokens);
  const off = hooks.offset || { x: 0, y: 0 };
  const polygon = hooks.slabTop ? hooks.slabTop.map((p) => ({ x: p.x + off.x, y: p.y + off.y })) : null;
  const box = hooks.box ? { left: hooks.box.left + off.x, top: hooks.box.top + off.y, right: hooks.box.right + off.x, bottom: hooks.box.bottom + off.y } : null;
  let masks;
  if (hooks.masks) {
    masks = {};
    for (const name of ['slab', 'slab-lit']) {
      const source = await raw(hooks.masks[name]);
      assert.deepStrictEqual([source.w, source.h, off.x, off.y], [w, h, 0, 0], 'scene masks must match the E3 pixel grid');
      masks[name] = Uint8Array.from({ length: w * h }, (_, p) => source.data[p * 3] === 255 ? 1 : 0);
    }
    assert.ok(masks['slab-lit'].every((on, p) => !on || masks.slab[p]), 'unshadowed mask must be a subset of the slab');
  }
  const r = analyse(data, w, h, theme, tokens, { polygon, box, masks });
  if (r.n < w * h * 0.005) throw new Error(`no desk top found in ${path.basename(frameFile)}: ${r.n} px (tokens from ${from}; top ${tokens.top})`);

  // mask: the frame in dim grey; plain or lit top blue, cast shadow magenta, objects on the top orange, the A window red
  const paint = { [TOP]: [0, 150, 255], [SHADE]: [255, 0, 200], [OBJ]: [255, 110, 0] };
  const mask = Buffer.alloc(w * h * 3);
  for (let p = 0; p < w * h; p++) {
    const g = Math.round((data[p * 3] * 0.3 + data[p * 3 + 1] * 0.6 + data[p * 3 + 2] * 0.1) * 0.45);
    const c = paint[r.cls[p]] || [g, g, g];
    mask[p * 3] = c[0]; mask[p * 3 + 1] = c[1]; mask[p * 3 + 2] = c[2];
  }
  const outline = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect x="${r.window.x}" y="${r.window.y}" width="${r.window.side}" height="${r.window.side}" fill="none" stroke="#FF2020" stroke-width="2"/></svg>`);
  await sharp(mask, { raw: { width: w, height: h, channels: 3 } }).composite([{ input: outline }]).png().toFile(maskFile);

  const pct = (v, of) => `${((v / of) * 100).toFixed(1)}%`;
  const all = r.n + r.counts[OBJ];
  const ratio = r.a / r.b;
  const lines = [
    `### ${theme}: A:B = ${ratio.toFixed(2)}:1`,
    '',
    `- Frame: \`${path.basename(frameFile)}\`; mask: \`${path.basename(maskFile)}\` (blue = desk top, plain or lit; magenta = cast shadow on it; orange = objects on it, left out; red square = the A patch; the rest of the frame dimmed).`,
    `- Desk-top extent: ${masks ? 'the scene\'s `mask("slab")`: material family 3 AND slab part ID, excluding occluders and side faces' : r.region === 'polygon' ? 'the scene\'s own polygon, `anchors().slabTop`' : `found from the pixels (no \`anchors().slabTop\`): the largest connected patch of pixels nearest \`top\`${box ? ' inside `info().boxes.slab`' : ' in the whole frame'}, and on each row everything between that patch's two ends`}. ${all} px.`,
    `- Tokens (diagnostic only when scene masks are present): ${from}. top ${tokens.top}, topShade ${tokens.topshade}. Nearest token by sRGB distance: ${Object.entries(r.byToken).sort((p, q) => q[1] - p[1]).map(([name, count]) => `${name} ${pct(count, all)}`).join(', ')}.`,
    masks ? `- Scene masks: \`${path.basename(hooks.masks.slab)}\`, \`${path.basename(hooks.masks['slab-lit'])}\`. B uses only slab-lit (shadow alpha <= 0.05); A uses slab including its ${r.counts[SHADE]} shadow pixels. Objects are excluded by part ID, not their colour.`
      : `- Objects (nearest ${[...OBJECT].join(', ')}${theme === 'dark' ? ', bed' : ''}): ${r.counts[OBJ]} px (${pct(r.counts[OBJ], all)}), left out of A and B. Shadows (nearest ${[...SHADOW].join(', ')}): ${r.counts[SHADE]} px (${pct(r.counts[SHADE], all)}), in A's desk top, left out of B.`,
    masks ? '- Mask qualification: exact scene material/part-ID and shadow masks, read at the same camera and pixel grid immediately after E3; blue/magenta must cover only the visible slab top.'
      : '- Mask qualification: token classification is provisional, not an object-ID mask. A reviewer must inspect the blue/magenta/orange mask for occluders sharing slab colours and for a lit patch touching the inferred boundary; do not certify H3 from the ratio alone.',
    `- Visible desk top: ${r.n} px (${r.counts[TOP]} unshadowed).`,
    `- **A = ${f(r.a)}**: mean linear luminance of the desk-top pixels in the ${r.window.side} x ${r.window.side} px window at (${r.window.x}, ${r.window.y}), which holds ${r.window.pixels} of them (${pct(r.window.pixels, r.n)} of the visible desk top). The window is the brightest of six sizes, from the smallest square that can hold 5% up to twice that side, stride 2 px; only patches covering 5–6% are eligible.`,
    `- **B = ${f(r.b)}**: median linear luminance of the ${r.counts[TOP]} unshadowed desk-top pixels.`,
    `- **A:B = ${ratio.toFixed(2)}:1** (rubric revision 3 H3 cap: 3:1; diagnostic, not a score).`,
    `- ${capCheck(ratio, theme)}`,
    `- Clipping: the highest channel value on the desk top is ${r.maxChannel}; ${r.white} px inside the extent, objects included, are 250 or more in all three channels.`,
    '',
  ];
  console.log(capCheck(ratio, theme));
  return { lines, ratio };
}

/** Synthetic dark frame: a 100 x 50 top with a lit patch, a cast shadow and an object, over a side face. */
function selfCheck() {
  assert.match(capCheck(2.42, 'dark'), /^PASS/);
  assert.match(capCheck(3, 'dark'), /^PASS.*NOTE/);
  assert.match(capCheck(3.001, 'light'), /^FAIL/);
  assert.match(capCheck(2.19, 'dark'), /NOTE/);
  assert.ok(!capCheck(2.7, 'dark').includes('NOTE'));
  const c = centroid(Buffer.from([0,0,0, 0,0,0, 255,255,255, 255,255,255]), Uint8Array.from([1,1,1,0]), 2);
  assert.deepStrictEqual([c.x, c.y], [0, 1], 'pool centroid excludes the occluder');
  assert.throws(() => centroid(Buffer.alloc(6), Uint8Array.from([1,1]), 2), /undefined/);
  const [w, h] = [200, 100];
  const t = SPEC.dark;
  const data = Buffer.alloc(w * h * 3);
  const fill = (hex, xa, ya, xb, yb) => { const c = rgb(hex); for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) data.set(c, (y * w + x) * 3); };
  fill(t.bed, 0, 0, w, h);
  fill(t.top, 40, 20, 140, 70);
  fill('#3A5346', 60, 30, 70, 40); // lit: lighter than top, still desk top
  fill(t.topshade, 100, 30, 120, 70); // cast shadow, 1000 px, inside the top
  fill(t.ink, 80, 40, 90, 50); // an object, 100 px
  fill(t.topshade, 40, 70, 140, 78); // the slab's side face: below the top, not desk top
  const r = analyse(data, w, h, 'dark', t);
  assert.strictEqual(r.region, 'pixels');
  assert.deepStrictEqual([r.counts[TOP], r.counts[SHADE], r.counts[OBJ]], [4100, 800, 100], 'top, shadow, object'); // 5000 less the shadow's 40 rows x 20 and the object
  assert.ok(Math.abs(r.b - lum(...rgb(t.top))) < 1e-9, 'B is the plain top');
  assert.ok(r.window.pixels >= r.target && r.window.pixels <= Math.ceil(r.target * 1.2), 'A is a 5–6% patch, not an arbitrarily large bright window');
  assert.ok(r.a > r.b && r.a <= lum(0x3a, 0x53, 0x46) + 1e-9, 'A sits on the lit patch and cannot beat it');
  const poly = analyse(data, w, h, 'dark', t, { polygon: [{ x: 40, y: 20 }, { x: 140, y: 20 }, { x: 140, y: 70 }, { x: 40, y: 70 }] });
  assert.strictEqual(poly.region, 'polygon');
  assert.deepStrictEqual([poly.counts[TOP], poly.counts[SHADE], poly.counts[OBJ]], [4100, 800, 100], 'the polygon gives the same classes');
  assert.ok(Math.abs(lum(255, 255, 255) - 1) < 1e-9 && lum(0, 0, 0) === 0);
  assert.strictEqual(tokensFor('light', { top: '#C3D6C7', junk: 'red' }).tokens.junk, undefined);
  const masks = { slab: r.cls.map(c => c === TOP || c === SHADE ? 1 : 0), 'slab-lit': r.cls.map(c => c === TOP ? 1 : 0) };
  for (const theme of ['dark', 'light']) {
    fill(SPEC[theme].row, 40, 20, 140, 70); // no top-coloured patch; geometry, not colour, must select it
    const exact = analyse(data, w, h, theme, SPEC[theme], { masks });
    assert.strictEqual(exact.region, 'mask');
    assert.deepStrictEqual([exact.counts[TOP], exact.counts[SHADE], exact.counts[OBJ]], [4100, 800, 0]);
    assert.strictEqual(exact.cls[45 * w + 85], 0, 'same-coloured occluder stays excluded');
    assert.strictEqual(exact.cls[72 * w + 50], 0, 'side face stays excluded');
    assert.ok(Math.abs(exact.b - lum(...rgb(SPEC[theme].row))) < 1e-9);
    assert.ok(Math.abs(exact.a / exact.b - 1) < 1e-9);
  }
}

if (require.main === module) {
  const [frame, theme, out] = process.argv.slice(2);
  selfCheck();
  if (!frame || frame === '--self-check') console.log('lamp.cjs self-check passed');
  else measure(frame, out || frame.replace(/\.png$/, '-L2-mask.png'), theme || 'dark').then((r) => console.log(r.lines.join('\n')), (e) => { console.error(e.message); process.exitCode = 1; });
}

/** Pool = visible slab luminance above its own median, weighted by that excess. */
function centroid(data, mask, w) {
  const values = [];
  for (let p = 0; p < mask.length; p++) if (mask[p]) values.push(lum(...data.subarray(p * 3, p * 3 + 3)));
  if (!values.length) throw new Error('E13 slab mask is empty');
  values.sort((a, b) => a - b);
  const median = values.length % 2 ? values[(values.length - 1) / 2] : (values[values.length / 2 - 1] + values[values.length / 2]) / 2;
  let weight = 0, x = 0, y = 0;
  for (let p = 0; p < mask.length; p++) if (mask[p]) {
    const excess = Math.max(0, lum(...data.subarray(p * 3, p * 3 + 3)) - median);
    weight += excess; x += (p % w) * excess; y += Math.floor(p / w) * excess;
  }
  if (!weight) throw new Error('E13 has no luminance above the slab median; pool centroid undefined');
  return { x: x / weight, y: y / weight, median, weight };
}
async function poolCentroid(frame, maskFile) {
  const a = await raw(frame), b = await raw(maskFile);
  assert.deepStrictEqual([a.w, a.h], [b.w, b.h]);
  return centroid(a.data, Uint8Array.from({ length: a.w * a.h }, (_, p) => b.data[p * 3] === 255 ? 1 : 0), a.w);
}
module.exports = { measure, selfCheck, poolCentroid };

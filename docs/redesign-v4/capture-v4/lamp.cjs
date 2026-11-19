// capture-v4: L2, the lamp measurement of rubric cap H3, on two lossless 1920x1080 frames
// (lamp on = E3, lamp off = the control). Pure pixel work; nothing is read from the scene.
//   node docs/redesign-v4/capture-v4/lamp.cjs --self-check
const path = require('path');
const fs = require('fs');
const assert = require('assert');
const { sharp, record } = require('./lib.cjs');

// The print pass's three desk-top colours (components/feed/scene/inks.ts: top, topShade, sheet).
const TOP = [0xc3, 0xd8, 0xc8];
const SHADE = [0x9d, 0xb8, 0xa5];
const SHEET = [0xfa, 0xf8, 0xf0];
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
/** Relative luminance from linearised sRGB (Rec. 709 weights). */
const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const LIT = 1, PATCH = 2, SHADOW = 3, UNDER = 4;
const INK = [0x13, 0x25, 0x1e];
/** A patch of top-coloured pixels is desk structure, not desk top, when this share of it hangs directly under the slab's face. */
const UNDER_SHARE = 0.1;

/**
 * Desk-top pixels are found by what the lamp does, not by a hand-drawn outline: a pixel is a
 * candidate when it is exactly --top with the lamp OFF (the off plate prints the whole
 * unobstructed top in that one colour) and, with the lamp ON, exactly --top (plain),
 * --sheet (the lamp's printed light) or --top-shade (a cast shadow on the top).
 * Flat --top faces of the desk's own structure (leg faces) pass that test too, so each
 * 4-connected patch of candidates is then checked for what stands directly above it in the
 * lamp-off frame: a patch hanging under the slab's --top-shade face is structure and is left out.
 * `on`/`off` are raw RGB buffers of a w x h frame; `clip` bounds the search to the desk region.
 */
function analyse(on, off, w, h, clip) {
  const cls = new Uint8Array(w * h);
  const is = (buf, i, c) => buf[i] === c[0] && buf[i + 1] === c[1] && buf[i + 2] === c[2];
  const [x0, y0, x1, y1] = [clip.x, clip.y, clip.x + clip.width, clip.y + clip.height];
  let whiteInClip = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const p = y * w + x, i = p * 3;
      if (on[i] >= 254 && on[i + 1] >= 254 && on[i + 2] >= 254) whiteInClip++;
      if (is(off, i, TOP)) cls[p] = is(on, i, TOP) ? LIT : is(on, i, SHEET) ? PATCH : is(on, i, SHADE) ? SHADOW : 0;
    }
  }
  // the first colour above a pixel that is not outline ink or an anti-aliased edge, within 5 px, lamp-off frame
  const slabAbove = (x, y) => {
    for (let k = 1; k <= 5 && y - k >= 0; k++) {
      const i = ((y - k) * w + x) * 3;
      if (is(off, i, SHADE)) return true;
      if (is(off, i, TOP) || is(off, i, SHEET) || !(is(off, i, INK) || k < 5)) return false;
    }
    return false;
  };
  const seen = new Uint8Array(w * h);
  const excluded = { patches: 0, pixels: 0 };
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (!cls[y * w + x] || seen[y * w + x]) continue;
      const patch = [];
      const stack = [y * w + x];
      seen[y * w + x] = 1;
      let under = 0;
      while (stack.length) {
        const p = stack.pop();
        patch.push(p);
        const [px, py] = [p % w, Math.floor(p / w)];
        // every pixel of a column run whose top end hangs under the slab face counts
        if (!cls[p - w] && slabAbove(px, py)) for (let q = p; cls[q] && Math.floor(q / w) < y1; q += w) under++;
        for (const q of [p - 1, p + 1, p - w, p + w]) {
          const [qx, qy] = [q % w, Math.floor(q / w)];
          if (qx >= x0 && qx < x1 && qy >= y0 && qy < y1 && cls[q] && !seen[q]) { seen[q] = 1; stack.push(q); }
        }
      }
      if (under / patch.length >= UNDER_SHARE) { for (const p of patch) cls[p] = UNDER; excluded.patches++; excluded.pixels += patch.length; }
    }
  }
  const counts = { [LIT]: 0, [PATCH]: 0, [SHADOW]: 0 };
  const lums = [];
  const open = []; // not in a cast shadow: the population B is the median of
  let anyClipped = 0, maxChannel = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const p = y * w + x, i = p * 3, c = cls[p];
      if (!c || c === UNDER) continue;
      counts[c]++;
      const l = lum(on[i], on[i + 1], on[i + 2]);
      lums.push(l);
      if (c !== SHADOW) open.push(l);
      maxChannel = Math.max(maxChannel, on[i], on[i + 1], on[i + 2]);
      if (on[i] === 255 || on[i + 1] === 255 || on[i + 2] === 255) anyClipped++;
    }
  }
  const n = lums.length;
  if (!n) return { n: 0, counts, cls, excluded };
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const median = (a) => { const s = Float64Array.from(a).sort(); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
  const target = Math.max(1, Math.round(n * 0.05));
  // upper bound: no patch of 5% can be brighter than the brightest 5% of the pixels
  const aBound = mean(Float64Array.from(lums).sort().slice(n - target));
  const win = brightestWindow(on, cls, w, clip, target);
  return { n, counts, cls, excluded, target, aBound, aPatch: win.mean, window: win, b: median(open), bCount: open.length, anyClipped, maxChannel, whiteInClip };
}

/** The square window (several sizes) holding at least `target` desk-top pixels whose desk-top pixels have the highest mean luminance. */
function brightestWindow(on, cls, w, clip, target) {
  const [W, H] = [clip.width, clip.height];
  const cnt = new Float64Array((W + 1) * (H + 1));
  const sum = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = (clip.y + y) * w + clip.x + x, i = p * 3, k = (y + 1) * (W + 1) + x + 1;
      const inside = cls[p] && cls[p] !== UNDER ? 1 : 0;
      cnt[k] = inside + cnt[k - 1] + cnt[k - W - 1] - cnt[k - W - 2];
      sum[k] = (inside ? lum(on[i], on[i + 1], on[i + 2]) : 0) + sum[k - 1] + sum[k - W - 1] - sum[k - W - 2];
    }
  }
  const box = (a, x, y, s) => a[(y + s) * (W + 1) + x + s] - a[y * (W + 1) + x + s] - a[(y + s) * (W + 1) + x] + a[y * (W + 1) + x];
  let best = { mean: -1 };
  const base = Math.ceil(Math.sqrt(target));
  for (const k of [1, 1.15, 1.3, 1.5, 1.75, 2]) {
    const s = Math.min(Math.round(base * k), W, H);
    for (let y = 0; y + s <= H; y += 2) {
      for (let x = 0; x + s <= W; x += 2) {
        const c = box(cnt, x, y, s);
        if (c < target) continue;
        const m = box(sum, x, y, s) / c;
        if (m > best.mean + 1e-12) best = { mean: m, x: clip.x + x, y: clip.y + y, side: s, pixels: c };
      }
    }
  }
  return best;
}

const raw = async (file) => { const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
const f = (v) => v.toFixed(4);

/** Writes L2-lamp.txt, L2-mask.png and the two desk crops. Returns the headline numbers, or throws. */
async function measure(run, onFile, offFile, clip) {
  const on = await raw(path.join(run.out, onFile));
  const off = await raw(path.join(run.out, offFile));
  if (on.w !== off.w || on.h !== off.h) throw new Error('the lamp-on and lamp-off frames differ in size');
  const lit = analyse(on.data, off.data, on.w, on.h, clip);
  if (lit.n < on.w * on.h * 0.005) throw new Error(`only ${lit.n} px of ${hex(TOP)} found in the desk region with the lamp off: the desk-top colour may have changed (update TOP/SHADE/SHEET in lamp.cjs)`);
  const dark = analyse(off.data, off.data, on.w, on.h, clip);

  // mask image: the E3 frame in dim grey, desk-top classes in flat colour, the A window outlined
  const paint = { [LIT]: [0, 150, 255], [PATCH]: [255, 212, 0], [SHADOW]: [255, 0, 200], [UNDER]: [255, 110, 0] };
  const mask = Buffer.alloc(on.w * on.h * 3);
  for (let p = 0; p < on.w * on.h; p++) {
    const g = Math.round((on.data[p * 3] * 0.3 + on.data[p * 3 + 1] * 0.6 + on.data[p * 3 + 2] * 0.1) * 0.45);
    const c = paint[lit.cls[p]] || [g, g, g];
    mask[p * 3] = c[0]; mask[p * 3 + 1] = c[1]; mask[p * 3 + 2] = c[2];
  }
  const win = lit.window;
  const outline = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${on.w}" height="${on.h}"><rect x="${win.x}" y="${win.y}" width="${win.side}" height="${win.side}" fill="none" stroke="#FF2020" stroke-width="2"/><rect x="${clip.x}" y="${clip.y}" width="${clip.width}" height="${clip.height}" fill="none" stroke="#FFFFFF" stroke-width="1" stroke-dasharray="6 6"/></svg>`);
  await sharp(mask, { raw: { width: on.w, height: on.h, channels: 3 } }).composite([{ input: outline }]).png().toFile(path.join(run.out, 'L2-mask.png'));
  const area = { left: clip.x, top: clip.y, width: clip.width, height: clip.height };
  await sharp(path.join(run.out, onFile)).extract(area).png().toFile(path.join(run.out, 'L2-desk-lamp-on.png'));
  await sharp(path.join(run.out, offFile)).extract(area).png().toFile(path.join(run.out, 'L2-desk-lamp-off.png'));

  const pct = (v) => `${((v / lit.n) * 100).toFixed(1)}%`;
  const block = (name, r) => [
    `${name}`,
    `  A (brightest patch, literal reading) = ${f(r.aPatch)}   mean linear luminance of the desk-top pixels in the ${r.window.side} x ${r.window.side} px window at (${r.window.x}, ${r.window.y}), which holds ${r.window.pixels} desk-top px (${((r.window.pixels / r.n) * 100).toFixed(1)}% of the visible desk top)`,
    `  A (upper bound)                      = ${f(r.aBound)}   mean of the brightest ${r.target} desk-top px (5.0%), wherever they are; no 5% patch can exceed it`,
    `  B                                    = ${f(r.b)}   median linear luminance of the ${r.bCount} desk-top px not in a cast shadow`,
    `  A:B = ${(r.aPatch / r.b).toFixed(2)}:1 (patch)   ${(r.aBound / r.b).toFixed(2)}:1 (upper bound)   [H3 fails above 2:1]`,
    `  clipping: ${r.anyClipped} desk-top px have a channel at 255; the highest channel value on the desk top is ${r.maxChannel}; ${r.whiteInClip} px in the whole desk region are 254-255 in all three channels`,
  ];
  const text = [
    'L2: lamp measurement (rubric H3), linear luminance',
    `run ${run.name}, ${run.started.toISOString()}; renderer ${run.renderer}`,
    `frames: lamp on = ${onFile} (E3, 10 s idle, mouse never moved); lamp off = ${offFile} (control: real click on the lamp's button, pointer then parked at the bottom-left corner)`,
    '',
    'How the desk-top pixels were identified',
    `  The render is flat palette colour. Inside the desk region (the stage's own plate box plus 24 px: x ${clip.x}, y ${clip.y}, ${clip.width} x ${clip.height} px; dashed white in L2-mask.png) a pixel counts as desk top when BOTH hold:`,
    `    lamp OFF frame: the pixel is exactly ${hex(TOP)} (--top). With the light plate off the whole unobstructed top prints in that one colour.`,
    `    lamp ON frame:  the pixel is exactly ${hex(TOP)} (plain top), ${hex(SHEET)} (--sheet, the lamp's printed light) or ${hex(SHADE)} (--top-shade, a cast shadow on the top).`,
    '  That excludes objects standing on the desk (they cover the top in both frames), surfaces that share a hex with the light or the shadow but do not turn --top when the lamp goes off (the sheet, crate walls, the deck plinth), and anti-aliased edge pixels (not an exact hex).',
    `  It does not exclude flat ${hex(TOP)} faces of the desk's own structure, which are that hex in both frames. So each 4-connected patch of the pixels that passed is checked in the lamp-off frame: for every column of the patch, the first colour within 5 px above its top end, skipping outline ink ${hex(INK)} and anti-aliased pixels, is read; when ${hex(SHADE)} (the face of the desk slab) stands there for ${UNDER_SHARE * 100}% or more of the patch's pixels, the patch hangs under the slab and is desk structure (a leg face), not desk top. Left out by that rule: ${lit.excluded.pixels} px in ${lit.excluded.patches} patch(es), orange in the mask.`,
    `  Visible desk top = ${lit.n} px: ${lit.counts[LIT]} plain ${hex(TOP)} (${pct(lit.counts[LIT])}, blue in the mask), ${lit.counts[PATCH]} lamp light ${hex(SHEET)} (${pct(lit.counts[PATCH])}, yellow), ${lit.counts[SHADOW]} cast shadow ${hex(SHADE)} (${pct(lit.counts[SHADOW])}, magenta). The red square in the mask is the A window.`,
    `  Linear luminance of the three colours: ${hex(TOP)} = ${f(lum(...TOP))}, ${hex(SHEET)} = ${f(lum(...SHEET))}, ${hex(SHADE)} = ${f(lum(...SHADE))} (sRGB decoded, Y = 0.2126 R + 0.7152 G + 0.0722 B).`,
    '  A: the square window, tried at six sizes from the smallest that can hold 5% of the desk top up to twice that side, stride 2 px, that holds at least 5% of the desk-top pixels and whose desk-top pixels have the highest mean. B: median over desk-top pixels excluding the cast-shadow class.',
    '',
    ...block('Lamp ON (E3)', lit),
    '',
    ...block(`Lamp OFF (control: the same test on the lamp-off frame alone, where the desk top is every pixel of the region that is exactly ${hex(TOP)}, less the same structure rule: ${dark.n} px)`, dark),
    '',
    'Surface detail: the desk top is printed in flat colour, so within the mask the lamp-on frame holds only the three hexes above and the lamp-off frame only one; there is no texture on the top to lose.',
    'Files: L2-mask.png (classification over the dimmed E3 frame), L2-desk-lamp-on.png and L2-desk-lamp-off.png (the desk region of each frame, lossless, 100%).',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(run.out, 'L2-lamp.txt'), text);
  record(run, 'L2-lamp.txt', 'L2', `Lamp measurement: A, B, A:B, clipping and the method, lamp on and lamp off`, `Computed from ${onFile} and ${offFile}`);
  record(run, 'L2-mask.png', 'L2', 'Desk-top pixel mask over the dimmed E3 frame: blue plain top, yellow lamp light, magenta cast shadow, orange = top-coloured desk structure left out (leg faces), red square = the A window, dashed white = the desk region searched', 'Computed, exact-hex classification (see L2-lamp.txt)');
  record(run, 'L2-desk-lamp-on.png', 'L2', 'The desk region of the E3 frame, lamp on, lossless, 100%', `Extracted from ${onFile}`);
  record(run, 'L2-desk-lamp-off.png', 'L2', 'The same region with the lamp off, lossless, 100%', `Extracted from ${offFile}`);
  return { on: lit, off: dark, text };
}

/** Synthetic frame: a 100 x 50 top, 10% lamp light, 20% shadow. */
function selfCheck() {
  const [w, h] = [200, 100];
  const on = Buffer.alloc(w * h * 3, 0x20);
  const off = Buffer.alloc(w * h * 3, 0x20);
  for (let y = 20; y < 70; y++) for (let x = 40; x < 140; x++) {
    const i = (y * w + x) * 3;
    off.set(TOP, i);
    on.set(x < 50 ? SHEET : x >= 120 ? SHADE : TOP, i);
  }
  // a leg: top-coloured in both frames, hanging under a band of slab face
  for (let y = 74; y < 96; y++) for (let x = 60; x < 80; x++) { const i = (y * w + x) * 3; const c = y < 78 ? SHADE : TOP; off.set(c, i); on.set(c, i); }
  const r = analyse(on, off, w, h, { x: 0, y: 0, width: w, height: h });
  assert.deepStrictEqual(r.excluded, { patches: 1, pixels: 360 }, 'the leg face is left out');
  assert.strictEqual(r.n, 5000);
  assert.deepStrictEqual([r.counts[LIT], r.counts[PATCH], r.counts[SHADOW]], [3500, 500, 1000]);
  assert.ok(Math.abs(r.aBound - lum(...SHEET)) < 1e-9, 'brightest 5% is all lamp light');
  assert.ok(Math.abs(r.b - lum(...TOP)) < 1e-9, 'median of the unshadowed top is --top');
  assert.ok(r.aPatch <= r.aBound + 1e-9 && r.aPatch > r.b, 'the window sits on the light and never beats the bound');
  assert.ok(Math.abs(lum(255, 255, 255) - 1) < 1e-9 && lum(0, 0, 0) === 0);
}

if (require.main === module) { selfCheck(); console.log('lamp.cjs self-check passed'); }

module.exports = { measure, selfCheck };

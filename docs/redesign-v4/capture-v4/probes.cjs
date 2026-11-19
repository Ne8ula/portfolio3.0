// capture-v4: the probes of direction-amendment-03.md C5. Fixed-region and DOM-located 400x300
// crops at 100%, and the offline measures M4-M8. Every item here is optional evidence: callers
// run it inside lib's probe(), so a region that cannot be located is reported, never fatal.
const path = require('path');
const fs = require('fs');
const { V16, open, settleDoc, shot, record, probe } = require('./lib.cjs');

/** A 400x300 clip of the frame as it stands, at fixed viewport coordinates. */
async function fixed(run, page, file, id, what, [x, y], how) {
  const at = await page.evaluate(() => Math.round(scrollY));
  return shot(run, page, file, id, `${what}; 400x300 at 100%, viewport clip x ${x}-${x + 400}, y ${y}-${y + 300} (scrollY ${at}), fixed coordinates from amendment 03 C5`, how, { clip: { x, y, width: 400, height: 300 } });
}

/**
 * A form by its perforation label ("04 OUTCOMES"; case, dots and spacing ignored). Document
 * coordinates of the perforation, of the form's end (the next perforation) and of the form's
 * plainest text: the block holding the most characters between the two. null when no such label.
 */
const locate = (page, label) => page.evaluate((wanted) => {
  const key = (s) => s.toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
  const want = key(wanted);
  let set = [...document.querySelectorAll('h2')];
  let by = 'h2';
  if (!set.some((el) => key(el.textContent) === want)) {
    // the labels may stop being headings: any leaf element that reads like a perforation label
    set = [...document.querySelectorAll('body *')].filter((el) => !el.children.length && /^(\d\d [A-Z].{0,40}|END OF SHEET)$/.test(key(el.textContent)));
    by = 'leaf element';
  }
  const i = set.findIndex((el) => key(el.textContent) === want);
  if (i < 0) return null;
  const perfOf = (el) => el.closest('.form-perf') || el;
  const perfEl = perfOf(set[i]);
  const doc = (r) => ({ x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height });
  const perf = doc(perfEl.getBoundingClientRect());
  const end = set[i + 1] ? perfOf(set[i + 1]).getBoundingClientRect().top + scrollY : document.documentElement.scrollHeight;
  const tally = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const len = n.data.trim().length;
    let el = n.parentElement;
    while (el && el.parentElement && getComputedStyle(el).display.startsWith('inline')) el = el.parentElement;
    if (!len || !el || perfEl.contains(el) || el.closest('script, style, nav, header, nextjs-portal')) continue;
    const r = el.getBoundingClientRect();
    const cy = r.top + scrollY + r.height / 2;
    if (!r.width || !r.height || cy <= perf.y + perf.h || cy >= end) continue;
    tally.set(el, (tally.get(el) || 0) + len);
  }
  const best = [...tally].sort((a, b) => b[1] - a[1])[0];
  let text = null;
  if (best) {
    const range = document.createRange();
    range.selectNodeContents(best[0]);
    text = { ...doc(range.getBoundingClientRect()), chars: best[1], el: `${best[0].tagName.toLowerCase()}${best[0].getAttribute('class') ? '.' + best[0].getAttribute('class').trim().split(/\s+/).join('.') : ''}` };
  }
  return { by, label: set[i].textContent.replace(/\s+/g, ' ').trim(), perf, end, text };
}, label);

/** Scroll so document line `docY` sits mid-viewport (or as near as the page allows) and clip 400x300 around it from `x`. */
async function cropAt(run, page, file, id, what, how, docY, x, fullFile) {
  const { width: vw, height: vh } = page.viewportSize();
  const at = await page.evaluate((y) => { window.scrollTo({ top: Math.max(0, y - window.innerHeight / 2), behavior: 'instant' }); return new Promise((r) => setTimeout(() => r(Math.round(window.scrollY)), 450)); }, docY);
  const cx = Math.round(Math.min(Math.max(0, x), vw - 400));
  const cy = Math.round(Math.min(Math.max(0, docY - at - 150), vh - 300));
  const off = Math.round(docY - at - (cy + 150));
  const where = `scrollY ${at}; the located line is ${off ? `${off} px off the crop's centre: the page could not scroll further` : "on the crop's centre"}`;
  if (fullFile) await shot(run, page, fullFile, 'E6', `${what}: the whole 1920x1080 frame the crop ${file} is taken from (${where.split(';')[0]})`, how);
  return shot(run, page, file, id, `${what}; 400x300 at 100%, viewport clip x ${cx}-${cx + 400}, y ${cy}-${cy + 300} (${where})`, how, { clip: { x: cx, y: cy, width: 400, height: 300 } });
}

/** crop-E6-3, -5, -6 on Tencent Games and crop-E6-4 (with its full frame) on Song of Maka, at 1920x1080. */
async function projects(run, browser) {
  const { ctx, page } = await open(run, browser, V16, { where: 'E6 probes' });
  let loaded = null;
  const form = async (slug, label) => {
    if (loaded !== slug) {
      loaded = null;
      const res = await settleDoc(page, `/projects/${slug}`);
      if (!res || res.status() !== 200) throw new Error(`/projects/${slug} answered HTTP ${res && res.status()}`);
      loaded = slug;
    }
    const f = await locate(page, label);
    if (!f) throw new Error(`no perforation label "${label}" in the DOM of /projects/${slug}`);
    return f;
  };
  const how = (slug, f) => `Direct load of /projects/${slug} in a fresh context; form found by its perforation label "${f.label}" (${f.by}), then scrollTo, instant`;
  const textCrop = async (file, slug, label) => {
    const f = await form(slug, label);
    if (!f.text) throw new Error(`form "${label}" of /projects/${slug} holds no text block between its perforation and the next`);
    await cropAt(run, page, file, 'E6 probe', `E6 plain text: the middle of form ${f.label}'s text on /projects/${slug} (\`${f.text.el}\`, ${f.text.chars} characters, text box ${Math.round(f.text.w)} x ${Math.round(f.text.h)} px)`, how(slug, f), f.text.y + f.text.h / 2, f.text.x + f.text.w / 2 - 200);
  };
  try {
    await probe(run, 'crop-E6-3 (Tencent Games, forms 03 / 04)', async () => {
      const f3 = await form('tencentgames', '03 CONTRIBUTIONS');
      const f4 = await form('tencentgames', '04 OUTCOMES');
      await cropAt(run, page, 'crop-E6-3.jpg', 'E6 probe', `E6 probe: the boundary between forms 03 and 04 on /projects/tencentgames, centred on the ${f4.label} perforation (form ${f3.label} is ${Math.round(f3.end - f3.perf.y)} px tall and ends ${Math.round(f4.perf.y - f3.end)} px before it)`, how('tencentgames', f4), f4.perf.y + f4.perf.h / 2, 760);
    });
    await probe(run, 'crop-E6-5 (Tencent Games, 02 PROBLEM text)', () => textCrop('crop-E6-5.jpg', 'tencentgames', '02 PROBLEM'));
    await probe(run, 'crop-E6-6 (Tencent Games, 01 SUMMARY text)', () => textCrop('crop-E6-6.jpg', 'tencentgames', '01 SUMMARY'));
    await probe(run, 'crop-E6-4 (Song of Maka, form 05)', async () => {
      const f = await form('songofmaka', '05 TOOLS · SKILLS');
      await cropAt(run, page, 'crop-E6-4.jpg', 'E6 probe', `E6 probe: form ${f.label} on /projects/songofmaka, centred between its perforation and the next (${Math.round(f.end - f.perf.y)} px tall)`, how('songofmaka', f), (f.perf.y + f.end) / 2, 760, 'E6-songofmaka-4-form05-1920x1080.jpg');
    });
  } finally {
    await ctx.close();
  }
}

/** What M4-M8 need from the page as it stands: the desk plate image's box, the h1 count, the document height. */
const measure = (page) => page.evaluate(() => {
  const all = [...document.querySelectorAll('img')].filter((i) => /record desk/i.test(i.alt) || /plate-desk/.test(i.currentSrc || i.src));
  const img = all.find((i) => i.getBoundingClientRect().width > 0) || all[0];
  const out = { vw: innerWidth, cw: document.documentElement.clientWidth, vh: innerHeight, scrollY: Math.round(scrollY), h1: document.querySelectorAll('h1').length, docH: document.documentElement.scrollHeight, candidates: all.length, plate: null };
  if (img) {
    const r = img.getBoundingClientRect();
    let fixedBy = null;
    for (let el = img; el && !fixedBy; el = el.parentElement) if (getComputedStyle(el).position === 'fixed') fixedBy = el.tagName.toLowerCase();
    out.plate = { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height, naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight, complete: img.complete, src: (img.currentSrc || img.src).replace(location.origin, ''), alt: img.alt, fixedBy };
  }
  return out;
});

/** M-offline.txt from the measurements docs.recruiter() left in run.offline. Values and the amendment's thresholds; no verdict beyond the comparison. */
function writeOffline(run) {
  if (!run.offline.length) return run.optional.push({ id: 'M-offline.txt', why: 'no E9 frame was measured' });
  const n = (v) => Math.round(v * 100) / 100;
  const yn = (b) => (b ? 'yes' : 'NO');
  const lines = [
    'M-offline: measures M4-M8 of direction-amendment-03.md C5, read from the DOM of / with WebGL stubbed out.',
    'Plate = the first rendered <img> whose alt contains "record desk" or whose src contains "plate-desk". Rects are getBoundingClientRect() in CSS px at device scale factor 1.',
    'Not measured here: M4 "no element overlaps the plate", M6 corner pixels, M7 Display glyphs inside the plate (read those from the E9 frames).',
  ];
  for (const { size, first, scrolled } of run.offline) {
    lines.push('', `== ${size} (innerWidth ${first.vw}, clientWidth ${first.cw}, innerHeight ${first.vh})`);
    for (const [name, m] of [['first', first], ['scrolled', scrolled]]) {
      if (!m) { lines.push(`${name}: not measured`); continue; }
      const p = m.plate;
      lines.push(`${name} frame, scrollY ${m.scrollY}`);
      if (!p) lines.push('  plate image: ABSENT from the DOM (no img with alt containing "record desk", none with src containing "plate-desk"); M4-M6 not measurable');
      else {
        lines.push(
          `  plate image: ${p.src} (${m.candidates} matching img; loaded: ${yn(p.complete && p.naturalWidth > 0)}; a position:fixed ancestor-or-self: ${p.fixedBy || 'none'})`,
          `  M4 rect: left ${n(p.left)}, top ${n(p.top)}, right ${n(p.right)}, bottom ${n(p.bottom)} (${n(p.width)} x ${n(p.height)})`,
          `  M4 wholly inside the viewport (left >= 0, top >= 0, right <= ${m.vw}, bottom <= ${m.vh}): ${yn(p.left >= 0 && p.top >= 0 && p.right <= m.vw && p.bottom <= m.vh)}`,
          `  M4 below the 48 px bail (top >= 48): ${yn(p.top >= 48)}; with the amendment's 16 px margins (top >= 64, bottom <= ${m.vh - 16}): ${yn(p.top >= 64 && p.bottom <= m.vh - 16)}`,
          `  M5 plate width / viewport height: ${n(p.width)} / ${m.vh} = ${(p.width / m.vh).toFixed(3)} (amendment: >= 0.66)`,
          `  M6 natural width ${p.naturalWidth} (x ${p.naturalHeight}) vs rendered width ${n(p.width)}: ${p.naturalWidth === Math.round(p.width * 100) / 100 ? 'equal' : 'NOT equal'}`,
        );
      }
      lines.push(`  M7 h1 count: ${m.h1} (amendment: 1)`, `  M8 document height / viewport height: ${m.docH} / ${m.vh} = ${(m.docH / m.vh).toFixed(3)} (amendment: <= 2.0)`);
    }
    const [a, b] = [first.plate, scrolled && scrolled.plate];
    if (a && b) lines.push(`M4 plate rect identical in both frames: ${yn(['left', 'top', 'right', 'bottom'].every((k) => Math.abs(a[k] - b[k]) < 0.01))}${scrolled.scrollY === 0 ? ' (the page did not scroll: scrollY stayed 0)' : ''}`);
  }
  fs.writeFileSync(path.join(run.out, 'M-offline.txt'), lines.join('\n') + '\n');
  record(run, 'M-offline.txt', 'E9 (M4-M8)', `Offline measures M4-M8 at ${run.offline.map((o) => o.size).join(', ')}, first and scrolled frame each: the desk plate image's rect, whether it is inside the viewport and below the bail, plate width / viewport height, natural vs rendered width, h1 count, document height / viewport height`, 'DOM reads in the same loads as the E9 frames, immediately after each screenshot');
}

module.exports = { fixed, locate, cropAt, projects, measure, writeOffline };

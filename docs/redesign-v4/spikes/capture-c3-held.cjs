// Redesign v4 round 2, Engineer C: the held head at project arrival (amendment 02 §B3) and S0.
//   node docs/redesign-v4/spikes/capture-c3-held.cjs
// At 1920x1080 and 1280x720: c-s0-<size>; OPEN THE SHEET slowed with window.__feedStepScale so
// each of its 24 scroll steps stands still: M2 per step, six frames c-open-step-NN-<size>
// (the step before the first row, the steps on which a row comes out, the last step); then
// c-s3-arrival-<size> and M1. Reduced motion and the way back are measured without frames.
// Appends its lines to c-log.txt (run it after capture-c3-road.cjs, which writes that file).
const path = require('path');
const fs = require('fs');
const { OUT, launch, open, settle, state, shot, assertGpu } = require('./capture-c3.cjs');

const SLUG = 'tencentgames';
const RECORD = 2;
const lines = [];
const log = (line) => { lines.push(line); console.log(line); };

// One scroll position, measured in the page.
const measure = (record) => {
  const q = (s) => document.querySelector(s);
  const box = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.left.toFixed(1), y: +b.top.toFixed(1), r: +b.right.toFixed(1), b: +b.bottom.toFixed(1) }; };
  const stage = q('[data-feed-stage]');
  const u = Math.min(innerHeight / 1080, innerWidth / 1500);
  const head = q('.run-head');
  const headBox = box(head);
  const span = JSON.parse(stage.dataset.titles || '[]')[record];
  const fold = JSON.parse(stage.dataset.anchors).foldY;
  const title = box(q('.run-head-title'));
  const cover = box(q('.run-head .cover-plate'));
  const out = (b) => Boolean(b && headBox && b.y >= headBox.y - 0.5 && b.b <= headBox.b + 0.5);
  // the printed title's bounding rows on screen, and how much of that height is below a line
  const [top, bottom] = span ? [span.top - scrollY, span.bottom - scrollY] : [NaN, NaN];
  const share = (line) => Math.max(0, Math.min(1, (bottom - Math.max(top, line)) / (bottom - top)));
  return {
    u, scrollY: Math.round(scrollY), J: +(fold - scrollY).toFixed(1), d: +(fold - scrollY - 48).toFixed(1), T: span ? +(fold - span.top).toFixed(1) : null,
    rows: head ? Number(head.dataset.rows) : null, height: headBox ? +(headBox.b - headBox.y).toFixed(2) : 0,
    printedTop: +top.toFixed(1), printedBottom: +bottom.toFixed(1), shareBelowBail: +share(48).toFixed(2), shareBelowHead: +share(headBox ? headBox.b : 48).toFixed(2),
    heldTitleOut: out(title), heldCoverOut: out(cover), cover, title,
    sheetTop: box(q('[data-feed-sheet]')).y, label: box(q('[data-feed-sheet] .form-perf h2')), labelText: q('[data-feed-sheet] .form-perf h2') && q('[data-feed-sheet] .form-perf h2').textContent,
    tabsTop: box(q('nav[aria-label="Sheets"] a')).y, vh: innerHeight,
    h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.replace(/\s+/g, ' ').trim()),
  };
};

async function size(browser, w, h) {
  const tag = `${w}x${h}`;
  // S0
  let { ctx, page } = await open(browser, w, h);
  await settle(page, '/');
  let s = await state(page);
  assertGpu(s);
  await shot(page, `c-s0-${tag}`);
  const role = await page.evaluate(() => { const p = document.querySelector('[data-feed-twin] p'); const l = document.querySelector('[data-feed-lip]'); return { role: p && p.textContent, lipFirst: l.children[0].textContent.slice(0, 40), lipRows: l.children.length, heads: document.querySelectorAll('.run-head').length }; });
  log(`\n== ${tag}  renderer: ${s.renderer}; scene ${s.scene}`);
  log(`S0: h1 ${JSON.stringify(s.h1)}; twin role "${role.role}"; lip starts "${role.lipFirst}" (${role.lipRows} child); held heads in the DOM: ${role.heads}; cues ${JSON.stringify(s.cues)}; returns ${JSON.stringify(s.returns)}`);
  await ctx.close();

  // OPEN, slowed: every step of the scripted scroll
  ({ ctx, page } = await open(browser, w, h, { init: () => { window.__feedStepScale = 12; } }));
  await settle(page, `/?record=${SLUG}`);
  let m = await page.evaluate(measure, RECORD);
  const U = (px) => `${(px / m.u).toFixed(1)}u`;
  log(`S2 at rest: J ${m.J}px, d ${m.d}px (${U(m.d)}), T ${m.T}px (${U(m.T)}), printed title rows on screen y ${m.printedTop}..${m.printedBottom}, held rows ${m.rows}, height ${m.height}px`);
  await page.locator('[data-feed-open]').click();
  const steps = [];
  let last = m.scrollY;
  const t0 = Date.now();
  while (steps.length < 24 && Date.now() - t0 < 20000) {
    await page.waitForFunction((y) => Math.round(scrollY) !== y, last, { timeout: 5000, polling: 16 }).catch(() => {});
    await page.waitForTimeout(60); // the step's own frame has been presented (a step lasts 300 ms here)
    m = await page.evaluate(measure, RECORD);
    if (m.scrollY === last) break;
    last = m.scrollY;
    steps.push({ m, png: await page.screenshot({ type: 'jpeg', quality: 80 }) });
  }
  log(`M2 (${tag}): ${steps.length} scroll steps of OPEN THE SHEET; u = ${m.u.toFixed(4)}`);
  let bad = 0;
  steps.forEach(({ m: k }, i) => {
    const rowsU = k.height / k.u;
    const whole = [0, 24, 48, 72, 96].some((v) => Math.abs(rowsU - v) < 0.6);
    const ok = whole && (k.shareBelowBail >= 0.5 || k.heldTitleOut);
    if (!ok) bad++;
    log(`   step ${String(i + 1).padStart(2, '0')}: scrollY ${k.scrollY}, J ${k.J}px, held head ${k.rows} rows = ${k.height}px (${rowsU.toFixed(1)}u${whole ? '' : ' NOT A WHOLE ROW'}), printed title visible below the bail ${Math.round(k.shareBelowBail * 100)}% (below the held head's foot ${Math.round(k.shareBelowHead * 100)}%), held title fully out: ${k.heldTitleOut}, held cover fully out: ${k.heldCoverOut} ${ok ? 'ok' : 'FAIL'}`);
  });
  log(`   M2 result: ${bad ? `${bad} STEP(S) FAIL` : 'every step has a whole-row height and either the printed title at least half visible below the bail or the held title fully out'}`);
  // six frames: before the first row, each step on which a row came out, the last
  const firstRow = steps.findIndex(({ m: k }) => k.rows > 0);
  const picks = [...new Set([Math.max(0, firstRow - 1), ...steps.map(({ m: k }, i) => (i > 0 && k.rows !== steps[i - 1].m.rows ? i : -1)).filter((i) => i >= 0), steps.length - 1])];
  // where two rows came out on one step there are fewer than six: add the steps after the head is whole
  for (let i = picks[picks.length - 2] + 2; picks.length < 6 && i < steps.length - 1; i += 2) picks.splice(picks.length - 1, 0, i);
  for (const i of picks) fs.writeFileSync(path.join(OUT, `c-open-step-${String(i + 1).padStart(2, '0')}-${tag}.jpg`), steps[i].png);
  log(`   frames: ${picks.map((i) => `c-open-step-${String(i + 1).padStart(2, '0')}-${tag} (rows ${steps[i].m.rows})`).join(', ')}`);

  // arrival: M1
  await page.waitForTimeout(700);
  m = await page.evaluate(measure, RECORD);
  s = await state(page);
  await shot(page, `c-s3-arrival-${tag}`);
  const target = 48 + 96 * m.u;
  const inView = (b) => b && b.x >= 0 && b.y >= 48 && b.r <= w && b.b <= m.sheetTop + 0.5;
  log(`M1 (${tag}), OPEN complete: url ${s.url}, state ${s.state}, scrollY ${m.scrollY}`);
  log(`   held cover box x ${m.cover.x}..${m.cover.r}, y ${m.cover.y}..${m.cover.b} (${(m.cover.r - m.cover.x).toFixed(1)} x ${(m.cover.b - m.cover.y).toFixed(1)} px = ${U(m.cover.r - m.cover.x)} square; needs >= 72u) ${inView(m.cover) && m.cover.r - m.cover.x >= 72 * m.u - 0.5 ? 'inside the viewport above J' : 'NOT INSIDE / TOO SMALL'}`);
  log(`   held title box x ${m.title.x}..${m.title.r}, y ${m.title.y}..${m.title.b} ${inView(m.title) ? 'inside the viewport above J' : 'NOT INSIDE'}`);
  log(`   J y ${m.sheetTop}px; target 48 px + 96u = ${target.toFixed(1)}px; off by ${(m.sheetTop - target).toFixed(1)}px ${Math.abs(m.sheetTop - target) <= 1 ? 'ok' : 'FAIL'}`);
  log(`   "${m.labelText}" label y ${m.label.y}..${m.label.b}px; 0.35 x viewport height = ${(0.35 * m.vh).toFixed(1)}px ${m.label.y <= 0.35 * m.vh ? 'ok' : 'FAIL'}`);
  log(`   tabs: first tab top ${m.tabsTop}px (48 px + held head + 8u = ${(target + 8 * m.u).toFixed(1)}px); h1 ${JSON.stringify(m.h1)}; cues ${JSON.stringify(s.cues)}; returns ${JSON.stringify(s.returns)}; focus ${s.focus}`);

  // native scroll in S3 and S2: further down it stays, back up it retracts in whole rows
  await page.evaluate(() => scrollBy(0, 600));
  await page.waitForTimeout(250);
  m = await page.evaluate(measure, RECORD);
  log(`   scrolled 600 px further: held rows ${m.rows}, tabs first top ${m.tabsTop}px`);
  await page.evaluate(() => { window.__feedStepScale = 4; }); // E10 at 100 ms a step
  await page.keyboard.press('Escape'); // back to S2, stepped
  const back = [];
  for (let i = 0, y = -1; i < 200; i++) {
    await page.waitForTimeout(30);
    m = await page.evaluate(measure, RECORD);
    if (m.scrollY !== y) back.push(`${m.scrollY}:${m.rows}`);
    y = m.scrollY;
    if (m.scrollY === 0) break;
  }
  await page.waitForTimeout(400);
  s = await state(page);
  log(`   Escape (E10), scrollY:rows on the way back: ${back.join(' ')}; end state ${s.state}, url ${s.url}, scrollY ${s.scrollY}`);
  await page.evaluate(() => { window.__feedStepScale = 1; });
  const native = [];
  for (const y of [0, 300, 380, 400, 420, 440, 460, 480, 520, 700, 460, 420, 380, 0]) {
    await page.evaluate((v) => scrollTo(0, Math.round(v * Math.min(innerHeight / 1080, innerWidth / 1500))), y);
    await page.waitForTimeout(120);
    m = await page.evaluate(measure, RECORD);
    native.push(`${y}u:${m.rows}`);
  }
  log(`   S2 native scroll, scrollY(u):rows ${native.join(' ')}`);
  await ctx.close();

  // reduced motion: the scroll is a jump and the head is 0 or 4 rows
  ({ ctx, page } = await open(browser, w, h, { reducedMotion: true }));
  await settle(page, `/?record=${SLUG}`);
  const seen = new Set([(await page.evaluate(measure, RECORD)).rows]);
  await page.locator('[data-feed-open]').click();
  await page.waitForTimeout(400);
  m = await page.evaluate(measure, RECORD);
  seen.add(m.rows);
  for (const y of [300, 400, 440, 480, 0]) {
    await page.evaluate((v) => scrollTo(0, Math.round(v * Math.min(innerHeight / 1080, innerWidth / 1500))), y);
    await page.waitForTimeout(120);
    seen.add((await page.evaluate(measure, RECORD)).rows);
  }
  log(`   reduced motion: after OPEN J ${m.J}px, rows ${m.rows}; row counts seen at any scroll position: ${[...seen].sort().join(', ')}`);
  await ctx.close();
}

// The contact slip from the desk (round-1 defect 2): on screen, operable, closes by Escape and by TEAR OFF, focus returns.
async function contact(browser, w, h) {
  const { ctx, page } = await open(browser, w, h);
  await settle(page, '/');
  const trigger = page.locator('.bail-nav a[aria-haspopup="dialog"]');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  const m = await page.evaluate(() => {
    const d = document.querySelector('dialog.contact-slip');
    const b = d.getBoundingClientRect();
    const t = document.querySelector('.bail-nav a[aria-haspopup="dialog"]');
    const controls = [...d.querySelectorAll('a, button')];
    // operable: every control's centre is on screen and is the element a click there would reach
    const reach = controls.filter((el) => { const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return hit && (hit === el || el.contains(hit)); }).length;
    return { box: [b.left, b.top, b.right, b.bottom].map((v) => +v.toFixed(1)), triggerLeft: +t.getBoundingClientRect().left.toFixed(1), expanded: t.getAttribute('aria-expanded'), controls: controls.length, reach, focusInside: d.contains(document.activeElement), state: document.querySelector('[data-feed-stage]').dataset.feedState };
  });
  await shot(page, `c-contact-desk-${w}x${h}`);
  const inside = m.box[0] >= 0 && m.box[1] >= 0 && m.box[2] <= w && m.box[3] <= h;
  log(`
CONTACT SLIP FROM THE DESK ${w}x${h} (opened by keyboard: Enter on CONTACT): box x ${m.box[0]}..${m.box[2]}, y ${m.box[1]}..${m.box[3]} ${inside ? 'fully on screen' : 'NOT FULLY ON SCREEN'}; its left edge on the CONTACT cell's divider (${m.triggerLeft}): ${Math.abs(m.box[0] - m.triggerLeft) < 1}; aria-expanded ${m.expanded}; ${m.reach} of ${m.controls} controls reachable by pointer; focus inside the slip: ${m.focusInside}; stage state ${m.state}`);
  const closed = async (how) => { await page.waitForTimeout(400); log(`   ${how}: slip in the DOM ${await page.locator('.contact-slip').count()}, focus on "${await page.evaluate(() => document.activeElement.textContent.trim())}", scrollY ${await page.evaluate(() => Math.round(scrollY))}, state ${await page.evaluate(() => document.querySelector('[data-feed-stage]').dataset.feedState)}`); };
  await page.keyboard.press('Escape');
  await closed('Escape');
  await trigger.click();
  await page.waitForTimeout(500);
  await page.locator('.contact-slip button').click();
  await closed('TEAR OFF (mouse)');
  await ctx.close();
}

(async () => {
  const browser = await launch();
  try {
    for (const [w, h] of [[1920, 1080], [1280, 720]]) await size(browser, w, h);
    for (const [w, h] of [[1920, 1080], [1280, 720]]) await contact(browser, w, h);
    fs.appendFileSync(path.join(OUT, 'c-log.txt'), `\nHELD HEAD (amendment 02 B3): M1, M2\n${lines.join('\n')}\n`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });

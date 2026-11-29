// Amendment 16: settled landings, label style, idle draws and 100 ms gust evidence.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { THEMES, SIZES, section, withPage, frame, done, absent, wanted, sharp, load } = require('./lib.cjs');
const { enter } = require('./stage.cjs');
const { teaReady } = require('./direction13.cjs');
const sizes = { V16: SIZES.V16, V21: SIZES.V21, V32: SIZES.V32, 1366: [1366, 768] };
const stills = ['V16', 'V21', 'V32'].flatMap(size => THEMES.flatMap(theme => [0, 1, 2, 3].map(layer => ({ id: `EX-tea-L${layer + 1}-${size}-${theme}`, size, theme, layer }))));
stills.push(...[0, 1, 2].map(layer => ({ id: `EX-tea-1366-L${layer + 1}`, size: '1366', theme: 'dark', layer })));
const sequences = { 'SEQ-tea-sip': 2000, 'SEQ-tea-prev': 1500, 'SEQ-tea-turn': 2600 };
const ids = [...stills.map(s => s.id), 'EX-tea-type-200', 'EX-tea-checks', ...Object.keys(sequences)];
const missingLandings = 'window.__nd.scene.tea().landings is not available yet (amendment 16)';
const times = end => Array.from({ length: end / 100 + 1 }, (_, i) => i * 100);
function files(id) {
  if (id in sequences) return THEMES.flatMap(theme => ['before', ...times(sequences[id]).map(ms => String(ms).padStart(4, '0')), 'home'].map(n => `${id}-${n}-V16-${theme}.png`));
  if (id === 'EX-tea-type-200') return THEMES.flatMap(theme => [1, 2, 3].map(n => `${id}-L${n}-${theme}.png`));
  if (id === 'EX-tea-checks') return ['EX-tea-checks.json'];
  return null;
}
function readTea() {
  const tea = window.__nd?.scene?.tea?.(), root = document.querySelector('[data-tea-reading]');
  const box = node => { const r = node?.getBoundingClientRect(); return r ? [r.x, r.y, r.width, r.height] : null; };
  const style = node => { const s = getComputedStyle(node); return { text: node.textContent, family: s.fontFamily, weight: s.fontWeight, size: parseFloat(s.fontSize), spacing: parseFloat(s.letterSpacing), transform: s.textTransform }; };
  return {
    landings: tea?.landings ?? null, layer: tea?.layer, viewport: [innerWidth, innerHeight],
    facts: [...(root?.querySelectorAll('[data-tea-layer]:not([hidden]) [data-fact]') ?? [])].map(n => [n.dataset.fact, n.textContent]),
    row: box(root?.querySelector('.tea-reading-controls')),
    hint: !!document.querySelector('.tea-reading-hint'), previous: !!root?.querySelector('[data-tea-previous]'),
    labels: [...(root?.querySelectorAll('.tea-reading-pages button > span:last-child, .tea-reading-actions button, .tea-reading-actions a') ?? [])].map(style),
    numerals: [...(root?.querySelectorAll('.tea-reading-pages button > span:first-child') ?? [])].map(style),
    idle: window.__teaIdleA16 ?? null,
  };
}
function observeIdle() {
  let key, start, end;
  new MutationObserver(() => {
    const stage = document.querySelector('[data-nd-stage]'), scene = window.__nd?.scene;
    const next = [stage?.dataset.shot, stage?.dataset.ready, stage?.dataset.busy, scene?.tea?.().layer].join('/');
    if (next === key) return;
    key = next; clearTimeout(start); clearTimeout(end); window.__teaIdleA16 = null;
    if (stage?.dataset.shot !== 'TEA' || stage.dataset.ready !== 'true' || stage.dataset.busy !== 'false' || !scene?.frames) return;
    const sample = { layer: scene.tea().layer, clearedAt: performance.now() };
    window.__teaIdleA16 = sample;
    start = setTimeout(() => { sample.from = scene.frames(); sample.fromMs = performance.now() - sample.clearedAt; }, 300);
    end = setTimeout(() => { sample.to = scene.frames(); sample.toMs = performance.now() - sample.clearedAt; }, 1300);
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-shot', 'data-ready', 'data-busy', 'data-layer'] });
}
const unit = sample => Math.min(sample.viewport[0] / 1500, sample.viewport[1] / 1080);
const gap = (a, b) => Math.hypot(Math.max(0, a[0] - b[0] - b[2], b[0] - a[0] - a[2]), Math.max(0, a[1] - b[1] - b[3], b[1] - a[1] - a[3]));
function normalized(sample) {
  const u = unit(sample);
  return sample.landings.map(l => ({ key: l.key, lines: l.lines, box: [(l.box[0] - sample.viewport[0] / 2) / u, ...l.box.slice(1).map(v => v / u)] }));
}
function samePose(a, b) {
  const left = normalized(a), right = normalized(b);
  return left.length === right.length && left.every((l, i) => l.key === right[i].key && JSON.stringify(l.lines) === JSON.stringify(right[i].lines) && l.box.every((v, j) => Math.abs(v - right[i].box[j]) <= 2));
}
function measures(sample) {
  const results = [], check = (name, pass, detail) => results.push({ name, pass, detail });
  const landings = sample.landings, u = unit(sample), c = Math.min(1, u);
  const valid = Array.isArray(landings) && landings.every(l => l && typeof l.key === 'string' && Array.isArray(l.lines) && l.lines.length > 0 && l.lines.every(s => typeof s === 'string' && s.length > 0) && Array.isArray(l.box) && l.box.length === 4 && l.box.every(Number.isFinite) && l.box[2] > 0 && l.box[3] > 0 && Number.isFinite(l.xHeight) && l.xHeight > 0);
  check('handle shape', valid, landings);
  if (!valid) return results;
  const byKey = new Map();
  for (const l of landings) byKey.set(l.key, [...(byKey.get(l.key) ?? []), ...l.lines]);
  const actual = [...byKey].map(([key, lines]) => [key, lines.join(' ')]);
  check('2 exact transcript parity', JSON.stringify(actual) === JSON.stringify(sample.facts), { actual, expected: sample.facts });
  const floor = sample.viewport[0] === 1366 ? 10 : 14 * u;
  check('3 x-height floor', landings.every(l => l.xHeight >= floor), { floor, xHeights: landings.map(l => l.xHeight) });
  const lengths = landings.map(l => ({ key: l.key, lengths: l.lines.map(s => [...s].length), max: l.key === 'profile.targetRole' || l.key.startsWith('profile.capabilities.') || (l.key.startsWith('profile.about.') && [...l.lines.join(' ')].length <= 45) ? 18 : 34 }));
  check('3 line limits', lengths.every(l => l.lengths.every(n => n <= l.max)), lengths);
  check('4 landing count', landings.length === [4, 6, 2, 0][sample.layer], landings.length);
  const distances = landings.flatMap((a, i) => landings.slice(i + 1).map(b => ({ keys: [a.key, b.key], left: Math.abs(a.box[0] - b.box[0]) / u, gap: gap(a.box, b.box) / u })));
  check('4 left edges >=48u and boxes >=40u apart', distances.every(d => d.left >= 48 && d.gap >= 40), distances);
  check('7 column, top and row clearance', !!sample.row && landings.every(l => l.box[0] >= sample.viewport[0] / 2 - 750 * u && l.box[0] + l.box[2] <= sample.viewport[0] / 2 + 750 * u && l.box[1] >= 190 * u && l.box[1] + l.box[3] <= sample.viewport[1] && gap(l.box, sample.row) >= 24 * u), { row: sample.row, boxes: landings.map(l => l.box), u });
  const idle = sample.idle;
  check('14 no draws from busy-clear +300ms to +1300ms', !!idle && idle.layer === sample.layer && Number.isFinite(idle.from) && idle.from === idle.to && idle.fromMs >= 300 && idle.toMs >= 1300, idle);
  check('19 no hint; previous absent only at CUP', !sample.hint && sample.previous === (sample.layer > 0), { hint: sample.hint, previous: sample.previous });
  check('19 label style', sample.labels.length === (sample.layer === 0 ? 6 : 7) && sample.labels.every(s => /ibm.*plex.*mono/i.test(s.family) && s.weight === '500' && s.text === s.text.toUpperCase() && s.transform === 'uppercase' && Math.abs(s.size - Math.max(12, 12 * c)) < .01 && Math.abs(s.spacing / s.size - .08) < .001), sample.labels);
  check('19 numeral style unchanged', sample.numerals.length === 4 && sample.numerals.every(s => /xiaowei/i.test(s.family) && s.weight === '400' && Math.abs(s.size - Math.max(22, 28 * c)) < .01), sample.numerals);
  return results;
}
function report(run, id, results) {
  for (const result of results) {
    const line = `${result.pass ? 'PASS' : 'FAIL'} A16 ${id} ${result.name} ${JSON.stringify(result.detail)}`;
    run.notes.push(line); console.log(line); fs.appendFileSync(path.join(run.out, 'checks.txt'), line + '\n');
  }
}
async function hasLandings(run, page, items) {
  if (await page.evaluate(() => window.__nd?.scene?.tea?.().landings != null)) return true;
  for (const id of items) if (wanted(run, id)) absent(run, id, missingLandings);
  return false;
}
async function select(page, layer) {
  if (await page.evaluate(() => window.__nd.scene.tea().layer) !== layer) await page.locator(`[data-tea-select="${layer}"]`).click();
  await teaReady(page, layer);
}
async function capture(run, browser) {
  const samples = [], checksId = 'EX-tea-checks', checkAll = wanted(run, checksId);
  await section(run, 'Amendment 16 tea landings', [...stills.map(s => s.id), checksId], async () => {
    let unavailable = false;
    for (const size of ['V16', 'V21', 'V32', '1366']) for (const theme of THEMES) {
      const group = stills.filter(s => s.size === size && s.theme === theme && (checkAll || wanted(run, s.id)));
      if (!group.length) continue;
      await withPage(run, browser, 'V16', theme, {}, async page => {
        await page.setViewportSize({ width: sizes[size][0], height: sizes[size][1] });
        await page.addInitScript(observeIdle);
        // enter() forces a weather redraw after ready, contaminating the idle window.
        await load(run, page, '/?about=1');
        await page.waitForSelector('[data-nd-stage][data-ready="true"]', { timeout: 120000 });
        if (!await hasLandings(run, page, group.map(s => s.id))) { unavailable = true; return; }
        for (const spec of group) {
          await select(page, spec.layer);
          await page.waitForFunction(layer => window.__teaIdleA16?.layer === layer && window.__teaIdleA16.to !== undefined, spec.layer);
          const sample = { ...await page.evaluate(readTea), ...spec };
          const results = measures(sample); report(run, spec.id, results); samples.push(sample);
          if (wanted(run, spec.id)) {
            const file = `${spec.id}.png`, { meta } = await frame(run, page, file);
            done(run, spec.id, file, { ...meta, landings: sample.landings, checks: results, how: 'Settled tea passage; exact transcript, CSS-pixel geometry, row style and draw counts recorded.' });
          }
        }
      });
    }
    const cross = [];
    for (const sample of samples) {
      const reference = samples.find(s => s.size === 'V16' && s.theme === sample.theme && s.layer === sample.layer);
      if (reference && reference !== sample) cross.push({ name: `7 same pose ${reference.id} / ${sample.id} within 2u`, pass: samePose(reference, sample), detail: { reference: normalized(reference), actual: normalized(sample) } });
      if (sample.theme === 'light') {
        const dark = samples.find(s => s.size === sample.size && s.theme === 'dark' && s.layer === sample.layer);
        if (dark) cross.push({ name: `7 same arrangement both themes ${sample.id}`, pass: samePose(dark, sample), detail: { dark: normalized(dark), light: normalized(sample) } });
      }
    }
    report(run, checksId, cross);
    const unverified = [
      'Item 4 line stagger (28–44u): landings has one box per landing, not per-line positions; inspect the type crops and settled frames.',
      'Item 7 object/backdrop/plate edge continuity: inspect the full frames; landing boxes alone cannot certify scene edges.',
      ...(!checkAll ? ['Item 7 cross-aspect coverage may be partial in this filtered run; EX-tea-checks selects every settled frame.'] : []),
    ];
    for (const reason of unverified) { const line = `UNVERIFIED A16 ${reason}`; run.notes.push(line); fs.appendFileSync(path.join(run.out, 'checks.txt'), line + '\n'); }
    if (checkAll) {
      const file = 'EX-tea-checks.json'; fs.writeFileSync(path.join(run.out, file), JSON.stringify({ samples, cross, unverified }, null, 2));
      if (unavailable) absent(run, checksId, missingLandings);
      else done(run, checksId, file, { how: 'Items 2/3/4/7/14/19; exact facts, unrounded geometry and computed CSS. Per-line stagger and scene-edge continuity explicitly unverified.' });
    }
  });
  await section(run, 'EX-tea-type-200', ['EX-tea-type-200'], async () => {
    const images = [];
    for (const theme of THEMES) await withPage(run, browser, 'V16', theme, {}, async page => {
      await enter(run, page, '/?about=1');
      if (!await hasLandings(run, page, ['EX-tea-type-200'])) return;
      for (const layer of [0, 1, 2]) {
        await select(page, layer);
        const sample = await page.evaluate(readTea);
        assert(Array.isArray(sample.landings) && sample.landings.length, 'No settled words to crop');
        const smallest = sample.landings.reduce((a, b) => a.xHeight <= b.xHeight ? a : b);
        assert(smallest.box.length === 4 && smallest.box.every(Number.isFinite), 'Invalid smallest-word box');
        const source = `EX-tea-type-source-L${layer + 1}-${theme}.png`;
        await frame(run, page, source);
        const [x, y, w, h] = smallest.box, left = Math.floor(x), top = Math.floor(y), width = Math.ceil(x + w) - left, height = Math.ceil(y + h) - top;
        assert(left >= 0 && top >= 0 && width > 0 && height > 0 && left + width <= 1920 && top + height <= 1080, 'Smallest-word box is clipped');
        const file = `EX-tea-type-200-L${layer + 1}-${theme}.png`;
        await sharp(path.join(run.out, source)).extract({ left, top, width, height }).resize(width * 2, height * 2, { kernel: 'nearest' }).png().toFile(path.join(run.out, file));
        images.push(file); run.extras.push({ file, of: 'EX-tea-type-200', landing: smallest, scale: 2 });
      }
    });
    if (run.items.get('EX-tea-type-200').status !== 'absent') done(run, 'EX-tea-type-200', images, { how: 'Smallest-x-height landing in each passage, both themes; 200% nearest-neighbour pixels from the settled frame.' });
  });
  for (const [id, end] of Object.entries(sequences)) await section(run, id, [id], async () => {
    const images = [];
    for (const theme of THEMES) await withPage(run, browser, 'V16', theme, {}, async page => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await enter(run, page, '/?about=1');
      if (!await hasLandings(run, page, [id])) return;
      await select(page, id === 'SEQ-tea-prev' ? 1 : 0);
      await page.locator('[data-tea-select][aria-current="step"]').focus();
      await page.clock.install(); await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
      // Drain frames requested on the real clock before starting a held-clock flight.
      await page.clock.runFor(300);
      const take = async name => {
        const file = `${id}-${name}-V16-${theme}.png`, { meta } = await frame(run, page, file, { timed: true, sequence: true });
        images.push(file); run.extras.push({ file, of: id, ...meta, nominalMs: /^\d+$/.test(name) ? Number(name) : null, state: await page.evaluate(() => ({ tea: window.__nd.scene.tea(), frames: window.__nd.scene.frames() })) });
      };
      await take('before');
      await page.keyboard.press(id === 'SEQ-tea-prev' ? 'ArrowUp' : 'ArrowDown');
      for (const ms of times(end)) {
        if (ms) await page.clock.runFor(100);
        if (id === 'SEQ-tea-turn' && ms === 600) await page.keyboard.press('ArrowUp');
        await take(String(ms).padStart(4, '0'));
      }
      await page.clock.resume(); await teaReady(page, id === 'SEQ-tea-sip' ? 1 : 0); await take('home');
    });
    if (run.items.get(id).status !== 'absent') done(run, id, images, { how: `Real keys; held-clock 100 ms samples through ${end} ms, both themes${id === 'SEQ-tea-turn' ? '; opposite input at 600 ms' : ''}; home waits on matching scene and DOM.` });
  });
}
function selfCheck() {
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(stills.length, 27);
  for (const [id, count] of [['SEQ-tea-sip', 46], ['SEQ-tea-prev', 36], ['SEQ-tea-turn', 58], ['EX-tea-type-200', 6]]) { assert.equal(files(id).length, count); assert.equal(new Set(files(id)).size, count); }
  assert.deepEqual(times(400), [0, 100, 200, 300, 400]);
  const label = { text: 'CUP', family: 'IBM Plex Mono', weight: '500', size: 12, spacing: .96, transform: 'uppercase' };
  const sample = { viewport: [1920, 1080], layer: 0, facts: [], landings: [], row: [48, 980, 900, 60], hint: false, previous: false, labels: Array(6).fill(label), numerals: Array(4).fill({ family: 'ZCOOL XiaoWei', weight: '400', size: 28 }), idle: { layer: 0, from: 20, to: 20, fromMs: 300, toMs: 1300 } };
  for (let i = 0; i < 4; i++) {
    const key = `fixture.${i}`, lines = [`Fixture ${i}.`];
    sample.facts.push([key, lines[0]]); sample.landings.push({ key, lines, box: [260 + 200 * i, 260 + 130 * i, 120, 40], xHeight: 14 });
  }
  assert(measures(sample).every(r => r.pass));
  const fails = (change, name) => assert(measures({ ...structuredClone(sample), ...change }).some(r => r.name.startsWith(name) && !r.pass), name);
  fails({ facts: [[sample.facts[0][0], 'Mutated.'], ...sample.facts.slice(1)] }, '2');
  fails({ facts: [...sample.facts, ['fixture.extra', 'Missing.']] }, '2');
  fails({ landings: sample.landings.map(l => ({ ...l, xHeight: 13.99 })) }, '3');
  fails({ landings: sample.landings.map(l => ({ ...l, lines: ['x'.repeat(35)] })) }, '3 line');
  fails({ landings: sample.landings.map(l => ({ ...l, key: 'profile.targetRole', lines: ['x'.repeat(19)] })) }, '3 line');
  fails({ landings: sample.landings.slice(1) }, '4 landing');
  fails({ landings: sample.landings.map(l => ({ ...l, box: [260, 260, 120, 40] })) }, '4 left');
  fails({ row: [260, 300, 900, 60] }, '7');
  fails({ idle: { ...sample.idle, to: 21 } }, '14');
  fails({ idle: null }, '14');
  fails({ previous: true }, '19 no hint'); fails({ hint: true }, '19 no hint');
  fails({ labels: Array(6).fill({ ...label, weight: '400' }) }, '19 label');
  fails({ labels: Array(6).fill({ ...label, spacing: .48 }) }, '19 label');
  fails({ landings: [{ key: 'broken' }] }, 'handle');
  const split = structuredClone(sample); split.layer = 2; split.idle.layer = 2; split.labels.push(label); split.previous = true;
  split.landings = [0, 1].map((n) => ({ ...sample.landings[n], key: 'fixture.paragraph', lines: [`Sentence ${n}.`] })); split.facts = [['fixture.paragraph', 'Sentence 0. Sentence 1.']];
  assert(measures(split).every(r => r.pass));
  split.landings.reverse(); assert(measures(split).some(r => r.name.startsWith('2') && !r.pass));
  let notify, now = 0, draws = 20;
  const timers = new Map(), stage = { dataset: { shot: 'TEA', ready: 'true', busy: 'true' } };
  const fixture = {
    window: { __nd: { scene: { tea: () => ({ layer: 0 }), frames: () => draws } } },
    document: { querySelector: () => stage }, performance: { now: () => now },
    MutationObserver: class { constructor(callback) { notify = callback; } observe() {} },
    setTimeout: (callback, ms) => { timers.set(ms, callback); return ms; }, clearTimeout: ms => timers.delete(ms),
  };
  require('node:vm').runInNewContext(`(${observeIdle.toString()})()`, fixture);
  notify(); assert.equal(timers.size, 0);
  stage.dataset.busy = 'false'; notify(); assert.deepEqual([...timers.keys()], [300, 1300]);
  now = 300; timers.get(300)(); notify(); assert.equal(fixture.window.__teaIdleA16.from, 20);
  draws++; now = 1300; timers.get(1300)();
  assert(measures({ ...sample, idle: fixture.window.__teaIdleA16 }).some(r => r.name.startsWith('14') && !r.pass));
  stage.dataset.busy = 'true'; notify(); assert.equal(timers.size, 0); assert.equal(fixture.window.__teaIdleA16, null);
  for (const viewport of [sizes.V21, sizes.V32, sizes[1366]]) {
    const scaled = structuredClone(sample); scaled.viewport = viewport; const u = unit(scaled);
    scaled.landings.forEach(l => { l.box = [viewport[0] / 2 + (l.box[0] - 960) * u, ...l.box.slice(1).map(v => v * u)]; });
    assert(samePose(sample, scaled)); scaled.landings[0].box[0] += 2.01 * u; assert(!samePose(sample, scaled));
  }
}
module.exports = { ids, files, capture, selfCheck, measures, readTea, observeIdle, hasLandings, missingLandings };

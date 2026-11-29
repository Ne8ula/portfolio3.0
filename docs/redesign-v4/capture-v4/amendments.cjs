// Amendments 03–06: current sleeve, overhead tea and cartridge evidence.
const assert = require('node:assert/strict');
const path = require('node:path');
const { THEMES, SIZES, sleep, need, section, withPage, load, calm, frame, shot, done, sharp, wanted } = require('./lib.cjs');
const { enter } = require('./stage.cjs');
const steps = (end, step) => Array.from({ length: Math.floor(end / step) + 1 }, (_, i) => i * step);
const sequences = [
  ['sleeve-open', '/?view=crate', '3', steps(2400, 60)],
  ['sleeve-open-swap', '/?view=crate', 'swap', steps(3000, 60)],
  ['part', '/?record=tencentgames', '3', [0, 120, 240, 420, 600]],
  ['record-next', '/?record=tencentgames', 'ArrowRight', steps(2700, 150)],
  ['sleeve-crate', '/?record=tencentgames', 'crate-control', steps(800, 100)],
  ['tea-open', '/', 'about', [...new Set([...steps(2300, 100), 450, 1150])].sort((a, b) => a - b)],
  ['tea-close', '/?about=1', 'Escape', steps(800, 100)],
  ['contact', '/', 'contact', [0, 2000]],
  ['contact-close', '/?contact=1', 'Escape', [0, 300, 700]],
  ['projects-open', '/', 'projects', [0, 150, 600]],
];
const wide = ['V16', 'V21', 'V32'];
const extras = ['E8-slot-hover', 'E8-gourd-hover', ...['a', 'b', 'c', 'd', 'move'].map(x => `E11-hold-${x}`), 'EX-disc-200', 'EX-gourd-200', 'EX-crate-320', 'EX-sleeve-320', 'EX-tea-320', 'E5d-six-compositions', 'L3-fact-sets', 'EX-nowebgl-record', 'EX-nowebgl-about', 'E8-contact-sleeve', 'EX-focus-contact', 'E8-fallback', 'E8-stack', 'E8-card', 'E8-pose', 'EX-tea-lip-200', 'EX-tea-1366', 'E8-slot', 'E8-fallback-about', 'E11-head-200', 'E11-hover-row', 'E11-rise-2000', 'E11-rise-2300'];
function ids() {
  return [...require('./direction13.cjs').ids, ...require('./amendment07.cjs').ids, ...require('./amendment16.cjs').ids, ...require('./comparisons.cjs').ids, ...extras, ...sequences.flatMap(([id]) => id === 'contact' ? ['SEQ-contact-reduced'] : [`SEQ-${id}`, `SEQ-${id}-reduced`]), ...wide.flatMap(size => THEMES.flatMap(theme => [`EX-tea-${size}-${theme}`, ...(size === 'V16' && theme === 'dark' ? [] : [`E8-contact-${size}-${theme}`])]))];
}
const register = run => need(run, ...ids());
function sequenceFiles(id) {
  const reduced = id.endsWith('-reduced'), name = id.slice(4).replace(/-reduced$/, '');
  const entry = sequences.find(([n]) => n === name);
  if (!entry) return null;
  const times = reduced ? [0, entry[3].at(-1)] : entry[3];
  return [`${id}-before.png`, ...times.flatMap(ms => {
    const stem = `${id}-${String(ms).padStart(4, '0')}`;
    return [`${stem}.png`, ...(name.startsWith('sleeve-open') && !reduced ? [`${stem}-sleeve-100.png`, `${stem}-disc-100.png`, ...(ms <= 1100 ? [`${stem}-crate-200.png`, `${stem}-deck-200.png`] : [])] : [])];
  }), `${id}-home.png`];
}
async function small(run, source, id) {
  const file = `${id}.png`;
  await sharp(path.join(run.out, source)).resize({ width: 320 }).png().toFile(path.join(run.out, file));
  done(run, id, file, { how: `320 px copy of ${source}` });
}
async function crop(run, source, file, rect, scale = 1, dpr = 1) {
  rect = Object.fromEntries(Object.entries(rect).map(([key, value]) => [key, value * dpr]));
  const image = sharp(path.join(run.out, source)), m = await image.metadata();
  const left = Math.max(0, Math.floor(rect.x)), top = Math.max(0, Math.floor(rect.y));
  const width = Math.min(m.width - left, Math.ceil(rect.width)), height = Math.min(m.height - top, Math.ceil(rect.height));
  assert(width > 0 && height > 0, `empty crop ${file}`);
  await image.extract({ left, top, width, height }).resize(width * scale, height * scale, { kernel: 'nearest' }).png().toFile(path.join(run.out, file));
  return file;
}
async function discBox(page) {
  return page.evaluate(() => {
    const o = window.__nd.scene.anchors().objects, d = o.deckMax.x - o.deckMin.x;
    return { x: o.platter.x - d * .32, y: o.platter.y - d * .24, width: d * .64, height: d * .48 };
  });
}
async function sequence(run, browser, entry, reduced) {
  const [name, route, input, times] = entry, id = `SEQ-${name}${reduced ? '-reduced' : ''}`;
  await section(run, id, [id], () => withPage(run, browser, 'V16', 'dark', {}, async page => {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await enter(run, page, route);
    const crateAtRest = async () => {
      await page.waitForURL(url => url.pathname === '/' && url.searchParams.get('view') === 'crate');
      await page.locator('[data-nd-stage][data-shot="CRATE"][data-busy="false"]').waitFor();
      await calm(page);
    };
    const sleeveAtRest = async index => {
      const slug = run.slugs[index];
      await page.waitForURL(url => url.pathname === '/' && url.searchParams.get('record') === slug);
      await page.locator(`[data-insert="${slug}"][data-home="true"]`).waitFor();
      await calm(page);
      const state = await page.evaluate(() => {
        const view = window.__nd.scene.info().sleeve;
        return { record: view.record, home: view.insertHome, discs: view.discs };
      });
      assert.deepEqual(state, { record: index, home: true, discs: 1 }, 'expected selected sleeve and one disc on the deck');
    };
    if (input === 'swap') {
      await page.keyboard.press('1');
      await sleeveAtRest(0);
      await page.locator('[data-crate-hit]').click();
      await crateAtRest();
      const previous = await page.evaluate(() => {
        const scene = window.__nd.scene.info();
        return { saved: sessionStorage.getItem('nd-last-record'), front: scene.crateFront, discs: scene.sleeve.discs };
      });
      assert.deepEqual(previous, { saved: '0', front: 0, discs: 1 }, 'initial pressing must still be present for the swap');
    }
    let cratePoint;
    if (input === 'crate-control') {
      await sleeveAtRest(run.slugs.indexOf('tencentgames'));
      cratePoint = await page.locator('[data-crate-hit]').evaluate(button => {
        const r = button.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (!button.contains(document.elementFromPoint(x, y))) throw new Error('physical crate control is occluded');
        return { x, y };
      });
    }
    const virtual = input !== 'projects';
    // A full-document commit cannot make progress under a paused renderer clock.
    if (virtual) { await page.clock.install(); await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100)); }
    const files = [], samples = reduced ? [0, times.at(-1)] : times;
    const initial = `${id}-before.png`;
    await frame(run, page, initial, { timed: true, sequence: true }); files.push(initial);
    const started = Date.now();
    if (['about', 'contact', 'projects'].includes(input)) await page.locator(`[data-bar-band="${input}"]`).click({ force: true, noWaitAfter: true });
    else if (input === 'crate-control') await page.mouse.click(cratePoint.x, cratePoint.y);
    else await page.keyboard.press(input === 'swap' ? '3' : input);
    if (!virtual) { await page.waitForURL(url => url.pathname === '/projects', { waitUntil: 'domcontentloaded', timeout: 120000 }); await page.evaluate(() => document.fonts.ready); }
    let elapsed = 0;
    for (const ms of samples) {
      if (virtual && ms > elapsed) await page.clock.runFor(ms - elapsed);
      if (!virtual) await sleep(Math.max(0, started + ms - Date.now()));
      elapsed = ms;
      const file = `${id}-${String(ms).padStart(4, '0')}.png`;
      const { meta } = await frame(run, page, file, { timed: true, sequence: true }); files.push(file);
      run.extras.push({ file, of: id, nominalMs: ms, clock: virtual ? 'Playwright held virtual clock' : 'Real clock across document commit', observedMs: virtual ? ms : Date.now() - started, ...meta });
      if (name.startsWith('sleeve-open') && !reduced) {
        const sleeve = `${id}-${String(ms).padStart(4, '0')}-sleeve-100.png`, disc = sleeve.replace('sleeve-100', 'disc-100');
        await crop(run, file, sleeve, { x: 0, y: 220, width: 960, height: 860 });
        await crop(run, file, disc, await discBox(page));
        files.push(sleeve, disc);
        if (ms <= 1100) {
          const o = await page.evaluate(() => window.__nd.scene.anchors().objects);
          for (const object of ['crate', 'deck']) if (o[`${object}Min`] && o[`${object}Max`]) {
            const a = o[`${object}Min`], b = o[`${object}Max`];
            const cut = `${id}-${String(ms).padStart(4, '0')}-${object}-200.png`;
            await crop(run, file, cut, { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y }, 2); files.push(cut);
          }
        }
      }
    }
    if (virtual) await page.clock.resume();
    if (input === 'projects') { await page.waitForURL(url => url.pathname === '/projects', { timeout: 120000 }); await page.evaluate(() => document.fonts.ready); }
    await calm(page);
    if (input === 'swap') await sleeveAtRest(2);
    if (input === 'crate-control') await crateAtRest();
    const last = `${id}-home.png`; await frame(run, page, last); files.push(last);
    const action = input === 'swap' ? '1 to open the first pressing, BACK TO THE CRATE, then key 3 to swap to the third pressing' : input;
    done(run, id, files, { how: `Real ${action} from ${route}; ${virtual ? 'held clock' : 'real clock, requested'} samples ${samples.join(', ')} ms; final frame waits on ready/busy and home hooks`, reduced });
  }));
}
async function capture(run, browser) {
  await require('./direction13.cjs').capture(run, browser);
  await require('./amendment07.cjs').capture(run, browser);
  await require('./amendment16.cjs').capture(run, browser);
  await require('./comparisons.cjs').capture(run, browser);
  for (const entry of sequences) for (const reduced of entry[0] === 'contact' ? [true] : [false, true]) await sequence(run, browser, entry, reduced);
  for (const size of wide) for (const theme of THEMES) {
    const tea = `EX-tea-${size}-${theme}`, contact = `E8-contact-${size}-${theme}`;
    await section(run, tea, [tea], () => withPage(run, browser, size, theme, {}, async page => { await enter(run, page, '/?about=1'); await require('./direction13.cjs').teaReady(page); await shot(run, page, tea, 'Poured tea at ready, layer 1; scene and DOM agree'); }));
    if (size === 'V16' && theme === 'dark') continue;
    await section(run, contact, [contact], () => withPage(run, browser, size, theme, {}, async page => { await enter(run, page, '/?contact=1'); await require('./docs.cjs').settledContact(page); await shot(run, page, contact, 'Cartridge ready, direct contact URL'); }));
  }
  for (const [id, route] of [['EX-crate-320', '/?view=crate'], ['EX-sleeve-320', '/?record=tencentgames'], ['EX-tea-320', '/?about=1']]) await section(run, id, [id], () => withPage(run, browser, 'V16', 'dark', {}, async page => {
    await enter(run, page, route); const source = `${id}-source.png`; await frame(run, page, source); await small(run, source, id);
  }));
  for (const [id, selector] of [['E8-slot-hover', '[data-slot-hit]'], ['E8-gourd-hover', '[data-gourd-hit]']]) await section(run, id, [id], () => withPage(run, browser, 'V16', 'dark', {}, async page => {
    await enter(run, page); await page.locator(selector).hover(); await shot(run, page, id, `Pointer over ${selector}, current independent highlight`);
  }));
  for (const id of ['EX-disc-200', 'EX-gourd-200']) await section(run, id, id === 'EX-gourd-200' ? [id, 'E8-slot'] : [id], () => withPage(run, browser, 'V16', 'dark', {}, async page => {
    await enter(run, page); const source = `${id}-source.png`; await frame(run, page, source);
    const rect = id === 'EX-disc-200' ? await discBox(page) : await page.locator('[data-gourd-hit]').boundingBox();
    const file = await crop(run, source, `${id}.png`, rect, 2); done(run, id, file, { how: `200% nearest-neighbour crop of ${source}` });
    if (id === 'EX-gourd-200') { const tiny = 'E8-slot-320.png'; await sharp(path.join(run.out, source)).resize({ width: 320 }).png().toFile(path.join(run.out, tiny)); done(run, 'E8-slot', [file, tiny], { how: `MAIN gourd at 200%, and MAIN at 320 px, from ${source}` }); }
  }));
  const holds = ['a', 'b', 'c', 'd', 'move'].map(x => `E11-hold-${x}`);
  await section(run, 'ASK held frames', holds, () => withPage(run, browser, 'V16', 'dark', {}, async page => {
    await enter(run, page, '/?ask=1'); await page.mouse.move(-100, -100);
    await page.clock.install(); await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
    for (const [i, id] of holds.entries()) {
      if (i) await page.clock.runFor(2000);
      if (i === 4) await page.mouse.move(1550, 700);
      await shot(run, page, id, `Held ASK at ${i * 2000} ms${i === 4 ? ', pointer moved' : ', pointer outside'}`, { timed: true });
    }
  }));
  for (const [id, route] of [['EX-nowebgl-record', '/?record=tencentgames'], ['EX-nowebgl-about', '/?about=1'], ['E8-fallback', '/?contact=1'], ['E8-fallback-about', '/about?contact=1']]) await section(run, id, [id], () => withPage(run, browser, 'V16', 'dark', { noWebgl: true }, async page => { await load(run, page, route); await shot(run, page, id, `${route} with WebGL refused`); }));
  for (const [id, route] of [['E8-contact-sleeve', '/?record=tencentgames'], ['EX-focus-contact', '/?contact=1'], ['E8-stack', '/?contact=1'], ['E8-card', '/?contact=1'], ['E8-pose', '/?contact=1'], ['EX-tea-lip-200', '/?about=1'], ['EX-tea-1366', '/?about=1']]) await section(run, id, [id], () => withPage(run, browser, 'V16', 'dark', { deviceScaleFactor: ['E8-card', 'E8-pose'].includes(id) ? 2 : 1 }, async page => {
    if (id === 'E8-stack') await page.setViewportSize({ width: 390, height: 844 });
    if (id === 'EX-tea-1366') await page.setViewportSize({ width: 1366, height: 768 });
    if (id === 'E8-stack') { await load(run, page, route); } else await enter(run, page, route);
    if (id === 'E8-contact-sleeve') await page.locator('[data-bar-band="contact"]').click();
    if (id.startsWith('E8-') || id === 'EX-focus-contact') await page.waitForSelector('[data-contact-card][data-ready="true"]', { timeout: 120000 });
    if (id === 'EX-focus-contact') {
      const files = [];
      for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); const file = `${id}-${i + 1}.png`; await frame(run, page, file); files.push(file); }
      done(run, id, files, { how: 'Six real Tab presses through the cartridge controls' });
    } else if (['E8-card', 'E8-pose', 'EX-tea-lip-200'].includes(id)) {
      const source = `${id}-source.png`; await frame(run, page, source);
      const rect = id === 'E8-card' ? await page.locator('[data-contact-card]').boundingBox() : id === 'E8-pose' ? await page.locator('[data-gourd-hit]').boundingBox() : await page.evaluate(() => { const o = window.__nd.scene.anchors().objects; return { x: o.roundCentre.x + o.roundRadius.y - 100, y: o.roundCentre.y - 100, width: 150, height: 200 }; });
      const dpr = id === 'EX-tea-lip-200' ? 1 : 2;
      const file = await crop(run, source, `${id}.png`, rect, id === 'E8-card' ? 1 : 2, dpr);
      const files = [file];
      if (id === 'E8-card') { const tiny = 'E8-card-320.png'; await sharp(path.join(run.out, file)).resize({ width: 320 }).png().toFile(path.join(run.out, tiny)); files.push(tiny); }
      done(run, id, files, { how: `${id === 'E8-card' ? '100% and 320 px' : '200%'} crop of ${source}, DPR ${dpr}` });
    } else await shot(run, page, id, `${route}, ready`);
  }));
  for (const id of ['E11-head-200', 'E11-hover-row', 'E11-rise-2000', 'E11-rise-2300']) await section(run, id, [id], () => withPage(run, browser, 'V16', 'dark', {}, async page => {
    await enter(run, page, id.includes('rise') ? '/' : '/?ask=1');
    if (id.includes('rise')) {
      await page.clock.install(); await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
      await page.locator('[data-gourd-hit]').click({ force: true });
      await page.clock.runFor(Number(id.split('-').at(-1)));
      await shot(run, page, id, 'Figure rise at the held virtual-clock boundary', { timed: true, sequence: true });
    } else if (id === 'E11-hover-row') {
      await page.locator('[data-question="1"]').hover(); await shot(run, page, id, 'Second ASK row hovered');
    } else {
      const source = `${id}-source.png`; await frame(run, page, source);
      const rect = await page.evaluate(() => { const o = window.__nd.scene.anchors().objects, a = o.figureHeadMin, b = o.figureHeadMax; return { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y }; });
      const file = await crop(run, source, `${id}.png`, rect, 2); done(run, id, file, { how: `Head at 200%, from ${source}` });
    }
  }));
  await section(run, 'Six compositions and fact-set comparisons', ['E5d-six-compositions', 'L3-fact-sets'], () => withPage(run, browser, 'V16', 'dark', {}, async page => {
    const files = [], comparisons = [];
    require('tsx/cjs');
    const { PROJECTS } = require('../../../lib/projects/catalog.ts');
    const { PROFILE } = require('../../../lib/portfolio/profile.ts');
    const sorted = rows => [...new Set(rows)].sort();
    const facts = async selector => sorted(await page.locator(selector).locator('[data-fact]').evaluateAll(nodes =>
      nodes.filter(n => !n.closest('[inert],[aria-hidden="true"]') && n.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && n.getClientRects().length)
        .map(n => n.dataset.fact + '\t' + n.textContent)));
    const canonical = project => {
      const prefix = 'projects.' + project.slug + '.';
      const rows = [];
      for (const field of ['title','category','date','status','role','tagline','summary','problem','team'])
        if (project[field]) rows.push(prefix + field + '\t' + project[field]);
      for (const field of ['contributions','outcomes','tools','skills','constraints'])
        (project[field] || []).forEach((value,i) => rows.push(prefix + field + '.' + i + '\t' + value));
      project.links.forEach((link,i) => rows.push(prefix + 'links.' + i + '.label\t' + link.label));
      return sorted(rows);
    };
    for (const slug of run.slugs) {
      const project = PROJECTS.find(p => p.slug === slug);
      assert(project, 'unknown project ' + slug);
      const insert = '[data-insert="' + slug + '"]';
      await load(run, page, '/projects/' + slug);
      const head = await facts(insert + ' .insert-head');
      const neighbours = await facts(insert + ' .insert-foot');
      const parts = [];
      for (let i = 0; i < 5; i++) {
        await page.locator(insert + ' .insert-index a').nth(i).click();
        await page.locator(insert + ' .printed-parts[data-part="' + i + '"]:not(.insert-turning)').waitFor();
        parts[i] = await facts(insert + ' .insert-part[data-track="' + i + '"]');
        assert(parts[i].length, slug + ' empty printed part ' + (i + 1));
      }
      const ownRows = sorted([...head, ...parts.flat()].filter(row => row.startsWith('projects.' + slug + '.')));
      assert.deepEqual(ownRows, canonical(project), slug + ': printed canonical key and text coverage');
      await enter(run, page, '/?record=' + slug + '&track=3');
      await page.locator(insert + '[data-home="true"]').waitFor();
      assert.deepEqual(await facts(insert + ' .insert-head'), head, slug + ' sleeve header');
      assert.deepEqual(await facts(insert + ' .insert-foot'), neighbours, slug + ' sleeve navigation');
      // Work is last so its screenshot and geometry use the settled, visible Work panel.
      for (const i of [0,1,3,4,2]) {
        await page.locator(insert + ' [role="tab"]').nth(i).click();
        const selected = insert + ' .sleeve-parts:not(.insert-turning) [role="tabpanel"][data-track="' + i + '"]:not([hidden])';
        await page.locator(selected).waitFor();
        assert.deepEqual(await facts(selected), parts[i], slug + ': visible part ' + (i + 1) + ' keys and exact text');
      }
      const panel = page.locator('[role="tabpanel"]:visible'); await panel.evaluate(n => n.scrollTop = 0);
      const fit = await panel.evaluate(n => {
        const p = n.getBoundingClientRect(), own = n.querySelector('[data-own],.liner-bands'), r = own.getBoundingClientRect();
        const pictures = [...own.querySelectorAll('svg,canvas')].filter(x => x.getBoundingClientRect().width > 0).map(x => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 20 && b.left >= p.left - 1 && b.right <= p.right + 1; });
        return r.width > 0 && r.left >= p.left - 1 && r.right <= p.right + 1 && pictures.every(Boolean) && n.scrollWidth <= n.clientWidth;
      });
      assert(fit, `${slug}: composed element collapsed or wider than part box`);
      const file = `E5d-${slug}-part3.png`; await frame(run, page, file); files.push(file); comparisons.push(`${slug}: exact plain/sleeve data-fact set; composition fits width`);
    }
    await load(run, page, '/about');
    const plainLayers = [];
    for (let i = 1; i <= 3; i++) plainLayers.push(await facts('[data-about-sheet] [data-tea-layer="' + i + '"]'));
    const profile = sorted([
      ...['name','chineseName','targetRole'].map(key => 'profile.' + key + '\t' + PROFILE[key]),
      ...['capabilities','about'].flatMap(key => PROFILE[key].map((text,i) => 'profile.' + key + '.' + i + '\t' + text)),
    ]);
    assert.deepEqual(sorted(plainLayers.flat()), profile, 'printed About canonical key and text coverage');
    await enter(run, page, '/?about=1');
    const tea = '[data-tea-text]:not([data-sipping="true"])[data-home="true"]';
    await require('./direction13.cjs').teaReady(page);
    for (let i = 0; i < 4; i++) {
      if (i) await page.locator(tea + ' [data-tea-select="' + i + '"]').click();
      const visible = tea + '[data-layer="' + (i+1) + '"] [data-tea-layer="' + (i+1) + '"]:not([inert])';
      await page.locator(visible).waitFor();
      assert.deepEqual(await facts(visible), plainLayers[i] || [], 'profile visible layer ' + (i+1));
    }
    comparisons.push('profile: exact plain/tea data-fact set');
    done(run, 'E5d-six-compositions', files, { how: comparisons.join('; ') });
    const file = 'L3-fact-sets.txt'; require('node:fs').writeFileSync(path.join(run.out, file), comparisons.join('\n') + '\n');
    done(run, 'L3-fact-sets', file, { how: 'Exact data-fact keys and unmodified strings; all six records and profile' });
  }));
}
function selfCheck() {
  require('./direction13.cjs').selfCheck();
  require('./amendment07.cjs').selfCheck();
  require('./amendment16.cjs').selfCheck();
  require('./comparisons.cjs').selfCheck();
  assert.equal(new Set(ids()).size, ids().length);
  assert.equal(sequenceFiles('SEQ-part').length, 7);
  assert.equal(sequenceFiles('SEQ-sleeve-open-reduced').length, 4);
  assert.equal(sequenceFiles('SEQ-sleeve-open').length, 163);
  assert.equal(steps(2400, 60).length, 41);
  assert.equal(steps(2400, 60).at(-1), 2400);
  assert(wanted({ only: ['SEQ-sleeve-open'] }, 'SEQ-sleeve-open'));
  assert(!wanted({ only: ['SEQ-part'] }, 'SEQ-tea-open'));
  assert.deepEqual(SIZES.V16, [1920, 1080]);
}
module.exports = { ids, register, capture, selfCheck, sequenceFiles };

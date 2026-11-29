// capture-v4: everything on the canvas stage (`[data-nd-stage]`): E1 ready, E2, E3, E4, the vinyl
// road (E5a-d, E10, L1), E11 and L5, E12, the sequences and the extras. Inputs are real mouse and
// keys as direction-03 §7 lists them. A missing hook throws `Absent`, never a crash.
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const { STAGE, SOFTWARE, sleep, Absent, withPage, goto, load, calm, scan, brief, healthy, frame: captureFrame, shot, changed, done, absent, missing, line, wanted } = require('./lib.cjs');

/** A page on the stage. `Absent` at once when the build has none; an error (missing) when `/` could not be read. Settled once, by the probe. */
function onStage(run, browser, size, theme, fn) {
  if (run.stage === 'absent') throw new Absent(run.stageWhy);
  if (run.stage !== 'present') throw new Error(run.stageWhy);
  return withPage(run, browser, size, theme, {}, fn);
}

/** Load a stage URL and wait until the scene is ready and Arrive has ended. */
async function enter(run, page, url = '/') {
  await load(run, page, url);
  await page.waitForSelector(STAGE, { state: 'attached', timeout: 120000 });
  const ready = await page.locator(STAGE).getAttribute('data-ready');
  if (ready === null) throw new Absent('the stage has no data-ready hook');
  await page.waitForSelector(`${STAGE}[data-ready="true"]`, { timeout: 120000 });
  await page.evaluate(() => window.__nd.scene.setWeather('clear', { instant: true }));
  await calm(page);
}

/** A scene object's point in the viewport, from `__nd.scene.anchors().objects` (canvas px) plus the canvas's own corner. */
async function point(page, names, dy = 0) {
  const p = await page.evaluate(([sel, list]) => {
    const scene = window.__nd && window.__nd.scene;
    const canvas = document.querySelector(`${sel} canvas`);
    if (!scene || !scene.anchors || !canvas) return null;
    const objects = scene.anchors().objects || {};
    const name = list.find((n) => objects[n]);
    if (!name) return null;
    const r = canvas.getBoundingClientRect();
    return { x: r.left + objects[name].x, y: r.top + objects[name].y, name };
  }, [STAGE, names]);
  if (!p) throw new Absent(`window.__nd.scene.anchors().objects has none of ${names.join(', ')}`);
  return { ...p, y: p.y + (p.name.startsWith('sleeveTop') ? dy : 0) };
}
// The seat anchor belongs to a stable hit region; a lifted top edge can cross other sleeves.
const sleevePoint = (page, n) => point(page, [`sleeve-${n}`]);
const expectShot = (want) => (d) => (want instanceof RegExp ? want.test(d.shot || '') : d.shot === want) || `data-shot is ${d.shot}, expected ${want}`;

/** Enlarge the original pixels, not another animation frame; bound the label from deck anchors. */
async function labelCrop(run, page, sourceId, id) {
  if (!wanted(run, id)) return;
  const source = run.items.get(sourceId);
  if (source?.status !== 'captured') { missing(run, id, 'label source was not captured'); return; }
  const anchors = await page.evaluate(() => {
    const o = window.__nd.scene.anchors().objects, r = document.querySelector('.needle-canvas').getBoundingClientRect();
    return { min: o.deckMin, max: o.deckMax, centre: o.platter, x: r.left, y: r.top };
  });
  if (!anchors.min || !anchors.max || !anchors.centre) throw new Absent('deckMin/deckMax/platter anchors are unavailable');
  const image = sharp(path.join(run.out, source.file)), { width, height } = await image.metadata();
  const w = Math.ceil((anchors.max.x - anchors.min.x) * .32), h = Math.ceil(w * .7);
  const left = Math.max(0, Math.floor(anchors.x + anchors.centre.x - w / 2)), top = Math.max(0, Math.floor(anchors.y + anchors.centre.y - h / 2));
  const clip = { left, top, width: Math.min(w, width - left), height: Math.min(h, height - top) }, file = id + '.png';
  if (clip.width <= 0 || clip.height <= 0) throw new Error('label crop lies outside the frame');
  await image.extract(clip).resize(clip.width * 4, clip.height * 4, { kernel: 'nearest' }).toFile(path.join(run.out, file));
  done(run, id, file, { source: sourceId, capturedAt: source.capturedAt, anchors, clip, scale: 4, how: '400% nearest-neighbour crop of the same frame, centred on platter and sized from deckMin/deckMax' });
}

/** E3: MAIN, CLEAR, 10 s idle, the pointer never on the page. At V16 it also keeps what L2 needs. */
async function rest(run, browser, size, theme) {
  await onStage(run, browser, size, theme, async (page) => {
    if (size === 'V16') await page.clock.install();
    await enter(run, page);
    const held = await page.evaluate(() => { const s = window.__nd && window.__nd.scene; if (!s || !s.setWeather) return false; s.setWeather('clear', { instant: true }); return true; });
    if (!held) throw new Absent('window.__nd.scene.setWeather is not exposed');
    await page.mouse.move(-100, -100);
    const idleStart = Date.now();
    let quietSince = idleStart;
    while (Date.now() - quietSince < 10000) {
      if ((await scan(page)).busy === 'true') quietSince = Date.now();
      if (Date.now() - idleStart > 45000) throw new Error('E3 never stayed idle for ten continuous seconds');
      await sleep(120);
    }
    const d = await scan(page);
    if (!d.shot || !d.weather || d.busy === null) throw new Absent('the stage lacks data-shot, data-weather or data-busy');
    if (d.shot !== 'MAIN') throw new Error(`data-shot is ${d.shot} after 10 s idle on /, expected MAIN`);
    if (d.weather && !/^clear$/i.test(d.weather)) throw new Error(`data-weather is ${d.weather} after 10 s idle, expected CLEAR`);
    // Steam is an occluder: E3 and both ID masks must hold exactly the same animation frame.
    if (size === 'V16') await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000));
    await shot(run, page, `E3-main-${size}-${theme}`, '/ loaded, Arrive over, weather held CLEAR by __nd.scene.setWeather("clear", { instant: true }); pointer at (-100, -100), ten continuous seconds idle' + (size === 'V16' ? '; capture clock then held for E3 and both L2 masks' : ''));
    if (size === 'V16' && theme === 'dark') await labelCrop(run, page, 'E3-main-V16-dark', 'E3-label-V16-dark');
    if (size !== 'V16') return;
    run.l2[theme] = await page.evaluate((sel) => {
      const scene = window.__nd && window.__nd.scene;
      const canvas = document.querySelector(`${sel} canvas`);
      const r = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0 };
      const cs = getComputedStyle(document.documentElement);
      const tokens = {};
      for (const p of cs) if (p.startsWith('--nd-')) tokens[p.slice(5).replace(/-/g, '').toLowerCase()] = cs.getPropertyValue(p).trim();
      let slabTop = null, box = null;
      try { slabTop = scene.anchors().slabTop || null; } catch { /* hook not there */ }
      try { const b = scene.info().boxes.slab; box = b.px || b; } catch { /* hook not there */ }
      if (!scene?.mask || !canvas) throw new Error('L2 needs the scene slab and slab-lit masks');
      if (r.left !== 0 || r.top !== 0 || canvas.width !== innerWidth || canvas.height !== innerHeight) throw new Error('L2 mask must match the frame pixel grid');
      const masks = {};
      try {
        for (const name of ['slab', 'slab-lit']) { scene.mask(name); masks[name] = canvas.toDataURL('image/png').split(',')[1]; }
      } finally { scene.mask(false); }
      return { tokens, offset: { x: r.left, y: r.top }, slabTop, box, masks };
    }, STAGE);
    for (const [name, data] of Object.entries(run.l2[theme].masks)) {
      const file = `L2-source-${name}-V16-${theme}.png`;
      fs.writeFileSync(path.join(run.out, file), Buffer.from(data, 'base64'));
      run.l2[theme].masks[name] = path.join(run.out, file);
      run.extras.push({ file, of: 'L2-lamp', what: `Scene object-ID ${name} mask immediately after E3; same camera and pixel grid` });
    }
    for (const frame of ['a', 'b']) {
      if (frame === 'b') await page.clock.runFor(2000);
      const id = `E3-idle-${frame}-V16-${theme}`;
      const idle = await page.evaluate(() => ({ ms: performance.now(), turn: window.__nd.scene.info().turn, boxes: window.__nd.scene.info().boxes }));
      await shot(run, page, id, 'MAIN idle, no input; clock held for each frame, exactly 2000 ms between a and b', { timed: true });
      Object.assign(run.items.get(id), { idle });
    }
  });
}

/** E4: the pointer over the crate. */
async function hover(run, browser) {
  await onStage(run, browser, 'V16', 'dark', async (page) => {
    await enter(run, page);
    const crate = await point(page, ['crate']);
    await page.mouse.move(crate.x, crate.y, { steps: 12 });
    await sleep(500);
    if (await page.locator('[data-device="pointer-tag"]').count()) throw new Error('E4 still has a floating pointer tag');
    await shot(run, page, 'E4-hover-crate-V16-dark', `MAIN at rest, then the real mouse moved onto the crate at (${Math.round(crate.x)}, ${Math.round(crate.y)}), anchors().objects.crate, and held there`);
  });
}

/** E1's second frame: the loading screen at its ready state, the ring whole. */
async function loadingReady(run, browser) {
  await onStage(run, browser, 'V16', 'dark', async (page) => {
    await page.clock.install({ time: new Date(0) });
    await page.clock.pauseAt(new Date(1000));
    await load(run, page, '/', 'commit');
    // Step real loading callbacks, then hold READY so screenshot latency cannot start Arrive.
    const deadline = Date.now() + 30000;
    let ready = false;
    while (Date.now() < deadline && !ready) {
      await page.clock.runFor(16);
      ready = await page.evaluate(() => /READY/.test(document.querySelector('[data-device="lead-in"]')?.textContent || ''));
      if (!ready) await sleep(16);
    }
    if (!ready) throw new Absent('no [data-device="lead-in"] node read READY within 30 s of navigation: the lead-in ring is not built');
    const held = await page.evaluate(() => {
      const stage = document.querySelector('[data-nd-stage]');
      return stage?.dataset.ready === 'false' && stage.dataset.busy === 'false' && /READY/.test(stage.querySelector('[data-device="lead-in"]')?.textContent || '');
    });
    if (!held) throw new Error('READY ended before the capture clock paused; no loading-ready frame');
    await shot(run, page, 'E1-loading-ready-V16-dark', 'First visit to /; capture clock paused on the real READY lead-in, before data-ready and Arrive; still busy guard retained', { timed: true });
  });
}

/** E2: Arrive at 0, 1.0 and 2.0 s after the stage turns ready, one theme. */
async function arrive(run, browser, theme) {
  await onStage(run, browser, 'V16', theme, async (page) => {
    await load(run, page, '/', 'commit');
    await page.waitForSelector(`${STAGE}[data-ready="true"]`, { timeout: 120000 });
    const t0 = Date.now();
    for (const ms of [0, 1000, 2000]) {
      await sleep(Math.max(0, t0 + ms - Date.now()));
      const at = Date.now() - t0;
      await shot(run, page, `E2-arrive-${String(ms).padStart(4, '0')}-V16-${theme}`, `First visit to /, no input; screenshot requested ${at} ms after data-ready turned "true" (Arrive starts on ready; nominal ${ms} ms)`, { timed: true });
    }
  });
}

/**
 * The vinyl road by real inputs, to the deck or (with `ids.d`) on to the notes and back to MAIN.
 * `ids`: the evidence ID to write at each point ({ main, a, b, c, d, back }, any may be left out).
 * `log`: L1's lines; with it every input also gets a frame after it and the share of pixels changed.
 */
async function road(run, browser, size, theme, slug, ids, log) {
  await onStage(run, browser, size, theme, async (page) => {
    if (log) await require('./arrival.cjs').watchArrival(page);
    await enter(run, page);
    if (log) {
      run.arrival = await require('./arrival.cjs').readArrival(page);
      const timing = `First paint → ready: ${Math.round(run.arrival.paintToReady)} ms; first paint → Arrive end: ${Math.round(run.arrival.paintToArriveEnd)} ms; inputs: ${run.arrival.inputs}. Measured on the page's performance clock, fresh visit, no input.`;
      log.push(timing, ''); run.notes.push(timing);
    }
    const n = run.slugs.indexOf(slug);
    let [k, inputs, prev] = [0, 0, null];
    const frame = async (label) => {
      if (!log) return null;
      const file = `L1-${String(k++).padStart(2, '0')}-${label}-${size}-${page.nd.tag}.png`;
      const { meta } = await captureFrame(run, page, file);
      run.extras.push({ file, of: 'L1-input-log', what: `the frame after "${label}"`, ...meta });
      return file;
    };
    const head = () => page.evaluate(() => { const h = document.querySelector('[data-device*="arm" i] [data-part="head"]'); return h ? Math.round(h.getBoundingClientRect().left) : null; });
    /** One input: act, wait out `busy`, log what changed, then hold the road to what §7 says it shows. */
    const step = async (label, input, counted, act, expect, mid) => {
      const [h0, d0] = [await head(), await scan(page)];
      await act();
      if (mid) await mid();
      await calm(page);
      const [h1, d1] = [await head(), await scan(page)];
      const file = await frame(label);
      if (log) {
        const share = await changed(run, prev, file);
        log.push(
          '',
          counted ? `### Input ${++inputs}: ${input}` : `### Pointer move, not counted as an input: ${input}`,
          `- before: \`${prev}\` | ${brief(d0)}`,
          `- after: \`${file}\` | ${brief(d1)}`,
          `- pixels changed: ${(share * 100).toFixed(1)}% of the frame${share >= 0.03 ? '' : counted ? ' (UNDER the 3% of test 9)' : ''}`,
          `- arm scale's head (\`[data-device*="arm"] [data-part="head"]\`): ${h0 === null || h1 === null ? 'not found' : h0 === h1 ? `did not move (x ${h0})` : `moved, x ${h0} to ${h1}`}`,
        );
        prev = file;
      }
      const ok = expect(d1);
      if (ok !== true) throw new Error(`after ${input}: ${ok}`);
    };
    prev = await frame('main');
    if (log) log.push(`Start: MAIN at rest after Arrive, \`${prev}\` | ${brief(await scan(page))}`);
    if (ids.main) await shot(run, page, ids.main, 'MAIN at rest after Arrive, before any input');
    const crate = await point(page, ['crate']);
    await step('crate-open', `mouse click on the crate at (${Math.round(crate.x)}, ${Math.round(crate.y)})`, true, () => page.mouse.click(crate.x, crate.y), expectShot('CRATE'));
    if (ids.a) await shot(run, page, ids.a, 'CRATE after the first input');
    await step('choose', `key ${n + 1}: choose ${slug}`, true, () => page.keyboard.press(String(n + 1)), (d) => (d.shot === 'SLEEVE' && d.url.includes(`record=${slug}`)) || `expected SLEEVE; got ${d.shot}`, ids.b && (async () => {
      await sleep(1200); await shot(run, page, ids.b, '1,200 ms after choosing the sleeve', { timed: true });
    }));
    await page.waitForSelector('[data-sleeve-insert][data-home="true"]');
    if (ids.c) await shot(run, page, ids.c, 'Two inputs: crate, then record; sleeve at rest on part 1');
    if (log) log.push('', `**Inputs from MAIN to project content: ${inputs}**`, `No further input: cover opens and insert rests; ${brief(await scan(page))}`);
    if (!ids.d) return;
    const row = page.locator(`.notes-record-row[href="/projects/${slug}"]`);
    const listReady = async () => {
      await page.waitForURL(url => url.pathname === '/projects' && !url.search);
      await row.waitFor({ state: 'visible' });
      const links = await page.locator('main .notes-record-row').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
      if (JSON.stringify(links) !== JSON.stringify(run.slugs.map(s => '/projects/' + s))) throw new Error('project listing differs from canonical catalogue');
    };
    const sleeveReady = async part => {
      await page.waitForURL(url => url.pathname === '/' && url.searchParams.get('record') === slug && Number(url.searchParams.get('track') || 1) === part);
      const panel = page.locator(`[data-insert="${slug}"][data-home="true"] [role="tabpanel"][data-track="${part - 1}"]:not([hidden])`);
      await panel.waitFor({ state: 'visible' });
      await calm(page); // The home panel precedes its finite word-writing animation.
      if (!await panel.evaluate(node => node.scrollTop === 0 && node.innerText.trim().length > 0)) throw new Error('empty or scrolled sleeve part ' + part);
    };
    const deskReady = async () => {
      await page.waitForURL(url => url.pathname === '/' && !url.search);
      await page.locator('[data-nd-stage][data-ready="true"][data-busy="false"][data-shot="MAIN"]').waitFor();
    };
    const projects = d => (d.url === '/projects' && !d.stage) || 'expected project listing, got ' + brief(d);
    const desk = () => page.locator('[data-bar-band="desk"]').click({ noWaitAfter: true });
    const film = async (name, input, act, wait, expect) => {
      const id = moment => `SEQ-${name}-${moment}-V16-dark`;
      await shot(run, page, id('start'), 'Before ' + input);
      let time;
      await step(name, input, true, async () => { time = Date.now(); await act(); }, expect, async () => {
        await sleep(Math.max(0, time + 350 - Date.now()));
        await shot(run, page, id('half'), `Observed ${Date.now() - time} ms after ${input}, requested 350 ms`, { timed: true });
        await wait();
      });
      await shot(run, page, id('end'), 'Settled destination after ' + input);
    };
    await step('part-2', 'ArrowDown', true, () => page.keyboard.press('ArrowDown'), expectShot('SLEEVE'), () => sleeveReady(2));
    await film('sleeve-to-projects', 'Escape from sleeve to project listing', () => page.keyboard.press('Escape'), listReady, projects);
    await film('projects-to-desk', 'Click DESK on project listing', desk, deskReady, expectShot('MAIN'));
    await step('list-open', 'Click PROJECTS', true, () => page.locator('[data-bar-band="projects"]').click(), projects, listReady);
    await step('list-to-sleeve', 'Click the canonical row for ' + slug, true, () => row.click(), expectShot('SLEEVE'), () => sleeveReady(1));
    await step('part-3', 'Key 3 for the third part of ' + slug, true, () => page.keyboard.press('3'), expectShot('SLEEVE'), () => sleeveReady(3));
    const third = await page.evaluate(() => {
      const state = window.__nd.scene.info();
      return { record: state.sleeve.record, part: state.part, arc: state.sleeve.arc, home: state.sleeve.insertHome };
    });
    if (third.record !== n || third.part !== 2 || Math.abs(third.arc) > .01 || !third.home) throw new Error('E5d scene not on the third stop: ' + JSON.stringify(third));
    if (log) log.push('', 'E5d settled at the third stop: ' + JSON.stringify(third));
    await shot(run, page, ids.d, 'Same canonical record opened from the project listing, third part visible and settled at scrollTop 0');
    await step('sleeve-to-desk', 'Click DESK from part 3', true, desk, expectShot('MAIN'), deskReady);
    const printed = await page.evaluate(() => {
      const info = window.__nd.scene.info();
      return { saved: sessionStorage.getItem('nd-last-record'), front: info.crateFront, discs: info.sleeve.discs };
    });
    if (printed.saved !== String(n) || printed.front !== n || printed.discs !== 1) throw new Error('wrong restored pressing: ' + JSON.stringify(printed));
    if (log) log.push('', 'Restored pressing ' + slug + ': ' + JSON.stringify(printed) + '. Inspect the printed platter label in the same-frame E10 crop.');
    if (ids.back) await shot(run, page, ids.back, 'DESK from E5d part 3, same pressing at the front of the crate and one visible disc on the platter');
    if (ids.back === 'E10-back-main-V16-dark' && wanted(run, 'E10-label-V16-dark')) {
      await labelCrop(run, page, ids.back, 'E10-label-V16-dark');
      const source = run.items.get(ids.back), crop = run.items.get('E10-label-V16-dark');
      if (!crop.clip) throw new Error('E10 same-frame label crop missing');
      const file = 'E10-platter-label-native-V16-dark.png';
      await sharp(path.join(run.out, source.file)).extract(crop.clip).png().toFile(path.join(run.out, file));
      run.extras.push({file, of: ids.back, source: source.file, clip: crop.clip, scale: 1, what: 'native 100% printed-label crop'});
    }
  });
}

/** Read only the open answer, not the hidden answers or the rest of the stage. */
const askState = (page) => page.evaluate(() => {
  const pressed = document.querySelector('[data-question][aria-expanded="true"]');
  const answer = document.querySelector('.notes-answer:not([hidden])');
  return { q: pressed?.dataset.question, url: location.pathname + location.search,
    question: pressed?.querySelector('span:last-child')?.textContent ?? null,
    text: answer?.innerText ?? document.querySelector('[role="status"]')?.textContent ?? '',
    facts: [...(answer?.querySelectorAll('[data-fact]') ?? [])].map(n => n.textContent),
    visibleFacts: [...(answer?.querySelectorAll('[data-fact]') ?? [])].map(n => n.innerText),
    complete: Boolean(answer) && document.querySelector('[data-nd-stage]')?.dataset.answerWriting === 'false' && [...answer.querySelectorAll('[data-answer-word]')].every(n => getComputedStyle(n).visibility === 'visible') };
});
const key = async (page, k, want) => {
  await page.keyboard.press(k);
  await calm(page);
  if (!want) return;
  const ok = expectShot(want)(await scan(page));
  if (ok !== true) throw new Error(`after key ${k}: ${ok}`);
};
const askIds = theme => ['1-rest', '2-rising', '3-ready', '4-answer'].map(state => `E11-${state}-V16-${theme}`);

/** Four ordered frames; only the part-risen frame is exempt from the busy guard. */
async function askFrames(run, browser, theme) {
  await onStage(run, browser, 'V16', theme, async page => {
    await page.clock.install();
    await enter(run, page);
    const ids = askIds(theme);
    await page.mouse.move(-100, -100);
    await shot(run, page, ids[0], 'MAIN at rest; gourd on the table, before any click');
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
    await page.locator('[data-gourd-hit]').click({ force: true });
    await page.clock.runFor(1000);
    const phase = await page.locator(STAGE).getAttribute('data-ask-phase');
    if (phase === 'ready') throw new Error('figure was already ready at 1000 ms; not a part-risen frame');
    await shot(run, page, ids[1], 'Gourd clicked; capture clock held 1000 ms later, figure part-risen. Busy guard exempt: ordered transition frame.', { timed: true, sequence: true });
    await page.clock.runFor(1600);
    if (await page.locator(STAGE).getAttribute('data-ask-phase') !== 'ready') throw new Error('figure did not rise to ready');
    await shot(run, page, ids[2], 'Figure risen with its interface, 2600 ms after the gourd click; clock held', { timed: true });
    for (const q of (theme === 'dark' ? [0, 1, 2] : [0])) {
      if (q) {
        await page.locator('[data-ask-return]').click({ force: true });
        await page.clock.runFor(1000);
        await page.locator(`[data-question="${q}"]`).waitFor({ state: 'visible' });
      }
      await page.locator(`[data-question="${q}"]`).click({ force: true });
      // Advance the held clock until the site's write-in hook and every word agree.
      let answer;
      for (let elapsed = 0; elapsed < 3000; elapsed += 100) {
        await page.clock.runFor(100);
        answer = await askState(page);
        if (answer.complete) break;
      }
      if (!answer?.complete || !answer.question || !answer.facts.length || answer.facts.some((text, i) => text !== answer.visibleFacts[i] || !run.facts.has(text))) throw new Error(`question ${q + 1}: answer incomplete or not equal to its fact strings`);
      console.log(`PASS gourd-answer-${q + 1}-${theme} complete; ${answer.facts.length} exact fact strings`);
      let file;
      if (q === 0) {
        await shot(run, page, ids[3], 'First question clicked; open answer, verbatim; figure re-formed', { timed: true });
        file = run.items.get(ids[3]).file;
      } else {
        file = `L5-question-${q + 1}-V16-dark.png`;
        const { meta } = await captureFrame(run, page, file, { timed: true });
        run.extras.push({ file, of: 'L5-ask', what: `Gourd question ${q + 1} answered`, ...meta });
      }
      if (theme === 'dark') run.l5.push({ ...answer, inputs: q ? `back to questions, then question ${q + 1}` : 'click gourd, then question 1', frames: [file] });
    }
  });
}

/** L5 keeps the answer's complete visible text beside independently read source strings. */
function writeAsk(run) {
  const item = run.items.get('L5-ask');
  if (item.status !== 'pending') return;
  const lines = ['# L5: three questions put to the gourd', '', `Run ${run.name}. Question and answer text below are verbatim DOM reads. Source strings are independently read from lib/projects/catalog.ts and lib/portfolio/profile.ts.`, ''];
  const pre = s => `<pre>${s.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`;
  for (const [i, q] of run.l5.entries()) {
    lines.push(`## Question ${i + 1}`, '', pre(q.question), '', pre(q.text), '', `Inputs: ${q.inputs}. URL: ${q.url}. Frames: ${q.frames.join(', ')}.`, '', '| Answer fact string | Source | Source string |', '|---|---|---|');
    for (const s of q.facts) {
      const source = run.facts.get(s), cell = s.replace(/\|/g, '\\|').replace(/\n/g, '<br>');
      lines.push(`| ${cell} | ${source?.join(', ') ?? 'NOT IN THE FACT FILES'} | ${source ? cell : 'NO MATCH'} |`);
    }
    if (!q.facts.length) lines.push('| No fact string; see answer/unavailable text above | — | — |');
    lines.push('');
  }
  fs.writeFileSync(path.join(run.out, 'L5-ask.md'), lines.join('\n'));
  if (run.l5.length !== 3) {
    missing(run, 'L5-ask', `only ${run.l5.length} of three questions recorded`);
    item.diagnosticFile = 'L5-ask.md';
  } else done(run, 'L5-ask', 'L5-ask.md', { how: 'Three gourd questions and answers, verbatim, beside their fact-file sources', questions: 3 });
}

const lightIds = ['E13-lantern-left-V16-dark', 'E13-lantern-right-V16-dark'];
async function lightFrames(run, browser) {
  await onStage(run, browser, 'V16', 'dark', async page => {
    await page.clock.install();
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame;
      window.requestAnimationFrame = callback => raf(t => { window.__lightLast = t; callback(window.__lightTime ?? t); });
    });
    await enter(run, page);
    await page.mouse.move(-100, -100);
    if (!await page.evaluate(() => Boolean(window.__nd.scene.holdLantern && window.__nd.scene.mask))) throw new Absent('E13 needs holdLantern and slab mask hooks');
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
    await page.evaluate(() => {
      window.__lightTime = window.__lightLast;
      Object.defineProperty(performance, 'now', { configurable: true, value: () => window.__lightTime });
      for (const animation of document.getAnimations()) animation.pause();
    });
    const centroids = [], turns = [];
    for (const [i, degrees] of [-7, 7].entries()) {
      await page.evaluate(degrees => window.__nd.scene.holdLantern(degrees), degrees);
      // Run the invalidated draw, but give every animation the same frozen scene timestamp.
      await page.clock.runFor(32);
      turns.push(await page.evaluate(() => window.__nd.scene.info().turn));
      if (i === 1) require('node:assert/strict').deepEqual(turns[0], turns[1], 'E13 record must not move');
      const mask = await page.evaluate(() => {
        const scene = window.__nd.scene;
        try { scene.mask('slab'); return document.querySelector('.needle-canvas').toDataURL().split(',')[1]; }
        finally { scene.mask(false); }
      }, degrees);
      const file = `E13-mask-${i + 1}-V16-dark.png`;
      fs.writeFileSync(path.join(run.out, file), Buffer.from(mask, 'base64'));
      run.extras.push({ file, of: 'E13', what: 'Visible slab part-ID mask at held swing endpoint' });
      await shot(run, page, lightIds[i], `MAIN held at the same animation time; only holdLantern(${degrees}) changed; weather CLEAR, pointer outside`, { timed: true });
      const centroid = await require('./lamp.cjs').poolCentroid(path.join(run.out, run.items.get(lightIds[i]).file), path.join(run.out, file));
      centroids.push(centroid);
      Object.assign(run.items.get(lightIds[i]), { degrees, centroid });
    }
    const [a, b] = centroids, dx = b.x - a.x, dy = b.y - a.y;
    if (Math.hypot(dx, dy) < 0.01) for (const id of lightIds) missing(run, id, 'lantern endpoint frames show no pool movement');
    run.notes.push(`E13 pool centroid (linear luminance above the slab median, excess-weighted): left (${a.x.toFixed(2)}, ${a.y.toFixed(2)}) → right (${b.x.toFixed(2)}, ${b.y.toFixed(2)}); shift ${Math.hypot(dx, dy).toFixed(2)} px (dx ${dx.toFixed(2)}, dy ${dy.toFixed(2)}). Same frozen clock for both frames; only lantern angle changed.`);
  });
}

async function darkDefault(run, browser) {
  await withPage(run, browser, 'V16', 'dark', { emptyStorage: true }, async page => {
    await load(run, page, '/');
    const d = await page.evaluate(() => ({ stored: localStorage.getItem('nd-theme'), theme: document.documentElement.dataset.theme }));
    run.darkDefault = { ...d, pass: d.stored === null && d.theme === 'dark' };
  });
}

/** E12 is read off the turning canvas label, not a removed now-playing DOM caption. */
async function nowPlaying(run, browser, slug) {
  await onStage(run, browser, 'V16', 'dark', async page => {
    await page.clock.install();
    await enter(run, page);
    await enter(run, page, `/?record=${slug}`);
    await page.mouse.move(-100, -100);
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
    const turns = [];
    for (const n of [1, 2]) {
      if (n === 2) await page.clock.runFor(2000);
      const turn = await page.evaluate(() => window.__nd.scene.info().turn);
      if (!turn || typeof turn.phase !== 'number') throw new Absent('E12 needs info().turn');
      turns.push(turn);
      const id = `E12-turn-${n}-V16-dark`;
      await shot(run, page, id, `${slug} on the deck; canvas label title/author, no DOM caption. Clock held for capture ${n}; exactly 2000 ms between frames. Lettering is for visual inspection, not an automated text claim.`, { timed: true });
      Object.assign(run.items.get(id), { turn, intervalMs: n === 2 ? 2000 : 0 });
    }
    if (turns[1].count <= turns[0].count) for (const n of [1, 2]) missing(run, `E12-turn-${n}-V16-dark`, 'disc did not complete a turn between E12 frames');
  });
}

// direction-03 §4's rows, in one session from MAIN. [row, its Time in ms, the input, data-shot after, extra timed frames].
// Loading and Arrive are E1 and E2; Record to the deck is inside Choose (its `landing` frame); Weather is the extras' awning.
const SEQUENCES = [
  ['crate-open', 400, 'click:crate', 'CRATE'],
  ['browse', 120, 'ArrowDown', 'CRATE'],
  ['choose', 2700, 'Enter', 'SLEEVE', [['landing', 1200]]],
  ['arm-cursor', 120, 'ArrowDown', 'DECK'],
  ['needle-drop', 400, 'Enter', /^T[1-5]$/],
  ['track-to-track', 400, 'ArrowRight', /^T[1-5]$/],
  ['back-track-deck', 300, 'Escape', 'DECK'],
  // Amendment 07: half is observed at step 6 of 12, never guessed from mount latency.
  ['open-notes', 1000, 'f', null],
  ['back-notes-deck', 1000, 'Escape', 'DECK'],
  ['back-deck-crate', 700, 'Escape', 'CRATE'],
  ['back-crate-main', 700, 'Escape', 'MAIN'],
  ['ask-open', 2600, 'q', 'ASK'],
  ['ask-answer', 900, 'Enter', 'ASK'],
  ['ask-close', 400, 'Escape', 'MAIN'],
  ['theme', 240, 'click:theme', 'MAIN'],
];
const retiredSequences = new Set(['open-notes', 'back-notes-deck', 'track-to-track', 'needle-drop', 'arm-cursor', 'back-track-deck']);
const seqAliases = Object.fromEntries([
  ['loading', ['E1-first-paint-V16-dark', 'SEQ-loading-held-V16-dark', 'E1-loading-ready-V16-dark']],
  ['arrive', ['E2-arrive-0000-V16-dark', 'E2-arrive-1000-V16-dark', 'E2-arrive-2000-V16-dark']],
  ['record-to-deck', ['SEQ-choose-half-V16-dark', 'SEQ-choose-landing-V16-dark', 'SEQ-choose-end-V16-dark']],
].flatMap(([row, sources]) => ['start', 'half', 'end'].map((state, i) => [`SEQ-${row}-${state}-V16-dark`, sources[i]])));
const weatherIds = ['start', 'half', 'end'].map((state) => `SEQ-weather-${state}-V16-dark`);
const awningIds = Array.from({ length: 6 }, (_, i) => `EX-awning-build-${i + 1}-V16-dark`);
const pageSeqIds = () => ['about', 'about-return', 'projects', 'projects-return'].flatMap(row => ['start', 'half', 'end'].map(state => `SEQ-${row}-${state}-V16-dark`));
const seqIds = () => [...pageSeqIds(), ...SEQUENCES.flatMap(([row, , , , extra = []]) => ['start', 'half', ...extra.map(([label]) => label), 'end'].map((f) => `SEQ-${row}-${f}-V16-dark`))];

/** Every row: the frame before the input, at half its time, and after `busy` has ended, each timestamped. Also the extras' T1. */
async function sequences(run, browser) {
  await onStage(run, browser, 'V16', 'dark', async page => {
    const routes = { browse: '/?view=crate', choose: '/?view=crate', 'back-deck-crate': '/?record=tencentgames', 'back-crate-main': '/?view=crate', 'ask-answer': '/?ask=1', 'ask-close': '/?ask=1' };
    for (const [row, ms, input, want, extra = []] of SEQUENCES) {
      const id = f => `SEQ-${row}-${f}-V16-dark`;
      const ids = ['start', 'half', ...extra.map(([label]) => label), 'end'].map(id);
      if (row === 'back-deck-crate') {
        for (const i of ids) absent(run, i, 'Historical Escape-to-CRATE transition superseded by amendment 09 section 8. See SEQ-sleeve-to-projects and SEQ-projects-to-desk.');
        continue;
      }
      if (retiredSequences.has(row)) { for (const i of ids) absent(run, i, 'the view was retired by owner direction 09'); continue; }
      try {
        await enter(run, page, routes[row] || '/');
        await shot(run, page, id('start'), `Before the input of "${row}" (${input})`);
        const t0 = Date.now();
        if (input === 'click:crate') { const c = await point(page, ['crate']); await page.mouse.click(c.x, c.y); }
        else if (input === 'click:theme') await page.locator('.record-bar-panes').click();
        else await page.keyboard.press(input);
        for (const [label, at] of [['half', ms / 2], ...extra].sort((a, b) => a[1] - b[1])) {
          await sleep(Math.max(0, t0 + at - Date.now()));
          await shot(run, page, id(label), `Observed ${Date.now() - t0} ms after ${input}; requested ${at} ms`, { timed: true });
        }
        await calm(page);
        const d = await scan(page), ok = expectShot(want)(d);
        if (ok !== true) throw new Error(ok);
        await shot(run, page, id('end'), `After ${input}, ready and at home; ${Date.now() - t0} ms after input`);
        if (row === 'choose') await shot(run, page, 'EX-t1-V16-dark', 'Part 1 of the sleeve view; replaces the retired T1 shot');
      } catch (e) {
        for (const i of ids) if (run.items.get(i).status === 'pending') (e instanceof Absent ? absent : missing)(run, i, `${row}: ${line(e)}`);
      }
    }
  });
}

/** Real bar clicks, including full-document commits; 150ms is an observation, not an invented transition midpoint. */
async function pageSequences(run, browser) {
  await onStage(run, browser, 'V16', 'dark', async page => {
    for (const name of ['about', 'projects']) {
      try {
      await enter(run, page);
      for (const returning of [false, true]) {
        const row = name + (returning ? '-return' : ''), id = state => 'SEQ-' + row + '-' + state + '-V16-dark';
        const target = returning ? '/' : name === 'about' ? '/?about=1' : '/projects';
        const selector = returning ? '[data-bar] .record-bar-desk' : '[data-bar] a[href="' + target + '"]';
        await shot(run, page, id('start'), 'Before real bar click to ' + target);
        const t0 = Date.now();
        const commit = page.waitForURL(url => url.pathname + url.search === target, { waitUntil: 'domcontentloaded', timeout: 120000 }).then(() => null, error => error);
        await page.locator(selector).click({ noWaitAfter: true });
        await sleep(Math.max(0, t0 + 150 - Date.now()));
        const navigationError = await commit; if (navigationError) throw navigationError;
        await shot(run, page, id('half'), 'Real bar click to ' + target + '; requested +150ms, first committed document at +' + (Date.now() - t0) + 'ms; no page-transition animation', { timed: true });
        if (returning) {
          await page.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.ready === 'true', null, { timeout: 120000 });
          await page.evaluate(() => window.__nd.scene.setWeather('clear', { instant: true }));
        }
        await calm(page);
        await shot(run, page, id('end'), 'After real bar click to ' + target + '; document settled at +' + (Date.now() - t0) + 'ms');
      }
      } catch (e) {
        for (const id of pageSeqIds().filter(id => id.startsWith(`SEQ-${name}-`))) if (run.items.get(id).status === 'pending') missing(run, id, e);
      }
    }
  });
}

/** Extras: RAIN in MAIN, and the awning's three phases as it arrives. */
async function weather(run, browser) {
  await onStage(run, browser, 'V16', 'dark', async (page) => {
    await page.clock.install();
    await enter(run, page);
    const set = (state, instant) => page.evaluate(([s, i]) => { const scene = window.__nd && window.__nd.scene; if (!scene || !scene.setWeather) return false; scene.setWeather(s, { instant: i }); return true; }, [state, instant]);
    const is = (re) => page.waitForFunction(([sel, source]) => new RegExp(source, 'i').test(document.querySelector(sel).dataset.weather || ''), [STAGE, re], { polling: 'raf', timeout: 15000 });
    if (!(await set('rain', true))) throw new Absent('window.__nd.scene.setWeather is not exposed');
    await is('^rain$');
    await shot(run, page, 'EX-rain-main-V16-dark', 'MAIN, then __nd.scene.setWeather("rain", { instant: true }): full rain, held');
    await set('clear', true);
    await is('^clear$');
    await calm(page);
    await shot(run, page, weatherIds[0], 'Before requesting RAIN from held CLEAR');
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
    await set('rain', false);
    // Capture clock, not screenshot latency: six ordered samples of the planned 2600 ms build.
    const samples = [[awningIds[0], 400], [awningIds[1], 840], ['EX-awning-1-blueprint-V16-dark', 1200], [awningIds[2], 1280], [awningIds[3], 1720], [awningIds[4], 2160], [awningIds[5], 2600], ['EX-awning-2-wireframe-V16-dark', 2700], [weatherIds[1], 2800], ['EX-awning-3-object-V16-dark', 4300], [weatherIds[2], 5200]];
    let elapsed = 0;
    for (const [id, at] of samples) {
      await page.clock.runFor(at - elapsed); elapsed = at;
      await shot(run, page, id, `Capture clock held ${at} ms after RAIN COMING; amendment build sample`, { timed: true, sequence: true });
    }
  });
}

/** Does `/` mount the stage at all, and on which renderer? Settles `run.stage` once for every stage section. */
async function probe(run, browser) {
  await withPage(run, browser, 'V16', 'dark', {}, async (page) => {
    // read on the blank page, so the renderer is known even when the site is down
    run.renderer = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
      return gl ? (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'no debug info') : 'no webgl';
    });
    console.log(`WebGL renderer: ${run.renderer}`);
    if (SOFTWARE.test(run.renderer) || run.renderer === 'no webgl') { run.software = true; throw new Error(`software or absent WebGL renderer: ${run.renderer}`); }
    const res = await goto(run, page, '/').catch((e) => e);
    if (res instanceof Error || (res && res.status() >= 400)) { // the stage may exist: what needs it is missing, not absent
      run.stage = 'unknown';
      run.stageWhy = `the stage could not be looked for: ${res instanceof Error ? line(res) : `/ answers ${res.status()}`}`;
    } else {
      const found = await page.waitForSelector(STAGE, { state: 'attached', timeout: 10000 }).then(() => true, () => false);
      try { await healthy(page); } catch (e) {
        run.stage = 'unknown';
        run.stageWhy = line(e);
        return;
      }
      const scene = found && (await page.evaluate(() => Boolean(window.__nd && window.__nd.scene)));
      run.stage = found ? 'present' : 'absent';
      run.stageWhy = found ? `window.__nd.scene ${scene ? 'present' : 'ABSENT'}` : `/ has no ${STAGE} (waited 10 s after load): the stage is not built`;
    }
    console.log(`stage: ${run.stage} (${run.stageWhy})`);
  });
}

module.exports = { probe, rest, hover, loadingReady, arrive, road, askFrames, askIds, lightFrames, lightIds, darkDefault, writeAsk, nowPlaying, sequences, pageSequences, pageSeqIds, seqIds, seqAliases, weatherIds, awningIds, weather, enter, point };

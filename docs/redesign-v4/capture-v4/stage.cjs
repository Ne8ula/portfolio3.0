// capture-v4: everything on the canvas stage (`[data-nd-stage]`): E1 ready, E2, E3, E4, the vinyl
// road (E5a-d, E10, L1), E11 and L5, E12, the sequences and the extras. Inputs are real mouse and
// keys as direction-03 §7 lists them. A missing hook throws `Absent`, never a crash.
const path = require('path');
const fs = require('fs');
const { STAGE, SOFTWARE, sleep, Absent, withPage, goto, load, calm, scan, brief, healthy, frame: captureFrame, shot, changed, done, absent, missing, line } = require('./lib.cjs');

/** A page on the stage. `Absent` at once when the build has none; an error (missing) when `/` could not be read. Settled once, by the probe. */
function onStage(run, browser, size, theme, fn) {
  if (run.stage === 'absent') throw new Absent(run.stageWhy);
  if (run.stage !== 'present') throw new Error(run.stageWhy);
  return withPage(run, browser, size, theme, {}, fn);
}

/** Load a stage URL and wait until the scene is ready and Arrive has ended. */
async function enter(run, page, url = '/') {
  await load(run, page, url);
  await page.waitForSelector(STAGE, { state: 'attached', timeout: 45000 });
  const ready = await page.locator(STAGE).getAttribute('data-ready');
  if (ready === null) throw new Absent('the stage has no data-ready hook');
  await page.waitForSelector(`${STAGE}[data-ready="true"]`, { timeout: 45000 });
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
      if (frame === 'b') await page.clock.runFor(500);
      const id = `E3-idle-${frame}-V16-${theme}`;
      const idle = await page.evaluate(() => ({ ms: performance.now(), turn: window.__nd.scene.info().turn, boxes: window.__nd.scene.info().boxes }));
      await shot(run, page, id, 'MAIN idle, no input; clock held for each frame, exactly 500 ms between a and b', { timed: true });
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
    await page.locator('.needle-cue .player-caption').filter({ hasText: 'CRATE · OPEN' }).waitFor();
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
    await page.waitForSelector(`${STAGE}[data-ready="true"]`, { timeout: 45000 });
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
    const sleeve = await sleevePoint(page, n);
    await step('browse', `mouse moved onto sleeve ${n + 1} (${slug}) at (${Math.round(sleeve.x)}, ${Math.round(sleeve.y)})`, false, () => page.mouse.move(sleeve.x, sleeve.y, { steps: 8 }), expectShot('CRATE'));
    const hovered = await page.locator('.needle-page h1').textContent();
    if (hovered !== run.titles[slug]) throw new Error(`sleeve ${n + 1} anchor titled ${hovered}; expected ${run.titles[slug]}`);
    if (ids.a) await shot(run, page, ids.a, `The crate opened by a real click, then the pointer moved onto sleeve ${n + 1} (${slug})`);
    await step('choose', 'mouse click on that sleeve', true, () => page.mouse.click(sleeve.x, sleeve.y), (d) => (d.shot === 'DECK' && d.url.includes(`record=${slug}`)) || `data-shot ${d.shot}, url ${d.url}; expected DECK at ?record=${slug}`, ids.b && (async () => {
      await sleep(350);
      await shot(run, page, ids.b, 'Requested 350 ms after the click on the sleeve: half of Choose (0.7 s), the disc in flight', { timed: true });
    }));
    const title = run.titles[slug];
    const onScreen = await page.evaluate((t) => document.body.innerText.includes(t), title);
    if (log) log.push(`- project facts at DECK: the title "${title}" ${onScreen ? 'is' : 'IS NOT'} in the page's text`);
    if (ids.c) await shot(run, page, ids.c, `By the road: a real click on the crate, then on sleeve ${n + 1} (${slug}); the record on the deck with its column`);
    if (!ids.d) return;
    await step('open-notes', 'key F', true, () => page.keyboard.press('f'), (d) => d.url.startsWith(`/projects/${slug}`) || `url ${d.url}; expected /projects/${slug}`);
    await shot(run, page, ids.d, `From the deck by key F: ${slug}'s liner notes, the scene still mounted`);
    if (log) log.push('', `**Inputs from MAIN to project content: ${inputs}** (facts are on screen at DECK after input 2; the notes open on input 3). Then the in-app return, three times:`);
    await step('return-1', 'key Escape (notes to DECK)', true, () => page.keyboard.press('Escape'), (d) => (d.shot === 'DECK' && d.url.includes(`record=${slug}`)) || `data-shot ${d.shot}, url ${d.url}; expected DECK at ?record=${slug}`);
    await step('return-2', 'key Escape (DECK to CRATE)', true, () => page.keyboard.press('Escape'), expectShot('CRATE'));
    await step('return-3', 'key Escape (CRATE to MAIN)', true, () => page.keyboard.press('Escape'), (d) => (d.shot === 'MAIN' && /^\/(\?.*)?$/.test(d.url) && !/record=|view=/.test(d.url)) || `data-shot ${d.shot}, url ${d.url}; expected MAIN at /`);
    await page.locator('[data-bar] [data-place="DESK"]').waitFor();
    await page.locator('.needle-cue .player-caption').filter({ hasText: 'PICK A RECORD' }).waitFor();
    await shot(run, page, ids.back, `After the road to ${slug}'s notes, the in-app return (Escape) three times: the frame after the last one`);
  });
}

/** Read the answer the single gave: the question in play, the bar label, the fact strings and the stage's text. */
const askState = (page) => page.evaluate((sel) => {
  const stage = document.querySelector(sel);
  const text = (n) => n.textContent;
  const pressed = stage.querySelector('[data-device="question"]') || stage.querySelector('button[aria-pressed="true"]');
  const bar = /BAR\s+(\d+)\s*\/\s*(\d+)/.exec(stage.innerText);
  return { q: new URLSearchParams(location.search).get('q'), url: location.pathname + location.search, question: pressed ? text(pressed) : null, bar: bar ? [Number(bar[1]), Number(bar[2])] : null, facts: [...stage.querySelectorAll('[data-fact]')].filter((n) => !n.querySelector('[data-fact]')).map(text).filter(Boolean), text: stage.innerText };
}, STAGE);
const key = async (page, k, want) => {
  await page.keyboard.press(k);
  await calm(page);
  if (!want) return;
  const d = await scan(page);
  const ok = expectShot(want)(d);
  if (ok !== true) throw new Error(`after key ${k}: ${ok}`);
};

/** E11's three ordered frames in one theme; in dark, question 1's answer goes to L5. */
async function askFrames(run, browser, theme) {
  await onStage(run, browser, 'V16', theme, async (page) => {
    await enter(run, page);
    const single = await point(page, ['single']);
    await page.mouse.move(single.x, single.y, { steps: 12 });
    await sleep(500);
    await shot(run, page, `E11-1-rest-V16-${theme}`, `MAIN at rest, the real mouse on the jade single at (${Math.round(single.x)}, ${Math.round(single.y)}), anchors().objects.single`);
    await page.mouse.click(single.x, single.y);
    await calm(page);
    const opened = await scan(page);
    if (opened.shot !== 'ASK') throw new Error(`data-shot is ${opened.shot} after the click on the single, expected ASK`);
    await shot(run, page, `E11-2-open-V16-${theme}`, 'A real click on the single: Ask opened on the bare platter');
    await key(page, 'Enter', 'ASK');
    const a = await askState(page);
    await shot(run, page, `E11-3-answer-V16-${theme}`, `Enter on the band lit on arrival: the needle dropped on it (url ${a.url})`);
    if (theme === 'dark') run.l5.push({ kind: 'Pressed, on the bare platter', inputs: 'click the single, Enter', ...a, frames: [run.items.get('E11-3-answer-V16-dark').file] });
  });
}

/** The longest pressed answer, bar by bar: question 7 ("What did Alex do on it?") over Song of Maka. Also L5's second question. */
async function askBars(run, browser, slug) {
  await onStage(run, browser, 'V16', 'dark', async (page) => {
    await enter(run, page);
    await key(page, String(run.slugs.indexOf(slug) + 1), 'DECK');
    await key(page, 'q', 'ASK');
    await key(page, 'ArrowDown', 'ASK'); // a record's bands are questions 6, 7, 8: the second is 7
    await key(page, 'Enter', 'ASK');
    const files = [];
    const facts = [];
    const texts = [];
    let a = await askState(page);
    const first = a;
    for (let i = 1; i <= 12; i++) {
      const file = `E11-bars-${i}-V16-${page.nd.tag}.png`;
      await captureFrame(run, page, file);
      files.push(file);
      run.extras.push({ file, of: 'E11-bars-V16-dark', what: `answer bar ${i}` });
      texts.push(a.text);
      for (const s of a.facts) if (!facts.includes(s)) facts.push(s);
      if (!a.bar || a.bar[0] >= a.bar[1]) break;
      const previousBar = a.bar[0];
      await key(page, 'ArrowDown', 'ASK');
      a = await askState(page);
      if (!a.bar || a.bar[0] !== previousBar + 1) throw new Error('ArrowDown did not advance exactly one answer bar');
    }
    if (a.bar && a.bar[0] < a.bar[1]) throw new Error('long answer exceeds the 12-bar safety limit; not captured to its end');
    const d = await scan(page);
    run.scans['E11-bars-V16-dark'] = d;
    done(run, 'E11-bars-V16-dark', files, { how: `Key ${run.slugs.indexOf(slug) + 1} (${slug} to the deck), Q, ArrowDown, Enter; then ArrowDown once per bar. ${first.bar ? `The label read BAR 1/${first.bar[1]} at the first frame` : 'No "BAR n/m" label on screen: the answer stands in one bar'}; ${files.length} frame(s)`, url: d.url, shot: d.shot, busy: d.busy, theme: page.nd.tag, facts: facts.length, factsBad: facts.filter((s) => !run.facts.has(s)), printEra: d.era });
    run.l5.push({ kind: `Pressed, over a record (${slug})`, inputs: `key ${run.slugs.indexOf(slug) + 1}, Q, ArrowDown, Enter, then ArrowDown per bar`, ...first, facts, texts, frames: files });
  });
}

/**
 * L5's third question. The site no longer takes a typed question (amendment 04 §1: no bare control; `CUT A NEW
 * QUESTION` is a Side not yet pressed, with its designed line under it), so the third is a pressed one: the third
 * band of the bare platter. Absent if Ask shows neither a typed question nor that designed state.
 */
async function askThird(run, browser) {
  await onStage(run, browser, 'V16', 'dark', async (page) => {
    await enter(run, page);
    await key(page, 'q', 'ASK');
    const side = await page.evaluate((sel) => {
      const n = document.querySelector(`${sel} [data-device="blank-band"]`);
      return n ? { disabled: Boolean(n.querySelector('button:disabled')), input: Boolean(document.querySelector(`${sel} input, ${sel} textarea`)), text: n.innerText.replace(/\s+/g, ' ').trim() } : null;
    }, STAGE);
    if (!side) throw new Absent('Ask shows no [data-device="blank-band"]: neither a typed question nor its designed not-yet-pressed state');
    run.l5New = side;
    for (let i = 0; i < 2; i++) await key(page, 'ArrowDown', 'ASK');
    await key(page, 'Enter', 'ASK');
    const a = await askState(page);
    if (a.q !== '3') throw new Error(`Q, ArrowDown x 2, Enter put question ${a.q}, expected 3`);
    await shot(run, page, 'E11-third-V16-dark', `Q, ArrowDown x 2, Enter: the third pressed band (url ${a.url}). A question can no longer be typed: the list ends in a Side not yet pressed (disabled ${side.disabled}, text input present ${side.input}), reading "${side.text}"`);
    run.l5.push({ kind: 'Pressed, the third band of the bare platter', inputs: 'Q, ArrowDown x 2, Enter', ...a, frames: [run.items.get('E11-third-V16-dark').file] });
  });
}

/** L5-ask.md: the three questions, what the site answered, verbatim, beside the source strings of the two fact files. */
function writeAsk(run) {
  const item = run.items.get('L5-ask');
  if (item.status !== 'pending') return;
  if (!run.l5.length) {
    const e11 = ['E11-3-answer-V16-dark', 'E11-bars-V16-dark', 'E11-third-V16-dark'].map((id) => run.items.get(id));
    return e11.every((it) => it.status === 'absent') ? absent(run, 'L5-ask', `no question could be put: ${e11[0].why}`) : missing(run, 'L5-ask', 'no question was answered in this run');
  }
  const lines = ['# L5: three questions put to the jade single', '', `Run ${run.name}, ${run.started.toISOString()}. Answers are the \`data-fact\` strings inside the stage after the needle dropped, verbatim; the source column is read from lib/projects/catalog.ts and lib/portfolio/profile.ts, not from the page.`, ''];
  for (const [i, q] of run.l5.entries()) {
    lines.push(`## ${i + 1}. ${q.kind}`, '', `- Inputs: ${q.inputs}`, `- URL after: \`${q.url}\` (q = ${q.q})`, `- Question as the site shows it (the pressed band): ${q.question === null ? 'NOT FOUND (no button[aria-pressed="true"] in the stage)' : `"${q.question}"`}`, `- Frames: ${q.frames.map((f) => `\`${f}\``).join(', ')}`);
    lines.push('', 'Stage text, verbatim (all bars, including labels):', '');
    for (const text of q.texts || [q.text]) lines.push('<pre>', text.replace(/&/g, '&amp;').replace(/</g, '&lt;'), '</pre>', '');
    if (q.kind === 'Typed') {
      lines.push(`- The typed question is still on screen: ${q.echoed ? 'yes' : 'NO'}; under \`YOU ASKED\`: ${q.youAsked ? 'yes' : 'NO'}`, `- The unavailable line, verbatim: ${q.unavailable ? `"${q.unavailable.trim()}"` : 'NOT ON SCREEN'}`, `- Requests the page sent after Enter: ${q.sent.length ? q.sent.join('; ') : 'none'}`, '');
      continue;
    }
    lines.push('', '| What the site answered | Source | Source string |', '|---|---|---|');
    for (const s of q.facts) {
      const where = run.facts.get(s);
      lines.push(`| ${s.replace(/\|/g, '\\|')} | ${where ? where.join(', ') : 'NOT IN THE FACT FILES'} | ${where ? [...run.facts.keys()].find((source) => source === s).replace(/\|/g, '\\|') : 'NO MATCH'} |`);
    }
    if (!q.facts.length) lines.push('| NO data-fact STRING IN THE STAGE | | |');
    lines.push('');
  }
  if (run.l5New) lines.push('## A new question', '', `A question can no longer be typed (amendment 04 §1). The question list ends in a Side not yet pressed (disabled: ${run.l5New.disabled ? 'yes' : 'NO'}; text input in the stage: ${run.l5New.input ? 'YES' : 'none'}). Its words and its designed line, verbatim: "${run.l5New.text}". It is on screen in the E11-2-open frames.`, '');
  if (run.l5.length < 3) lines.push(`Only ${run.l5.length} of the three questions could be put in this run; the E11 rows of INDEX.md say why.`, '');
  fs.writeFileSync(path.join(run.out, 'L5-ask.md'), lines.join('\n'));
  if (run.l5.length < 3 || run.l5.some((q) => q.kind !== 'Typed' && !q.facts.length)) {
    missing(run, 'L5-ask', 'not all three questions produced their required answer evidence');
    run.items.get('L5-ask').diagnosticFile = 'L5-ask.md';
  } else done(run, 'L5-ask', 'L5-ask.md', { how: 'All three questions with verbatim stage text and exact source strings', questions: run.l5.length });
}

/**
 * E12: two frames one turn apart (a turn is 1.8 s; the rubric asks "about 2 s"), the first at phase 0.15 of a title
 * turn; `info().turn` logged with each. The capture clock is held while each screenshot is taken (as E3 holds it for
 * the lamp masks), so a slow screenshot cannot outlast the next turn: the second frame is the very next turn's.
 */
async function nowPlaying(run, browser, slug) {
  await onStage(run, browser, 'V16', 'dark', async (page) => {
    await page.clock.install();
    await enter(run, page);
    await key(page, String(run.slugs.indexOf(slug) + 1), 'DECK');
    const has = await page.evaluate(() => { const s = window.__nd && window.__nd.scene; let turn = null; try { turn = s.info().turn; } catch { /* hook not there */ } return { turn: Boolean(turn && typeof turn.phase === 'number'), line: Boolean(document.querySelector('[data-device*="now" i]')) }; });
    if (!has.turn) throw new Absent('window.__nd.scene.info().turn ({ count, phase, angle }) is not exposed');
    if (!has.line) throw new Absent('no now-playing node ([data-device*="now"]) at DECK');
    // polled every frame in the page: resolves in the frame the platter passes phase 0.15. `after`: a turn later than
    // that one (the next that shows `title`: the first screenshot may outlast the very next turn's window)
    const at = (title, after) => page.evaluate(([t, c0]) => new Promise((resolve) => {
      const t0 = performance.now();
      const tick = () => {
        const turn = window.__nd.scene.turn?.() ?? window.__nd.scene.info().turn;
        const text = document.querySelector('[data-device*="now" i]').textContent.replace(/\s+/g, ' ').trim();
        // the platter is re-printed 12 times a second (0.046 of a turn a step): a window 0.05 wide holds a step of every turn
        const hit = turn.phase >= 0.15 && turn.phase < 0.2 && text.includes(t) && (c0 === null || turn.count > c0);
        if (hit || performance.now() - t0 > 12000) resolve({ hit, turn: { count: turn.count, phase: turn.phase, angle: turn.angle }, text, pageMs: performance.now() });
        else requestAnimationFrame(tick);
      };
      tick();
    }), [title, after]);
    /** hold the page's clock where it stands, take the frame, let it run again; returns the page's clock at the hold, ms */
    const held = async (id, how) => {
      // 60 ms ahead (a thirtieth of a turn): the hold must lie in the page's future when the call lands
      await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 60));
      const pageMs = await page.evaluate(() => performance.now());
      await shot(run, page, id, how(pageMs), { timed: true });
      await page.clock.resume();
      return pageMs;
    };
    const one = await at(run.titles[slug], null);
    if (!one.hit) throw new Error(`no title turn passed phase 0.15 in 12 s: the now-playing line read "${one.text}", turn ${JSON.stringify(one.turn)}`);
    const t1 = await held('E12-turn-1-V16-dark', () => `${slug} on the deck by key ${run.slugs.indexOf(slug) + 1}; requested in the frame info().turn read ${JSON.stringify(one.turn)}; the now-playing line read "${one.text}"; capture clock held for the screenshot`);
    const two = await at(run.profileName, one.turn.count);
    if (!two.hit) throw new Error(`no later turn showed PROFILE.name at phase 0.15 in 12 s: ${JSON.stringify(two)}`);
    let interval = 0;
    await held('E12-turn-2-V16-dark', (t2) => `${two.turn.count - one.turn.count} turn(s) later, ${Math.round(interval = t2 - t1)} ms after the first frame on the page's clock (held during each screenshot); requested in the frame info().turn read ${JSON.stringify(two.turn)}; the now-playing line read "${two.text}" (profile name "${run.profileName}" ${two.text.includes(run.profileName) ? 'is' : 'IS NOT'} in it)`);
    console.log(`   E12: ${two.turn.count - one.turn.count} turn(s), ${Math.round(interval)} ms between the two frames on the page's clock`);
    if (two.turn.count - one.turn.count !== 1) throw new Error(`E12's second frame is ${two.turn.count - one.turn.count} turns after the first, not the next turn`);
    Object.assign(run.items.get('E12-turn-1-V16-dark'), { turn: one.turn, nowPlaying: one.text });
    Object.assign(run.items.get('E12-turn-2-V16-dark'), { turn: two.turn, nowPlaying: two.text, intervalMs: Math.round(interval) });
  });
}

// direction-03 §4's rows, in one session from MAIN. [row, its Time in ms, the input, data-shot after, extra timed frames].
// Loading and Arrive are E1 and E2; Record to the deck is inside Choose (its `landing` frame); Weather is the extras' awning.
const SEQUENCES = [
  ['crate-open', 400, 'click:crate', 'CRATE'],
  ['browse', 120, 'ArrowDown', 'CRATE'],
  ['choose', 700, 'Enter', 'DECK', [['landing', 600]]],
  ['arm-cursor', 120, 'ArrowDown', 'DECK'],
  ['needle-drop', 400, 'Enter', /^T[1-5]$/],
  ['track-to-track', 400, 'ArrowRight', /^T[1-5]$/],
  ['back-track-deck', 300, 'Escape', 'DECK'],
  // Amendment 07: half is observed at step 6 of 12, never guessed from mount latency.
  ['open-notes', 1000, 'f', null],
  ['back-notes-deck', 1000, 'Escape', 'DECK'],
  ['back-deck-crate', 500, 'Escape', 'CRATE'],
  ['back-crate-main', 300, 'Escape', 'MAIN'],
  ['ask-open', 600, 'q', 'ASK'],
  ['ask-answer', 400, 'Enter', 'ASK'],
  ['ask-close', 400, 'Escape', 'MAIN'],
  ['theme', 240, 't', 'MAIN'],
];
const seqAliases = Object.fromEntries([
  ['loading', ['E1-first-paint-V16-dark', 'SEQ-loading-held-V16-dark', 'E1-loading-ready-V16-dark']],
  ['arrive', ['E2-arrive-0000-V16-dark', 'E2-arrive-1000-V16-dark', 'E2-arrive-2000-V16-dark']],
  ['record-to-deck', ['SEQ-choose-half-V16-dark', 'SEQ-choose-landing-V16-dark', 'SEQ-choose-end-V16-dark']],
].flatMap(([row, sources]) => ['start', 'half', 'end'].map((state, i) => [`SEQ-${row}-${state}-V16-dark`, sources[i]])));
const weatherIds = ['start', 'half', 'end'].map((state) => `SEQ-weather-${state}-V16-dark`);
const seqIds = () => SEQUENCES.flatMap(([row, , , , extra = []]) => ['start', 'half', ...extra.map(([label]) => label), 'end'].map((f) => `SEQ-${row}-${f}-V16-dark`));

/** Every row: the frame before the input, at half its time, and after `busy` has ended, each timestamped. Also the extras' T1. */
async function sequences(run, browser) {
  await onStage(run, browser, 'V16', 'dark', async (page) => {
    await page.clock.install();
    await enter(run, page);
    let stopped = null;
    for (const [row, ms, input, want, extra = [], halfAt = ms / 2] of SEQUENCES) {
      const id = (f) => `SEQ-${row}-${f}-V16-dark`;
      const ids = ['start', 'half', ...extra.map(([label]) => label), 'end'].map(id);
      if (stopped) { for (const i of ids) missing(run, i, `the session stopped at ${stopped}`); continue; }
      try {
        if (row === 'needle-drop') await key(page, '1', 'DECK'); // the extra is T1, not the band selected by the cursor test
        if (row === 'ask-close') { // out of the answer by Escape, however many levels that is, then Ask open again: the row is Ask's own close
          for (let i = 0; i < 3 && (await scan(page)).shot === 'ASK'; i++) await key(page, 'Escape');
          await key(page, 'q', 'ASK');
        }
        await shot(run, page, id('start'), `Before the input of "${row}" (${input})`);
        const t0 = Date.now(), notes = row === 'open-notes' || row === 'back-notes-deck';
        if (notes) await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
        if (input === 'click:crate') { const c = await point(page, ['crate']); await page.mouse.click(c.x, c.y); } else await page.keyboard.press(input);
        for (const [label, at] of [['half', halfAt], ...extra]) {
          if (notes) {
            let step = null;
            for (let elapsed = 0; elapsed < 5000 && step !== '6'; elapsed += 8) { await page.clock.runFor(8); step = await page.locator('.needle-landing').getAttribute('data-step', { timeout: 100 }).catch(() => null); }
            if (step !== '6') throw new Error(`${row} did not expose step 6 of 12`);
            // The virtual clock stays at six while the remounted cover's async painter completes.
            await page.locator('.needle-landing-cover canvas[data-painted="true"]').waitFor({ timeout: 5000 });
            if (await page.locator('.needle-landing').getAttribute('data-step') !== '6') throw new Error(`${row} moved while its capture clock was held`);
            await shot(run, page, id(label), `${input}; held at observed sleeve step 6 of 12 (24/s); cover painter ready`, { timed: true });
          } else {
            await sleep(Math.max(0, t0 + at - Date.now()));
            await shot(run, page, id(label), `Requested ${Date.now() - t0} ms after the input (${input}); nominal ${at} ms of the row's ${ms} ms`, { timed: true });
          }
        }
        if (notes) await page.clock.resume();
        await sleep(Math.max(0, t0 + ms - Date.now()));
        await calm(page);
        const d = await scan(page);
        if (want) { const ok = expectShot(want)(d); if (ok !== true) throw new Error(ok); } else if (!d.url.startsWith('/projects/')) throw new Error(`url ${d.url}; expected /projects/<slug>`);
        await shot(run, page, id('end'), `After the input (${input}), once data-busy was false`);
        Object.assign(run.items.get(id('end')), { how: `${run.items.get(id('end')).how}; taken ${Date.now() - t0} ms after the input` });
        if (row === 'needle-drop') await shot(run, page, 'EX-t1-V16-dark', `The track shot after the needle drop of the sequences (data-shot ${d.shot}), body set`);
      } catch (e) {
        if (e instanceof Absent) throw e;
        stopped = `${row}: ${line(e)}`;
        for (const i of ids) if (run.items.get(i).status !== 'captured') missing(run, i, stopped);
      }
    }
  });
}

/** Extras: RAIN in MAIN, and the awning's three phases as it arrives. */
async function weather(run, browser) {
  await onStage(run, browser, 'V16', 'dark', async (page) => {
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
    await set('rain', false);
    await is('coming');
    const t0 = Date.now();
    // direction-03 §5: the awning arrives from 0.4 s: blueprint 1.6 s, wireframe 1.4 s, object 1.8 s; each frame at the middle of its phase
    for (const [id, at] of [['EX-awning-1-blueprint-V16-dark', 1200], ['EX-awning-2-wireframe-V16-dark', 2700], [weatherIds[1], 2800], ['EX-awning-3-object-V16-dark', 4300], [weatherIds[2], 5200]]) {
      await sleep(Math.max(0, t0 + at - Date.now()));
      await shot(run, page, id, `Requested ${Date.now() - t0} ms after RAIN COMING; awning begins at 400 ms, nominal ${at} ms`, { timed: id !== weatherIds[2] });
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

module.exports = { probe, rest, hover, loadingReady, arrive, road, askFrames, askBars, askThird, writeAsk, nowPlaying, sequences, seqIds, seqAliases, weatherIds, weather };

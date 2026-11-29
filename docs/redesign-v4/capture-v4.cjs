// Redesign v4 "Needle Drop": the rubric's whole evidence set for one review round
// (rubric.md "Evidence set"; direction-03.md §14 "Capture manifest").
//   node docs/redesign-v4/capture-v4.cjs <name> [--allow-absent] [--only=E3,E9] [--base=http://localhost:3000]
// Writes docs/redesign-v4/captures/<name>/: every frame as <ID>-<state>-<viewport>-<theme>.png, L1 to L5,
// the 320 px E3s, test 17's crop sheets, the contact sheet, INDEX.md and manifest.json, which maps every
// required ID to its file, to "absent" (the build has no such view) or to "missing" (the view exists, the
// capture failed).
// Exit: 0 complete; 3 something is missing; 4 something is absent and --allow-absent was not given;
// 2 software renderer; 1 bad usage. --only selects ID groups (E5 covers E5a to E5d; L2, L4, L5 and T17
// bring the frames they are made from); the rest is "skipped" and does not count.
// Reuses the dev server; never starts one. Re-runnable: it replaces only a folder it wrote itself.
// Helpers: capture-v4/{lib,facts,stage,docs,lamp,sheets}.cjs. The site's hooks it reads are listed in lib.cjs
// (data-nd-stage, data-theme, data-fact, data-device) and stage.cjs (window.__nd.scene).
const path = require('path');
const fs = require('fs');
const { THEMES, createRun, need, wanted, section, launch, done, absent, missing, line } = require('./capture-v4/lib.cjs');
const facts = require('./capture-v4/facts.cjs');
const stage = require('./capture-v4/stage.cjs');
const docs = require('./capture-v4/docs.cjs');
const lamp = require('./capture-v4/lamp.cjs');
const sheets = require('./capture-v4/sheets.cjs');
const interactions = require('./capture-v4/interaction-extras.cjs');
const amendments = require('./capture-v4/amendments.cjs');
const gate = require('./capture-v4/gate.cjs');
const cartridge = require('./capture-v4/cartridge.cjs');
const gateIndex = run => {
  if (!run.gate) return;
  const file = path.join(run.out, 'INDEX.md');
  const speed = run.speed ? `## SPEED (owner requirement; not a rubric cap)\n\n\`\`\`text\n${run.speed.lines.join('\n')}\n\`\`\`\n\n` : '';
  fs.writeFileSync(file, `## Cap gate (before capture)\n\n\`\`\`text\n${run.gate.lines.join('\n')}\n\`\`\`\n\n${speed}${fs.readFileSync(file, 'utf8')}`);
};

// E6 keeps its original projects; amendment 10 walks L1 with canonical record 叁.

const PAGES = ['songofmaka', 'tencentgames'];
const WIDE = ['V16', 'V21', 'V32'];
const each = (...lists) => lists.reduce((acc, list) => acc.flatMap((a) => list.map((b) => [...a, b])), [[]]);
// what a derived item is made from, so --only=L2 also takes E3
const DEPENDS = { E6: ['T17-E6', 'E6p'], E8: ['E8p'], L2: ['E3'], L4: ['E3', 'E5', 'E6', 'E9'], L5: ['E11'], T17: [...Array.from({ length: 13 }, (_, i) => `E${i + 1}`), 'E6p', 'E8p'], SEQ: ['E1', 'E2', 'EX', 'L1'] };

function args(argv) {
  const out = { name: null, allowAbsent: false, only: null, base: 'http://localhost:3000' };
  for (const a of argv) {
    if (a === '--list') out.list = true;
    else if (a === '--allow-absent') out.allowAbsent = true;
    else if (a.startsWith('--only=')) out.only = a.slice(7).split(',').map((s) => s.trim()).filter(Boolean);
    else if (a.startsWith('--base=')) out.base = a.slice(7).replace(/\/$/, '');
    else if (a.startsWith('--') || out.name) throw new Error(`usage: unknown argument ${a}`);
    else out.name = a;
  }
  if (out.only && (!out.only.length || out.only.some((t) => !cartridge.groups.includes(t) && !interactions.groups.includes(t) && !amendments.ids().includes(t) && t !== 'ROAD-REPLAY' && t !== 'E8-SETTLED' && t !== 'EX-rain-main' && !/^(E([1-9]|1[0-3])|E5[a-d]|L[1-5]|T17|SEQ|EX|GATE|SPEED)$/.test(t)))) throw new Error('usage: --only expects SPEED, GATE, evidence groups E1..E13, E5a..E5d, L1..L5, T17, SEQ, EX or a named EX-focus/EX-scroll group');
  if (out.only?.includes('SPEED') && out.only.length !== 1) throw new Error('usage: SPEED must run alone');
  let base;
  try { base = new URL(out.base); } catch { throw new Error('usage: --base must be an HTTP(S) origin'); }
  if (!/^https?:$/.test(base.protocol) || base.username || base.password || base.pathname !== '/' || base.search || base.hash) throw new Error('usage: --base must be an HTTP(S) origin without credentials, path, query or hash');
  out.base = base.origin;
  if (out.only?.includes('ROAD-REPLAY')) {
    if (out.only.length !== 1) throw new Error('ROAD-REPLAY is a standalone capture');
    out.only = ['L1', 'E5d-notes', 'E10', 'T17-E5d-notes', 'T17-E10-back-main', 'SEQ-sleeve-to-projects', 'SEQ-projects-to-desk'];
  }
  if (out.only?.includes('E8-SETTLED')) {
    if (out.only.length !== 1) throw new Error('E8-SETTLED is a standalone capture');
    const frames = WIDE.flatMap(size => THEMES.map(theme => 'E8-contact-' + size + '-' + theme));
    out.only = [...frames, ...frames.map(id => 'T17-' + id)];
  }
  if (out.only) out.only = [...new Set(out.only.flatMap((t) => [t, ...(DEPENDS[t] || [])]))];
  return out;
}

async function main() {
  lamp.selfCheck();
  sheets.selfCheck();
  facts.selfCheck();
  interactions.selfCheck();
  amendments.selfCheck();
  cartridge.selfCheck();
  const options = args(process.argv.slice(2));
  const run = options.list ? { ...options, items: new Map() } : createRun(options.name, options);
  if (!options.list && options.only?.includes('SPEED')) {
    require('./capture-v4/speed.cjs').noOtherCapture();
    const browser = await launch();
    try { await require('./capture-v4/speed.cjs').capture(run, browser); process.exitCode = run.speed.pass ? 0 : 5; }
    finally { await browser.close(); console.log('CLOSED speed browser; connected=' + browser.isConnected()); }
    return;
  }
  const t0 = Date.now();
  Object.assign(run, (({ strings, slugs, titles, profileName }) => ({ facts: strings, slugs, titles, profileName }))(facts.readFacts()));
  const ROAD = run.slugs[2];

  // every required item, in the manifest's order
  const e3 = each(WIDE, THEMES).map(([size, theme]) => `E3-main-${size}-${theme}`);
  const e5c = each(WIDE, THEMES).map(([size, theme]) => `E5c-deck-${size}-${theme}`);
  const e6 = each(PAGES, ['V16', 'V21'], THEMES);
  const e9 = [...each(['V16', 'V32'], THEMES, [true]), ...each(['V21'], THEMES, [false])];
  need(run, 'E1-first-paint-V16-dark', 'E1-loading-ready-V16-dark');
  need(run, ...each(THEMES, ['0000', '1000', '2000']).map(([theme, ms]) => `E2-arrive-${ms}-V16-${theme}`));
  need(run, ...e3.flatMap((id) => [id, `${id}-320`]), ...THEMES.flatMap(t => [`E3-idle-a-V16-${t}`, `E3-idle-b-V16-${t}`]));
  need(run, 'E4-hover-crate-V16-dark', 'E5a-crate-V16-dark', 'E5b-chosen-V16-dark', ...e5c, 'E5d-notes-V16-dark');
  need(run, ...e6.map(([slug, size, theme]) => `E6-${slug}-first-${size}-${theme}`), ...PAGES.map((slug) => `E6-${slug}-scrolled-V16-dark`));
  need(run, ...PAGES.flatMap(slug => [`E6p-${slug}-first-V16-dark`, `E6p-${slug}-scrolled-V16-dark`]), 'E8p-about-V16-dark');
  amendments.register(run);
  need(run, 'E7-projects-V16-dark', 'E7-covers-V16-dark', 'E8-about-V16-dark', 'E8-contact-V16-dark', 'E8-mid-V16-dark');
  need(run, ...e9.flatMap(([size, theme, scrolled]) => [`E9-summary-first-${size}-${theme}`, ...(scrolled ? [`E9-summary-scrolled-${size}-${theme}`] : [])]));
  need(run, 'E10-back-main-V16-dark', 'E3-label-V16-dark', 'E10-label-V16-dark');
  need(run, ...THEMES.flatMap((t) => stage.askIds(t)));
  need(run, ...stage.lightIds);
  need(run, 'E12-turn-1-V16-dark', 'E12-turn-2-V16-dark');
  need(run, ...['sleeve-to-projects', 'projects-to-desk'].flatMap(row => ['start', 'half', 'end'].map(state => `SEQ-${row}-${state}-V16-dark`)));
  need(run, ...stage.seqIds(), ...Object.keys(stage.seqAliases), 'SEQ-loading-held-V16-dark', ...stage.weatherIds);
  need(run, ...stage.awningIds, 'EX-rain-main-V16-dark-320', ...THEMES.map(t => `E11-3-ready-V16-${t}-320`), 'EX-rain-main-V16-dark', 'EX-awning-1-blueprint-V16-dark', 'EX-awning-2-wireframe-V16-dark', 'EX-awning-3-object-V16-dark', 'EX-t1-V16-dark', 'EX-main-1024x768-dark', 'EX-deck-1024x768-dark');
  need(run, ...each(THEMES, ['first', 'scrolled']).map(([t, state]) => `EX-summary-${state}-V16-${t}`));
  need(run, ...interactions.ids());
  const t17 = [...run.items.keys()].filter(id => /^(E\d|EX-summary)/.test(id) && !id.endsWith('-320') && !/-label-/.test(id) && !['E3-water', 'E5d-six-compositions', 'E8-card', 'E8-pose', 'E8-slot', 'E11-head-200'].includes(id));
  need(run, ...t17.map(sheets.t17Id));
  need(run, 'L1-input-log', 'L2-lamp', ...THEMES.map((t) => `L2-mask-V16-${t}`), 'L3-facts', ...sheets.l4Ids(), 'L5-ask', 'contact-sheet');

  cartridge.register(run);
  if (!options.only?.includes('EX-tea-timing')) run.items.delete('EX-tea-timing');
  if (options.list) {
    const planned = require('./capture-v4/planned-files.cjs');
    planned.selfCheck();
    const groups = new Map();
    for (const id of run.items.keys()) if (wanted(run, id)) {
      const group = /^(SEQ|EX|CART)-/.test(id) ? id.split('-').slice(0, 2).join('-') : id.split('-')[0];
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(...planned.files(id, run.slugs));
    }
    for (const [group, names] of groups) { const files = [...new Set(names)]; console.log(`GROUP ${group} ${files.length}\n${files.map(file => `  ${file}`).join('\n')}`); }
    console.log(`TOTAL ${new Set([...groups.values()].flat()).size} indexed evidence files (bundles expanded; shared files counted once); excludes unindexed diagnostics and INDEX.md, manifest.json, checks.txt; no SPEED or real-clock tea readiness measurements`);
    return;
  }

  fs.writeFileSync(path.join(run.out, 'checks.txt'), '');
  let browser;
  try {
    browser = await launch();
    if (!options.only || options.only.includes('GATE')) {
      await gate.capture(run, browser);
      if (options.only?.every(group => group === 'GATE')) {
        for (const item of run.items.values()) item.status = 'skipped';
        const exit = run.gate.pass ? 0 : 5;
        sheets.writeIndex(run, { seconds: Math.round((Date.now() - t0) / 1000), exit, argv: process.argv.slice(2).join(' ') });
        gateIndex(run);
        process.exitCode = exit;
        return;
      }
      // Owner direction 16: the round never runs speed/readiness measurements.
      if (!options.only && !run.gate.pass) throw new Error('GATE failed; full capture stopped before evidence');
    }
    await stage.probe(run, browser);
    await stage.darkDefault(run, browser);

    await section(run, 'E1 first paint', ['E1-first-paint-V16-dark', 'SEQ-loading-held-V16-dark'], () => docs.firstPaint(run, browser));
    await section(run, 'E1 loading at ready', ['E1-loading-ready-V16-dark'], () => stage.loadingReady(run, browser));
    for (const theme of THEMES) await section(run, `E2 Arrive, ${theme}`, ['0000', '1000', '2000'].map((ms) => `E2-arrive-${ms}-V16-${theme}`), () => stage.arrive(run, browser, theme));
    for (const [size, theme] of each(WIDE, THEMES)) await section(run, `E3 ${size} ${theme}`, [`E3-main-${size}-${theme}`], () => stage.rest(run, browser, size, theme));
    await section(run, 'E4 pointer over the crate', ['E4-hover-crate-V16-dark'], () => stage.hover(run, browser));

    await section(run, 'E5a-E5d, E10, L1: the vinyl road, V16 dark', ['E5a-crate-V16-dark', 'E5b-chosen-V16-dark', 'E5c-deck-V16-dark', 'E5d-notes-V16-dark', 'E10-back-main-V16-dark', 'L1-input-log'], async () => {
      const log = [];
      let stopped = null;
      try {
        await stage.road(run, browser, 'V16', 'dark', ROAD, { a: 'E5a-crate-V16-dark', b: 'E5b-chosen-V16-dark', c: 'E5c-deck-V16-dark', d: 'E5d-notes-V16-dark', back: 'E10-back-main-V16-dark' }, log);
      } catch (e) {
        stopped = e;
        throw e;
      } finally {
        if (log.length && wanted(run, 'L1-input-log')) { // a road that stopped half way is still logged: where it stopped is H1's evidence
          fs.writeFileSync(path.join(run.out, 'L1-input-log.md'), [`# L1: input log, E3 to E5d to E10 (record 叁, ${ROAD}, 1920 x 1080, dark)`, '', `Run ${run.name}, ${run.started.toISOString()}; renderer ${run.renderer}. Real mouse and keys; each line is a DOM read or a pixel count, taken once \`data-busy\` was false.`, '', ...log, ...(stopped ? ['', `**THE ROAD STOPPED: ${line(stopped)}**`] : []), ''].join('\n'));
          done(run, 'L1-input-log', 'L1-input-log.md', { how: stopped ? `Written as each input was made; THE ROAD STOPPED: ${line(stopped)}` : 'Written as each input was made: the crate, canonical sleeve insert, catalogue and restored desk' });
        }
      }
    });
    for (const [size, theme] of each(WIDE, THEMES).slice(1)) await section(run, `E5c ${size} ${theme}, by the road`, [`E5c-deck-${size}-${theme}`], () => stage.road(run, browser, size, theme, ROAD, { c: `E5c-deck-${size}-${theme}` }, null));

    for (const [slug, size, theme] of e6) {
      const scrolled = size === 'V16' && theme === 'dark' ? `E6-${slug}-scrolled-V16-dark` : null;
      await section(run, `E6 ${slug} ${size} ${theme}`, [`E6-${slug}-first-${size}-${theme}`, ...(scrolled ? [scrolled] : [])], () => docs.pageFrames(run, browser, size, theme, `/?record=${slug}${slug === 'tencentgames' ? '&track=3' : ''}`, { first: `E6-${slug}-first-${size}-${theme}`, scrolled, anchor: '[role="tabpanel"]:not([hidden])', how: `Sleeve view of ${slug}` }));
    }
    await section(run, 'E7 listing and covers', ['E7-projects-V16-dark', 'E7-covers-V16-dark'], () => docs.listing(run, browser));
    for (const slug of PAGES) await section(run, `E6p ${slug}`, [`E6p-${slug}-first-V16-dark`, `E6p-${slug}-scrolled-V16-dark`], () => docs.pageFrames(run, browser, 'V16', 'dark', `/projects/${slug}`, { first: `E6p-${slug}-first-V16-dark`, scrolled: `E6p-${slug}-scrolled-V16-dark`, anchor: '#element', how: 'Plain project page' }));
    await section(run, 'E8p about', ['E8p-about-V16-dark'], () => docs.pageFrames(run, browser, 'V16', 'dark', '/about', { first: 'E8p-about-V16-dark', how: 'Three plain about panes' }));
    await section(run, 'E8 about', ['E8-about-V16-dark'], () => docs.pageFrames(run, browser, 'V16', 'dark', '/?about=1', { first: 'E8-about-V16-dark', how: 'Poured tea at ready on layer 1' }));
    await section(run, 'E8 insert card', ['E8-contact-V16-dark', 'E8-mid-V16-dark'], () => docs.contact(run, browser));
    for (const [size, theme, scrolled] of e9) {
      const ids = [`E9-summary-first-${size}-${theme}`, ...(scrolled ? [`E9-summary-scrolled-${size}-${theme}`] : [])];
      await section(run, `E9 ${size} ${theme}, WebGL refused`, ids, () => docs.pageFrames(run, browser, size, theme, '/', { first: ids[0], scrolled: ids[1], anchor: '#records', noWebgl: true, how: 'Direct load of / with HTMLCanvasElement.prototype.getContext returning null for webgl and webgl2' }));
    }

    for (const theme of THEMES) {
      const ids = [`EX-summary-first-V16-${theme}`, `EX-summary-scrolled-V16-${theme}`];
      await section(run, `Direct /summary, ${theme} (not a substitute for forced failure E9)`, ids, () => docs.pageFrames(run, browser, 'V16', theme, '/summary', { first: ids[0], scrolled: ids[1], anchor: '#records', how: 'Direct /summary; supplemental evidence, never substituted for / with WebGL refused' }));
    }

    for (const theme of THEMES) await section(run, `E11 the gourd, ${theme}`, stage.askIds(theme), () => stage.askFrames(run, browser, theme));
    await section(run, 'E13 lantern swing endpoints', stage.lightIds, () => stage.lightFrames(run, browser));
    await section(run, 'E12 now playing', ['E12-turn-1-V16-dark', 'E12-turn-2-V16-dark'], () => stage.nowPlaying(run, browser, PAGES[0]));
    await section(run, 'Sequences: each row of §4, and T1', [...stage.seqIds(), 'EX-t1-V16-dark'], async () => { await stage.sequences(run, browser); await stage.pageSequences(run, browser); });
    await section(run, 'Extras: rain and the awning', [...stage.weatherIds, ...stage.awningIds, 'EX-rain-main-V16-dark', 'EX-awning-1-blueprint-V16-dark', 'EX-awning-2-wireframe-V16-dark', 'EX-awning-3-object-V16-dark'], () => stage.weather(run, browser));
    await section(run, 'Extras: 1024 x 768 MAIN and DECK', ['EX-main-1024x768-dark', 'EX-deck-1024x768-dark'], () => stage.road(run, browser, '1024x768', 'dark', ROAD, { main: 'EX-main-1024x768-dark', c: 'EX-deck-1024x768-dark' }, null));
    await amendments.capture(run, browser);
    await section(run, 'Cartridge ready and sequences', cartridge.plan().map(([id])=>id), async () => { await cartridge.capture(run, browser); });
    await section(run, 'CART-checks', ['CART-checks'], () => require('./capture-v4/cartridge-navigation.cjs').capture(run, browser));
    for (const theme of THEMES) await section(run, `Extras: keyboard focus and scroll Side, ${theme}`, interactions.ids().filter(id => id.endsWith(`-${theme}`)), () => interactions.capture(run, browser, theme));
  } catch (e) {
    run.stageWhy = line(e);
    console.error(e.message);
  } finally {
    if (browser) await browser.close().catch((e) => run.errors.push({ where: 'browser close', type: 'error', text: line(e) }));
    console.log('\nbrowser closed');
  }

  // from here on nothing needs the browser
  if (!run.software) {
    for (const [id, sourceId] of Object.entries(stage.seqAliases)) await sheets.derive(run, id, () => {
      const source = sheets.follow(run, id, sourceId);
      if (!source) return;
      const file = `${id}.png`;
      fs.copyFileSync(path.join(run.out, source.file), path.join(run.out, file));
      done(run, id, file, { source: sourceId, capturedAt: source.capturedAt, how: `Shared frame from ${sourceId}: ${source.how}` });
    });
    for (const id of [...e3, 'EX-rain-main-V16-dark', ...THEMES.map(t => `E11-3-ready-V16-${t}`)]) await sheets.small(run, id);
    const l2 = [];
    for (const theme of THEMES) {
      await sheets.derive(run, `L2-mask-V16-${theme}`, async () => {
        const source = sheets.follow(run, `L2-mask-V16-${theme}`, `E3-main-V16-${theme}`);
        if (!source) return;
        const file = `L2-mask-V16-${source.theme}.png`;
        if (!run.l2[theme]?.masks) throw new Error('L2 needs same-frame slab and slab-lit masks; no colour fallback');
        const r = await lamp.measure(path.join(run.out, source.file), path.join(run.out, file), theme, run.l2[theme]);
        l2.push(...r.lines);
        done(run, `L2-mask-V16-${theme}`, file, { how: `Computed from ${source.file}: the desk-top classes and the A patch over the dimmed frame`, ratio: Number(r.ratio.toFixed(3)) });
      });
    }
    await sheets.derive(run, 'L2-lamp', async () => {
      const masks = THEMES.map((t) => run.items.get(`L2-mask-V16-${t}`));
      if (!l2.length) return masks.every((m) => m.status === 'absent') ? absent(run, 'L2-lamp', masks[0].why) : missing(run, 'L2-lamp', masks.find((m) => m.status !== 'absent').why || 'no theme was measured');
      fs.writeFileSync(path.join(run.out, 'L2-lamp.md'), ['# L2: lamp measurement (rubric H3), linear luminance', '', `Run ${run.name}, ${run.started.toISOString()}; renderer ${run.renderer}. Rubric method: A = mean of the brightest patch covering about 5% of the visible desk top; B = median of the desk top excluding objects and their shadows. Luminance is sRGB decoded, Y = 0.2126 R + 0.7152 G + 0.0722 B. Pure pixel work on the lossless E3 V16 frame of each theme.`, '', ...l2, ...masks.filter((m) => m.status !== 'captured').map((m) => `### ${m.id}: NOT MEASURED (${m.status}: ${m.why})`), ''].join('\n'));
      if (masks.some((m) => m.status !== 'captured')) {
        const unavailable = masks.find((m) => m.status !== 'captured');
        (unavailable.status === 'absent' ? absent : missing)(run, 'L2-lamp', `both themes required: ${unavailable.id} ${unavailable.why}`);
        run.items.get('L2-lamp').diagnosticFile = 'L2-lamp.md';
      } else done(run, 'L2-lamp', 'L2-lamp.md', { how: 'A, B, A:B, clipping and scene part-ID/shadow masks, both themes', ratios: Object.fromEntries(masks.map((m) => [m.id, m.ratio])) });
    });
    for (const frameId of t17) await sheets.cropSheet(run, frameId);
    await sheets.sideBySides(run);
    await sheets.factsDiff(run);
    if (wanted(run, 'L5-ask')) await sheets.derive(run, 'L5-ask', () => stage.writeAsk(run));
    await sheets.contactSheet(run);
  }
  for (const item of run.items.values()) {
    if (item.status !== 'pending') continue;
    if (!wanted(run, item.id)) item.status = 'skipped';
    else missing(run, item.id, run.software ? `software renderer: ${run.renderer}` : run.stageWhy || 'no section wrote it');
  }

  const of = (status) => [...run.items.values()].filter((it) => it.status === status);
  const exit = run.gate?.pass === false || run.notes.some(note => note.startsWith('FAIL ')) ? 5 : run.software ? 2 : of('missing').length ? 3 : of('absent').length && !run.allowAbsent ? 4 : 0;
  const seconds = Math.round((Date.now() - t0) / 1000);
  const counts = sheets.writeIndex(run, { seconds, exit, argv: process.argv.slice(2).join(' ') });
  gateIndex(run);
  const checked = [...run.items.values(), ...run.extras];
  const bad = checked.filter((it) => it.factsBad && it.factsBad.length);
  const era = checked.filter((it) => it.printEra && Object.keys(it.printEra).length);
  console.log(`\n${run.name}: ${fs.readdirSync(run.out).length} files in ${run.out}`);
  console.log(`renderer: ${run.renderer}`);
  console.log(`captured ${counts.captured}, absent ${counts.absent}, missing ${counts.missing}, skipped ${counts.skipped}`);
  console.log(`absent (${run.allowAbsent ? 'allowed' : 'NOT allowed: pass --allow-absent'}):${of('absent').map((it) => `\n  ${it.id}: ${it.why}`).join('') || ' none'}`);
  console.log(`MISSING:${of('missing').map((it) => `\n  ${it.id}: ${it.why}`).join('') || ' none'}`);
  console.log(`data-fact strings not in the fact files: ${bad.length ? bad.map((it) => `${it.id} (${it.factsBad.length})`).join(', ') : 'none'}`);
  console.log(`captures holding print-era nodes (H8): ${era.length ? era.map((it) => it.id).join(', ') : 'none'}`);
  console.log(`console/page errors: ${run.errors.length}`);
  console.log(`${seconds} s; exit ${exit}`);
  process.exitCode = exit;
}

main().catch((e) => { console.error(/usage|refusing/.test(e.message) ? e.message : e); process.exitCode = /usage|refusing/.test(e.message) ? 1 : 3; });

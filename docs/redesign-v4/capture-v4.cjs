// Redesign v4: the complete evidence set for one review round (rubric.md "Evidence set").
//   node docs/redesign-v4/capture-v4.cjs <name>      writes docs/redesign-v4/captures/<name>/
// E1-E10, the 1280x720 extra pass, chrome crops, the contact sheet, L1-L4 and INDEX.md.
// Reuses the dev server on http://localhost:3000; never starts one. Re-runnable: it replaces
// only a folder it wrote itself. Exit codes: 0 clean; 2 software renderer; 3 an evidence item
// is missing or a vinyl-road step failed; 1 bad usage.
// Amendment 03 (C5) adds optional probes: E9 at 1280x720, crop-E9-3..5, crop-E7-1, crop-E6-3..6,
// M-offline.txt (M4-M8) and an unheld entry timing in L1. A missing probe is listed, never fatal.
// Helpers: capture-v4/{lib,home,road,docs,lamp,sheets,probes}.cjs.
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const { root, V16, V21, V32, createRun, launch, section, probe, miss, note } = require('./capture-v4/lib.cjs');
const probes = require('./capture-v4/probes.cjs');
const home = require('./capture-v4/home.cjs');
const { road, viaTab } = require('./capture-v4/road.cjs');
const docs = require('./capture-v4/docs.cjs');
const lamp = require('./capture-v4/lamp.cjs');
const sheets = require('./capture-v4/sheets.cjs');

const X = [1280, 720];
// The road's record must not be 01: entering the crate highlights 01, so only another sleeve
// proves the scene answered the pointer. The second is the baseline's project (L4 compares like with like).
const ROAD_SLUG = 'tencentgames';
const SECOND_SLUG = 'songofmaka';
/** The road once more if it threw (the dev server may hot-reload under it); only the last attempt's steps are kept. */
async function twice(run, pass, fn) {
  try {
    return await fn();
  } catch (e) {
    if (run.software) throw e;
    note(run, `${pass || 'evidence pass '}vinyl road: the first attempt stopped with "${e.message.split('\n')[0]}"; it was run a second time and the files and steps listed are the second attempt's`);
    run.steps = run.steps.filter((s) => (pass ? !s.name.startsWith(pass) : s.name.startsWith('X pass ')));
    return fn();
  }
}
const git = (...args) => { try { return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim(); } catch { return 'unknown'; } };

async function main() {
  lamp.selfCheck();
  const run = createRun(process.argv[2]);
  const t0 = Date.now();
  const l1 = [];
  const unheld = []; // the entry timing with nothing held: appended to L1 after the road
  const found = {}; // file names later sections need
  let roadSlug = ROAD_SLUG;
  let secondSlug = SECOND_SLUG;
  let inputs = 'not measured: the road did not run';
  const browser = await launch();
  try {
    await section(run, 'E1-E2 entry', () => home.entry(run, browser));
    await probe(run, 'L1 unheld entry timing', async () => { unheld.push('', ...(await home.entryUnheld(run, browser))); });

    await section(run, 'E3 1920x1080, E5a-E5d, E10, L1 (vinyl road)', async () => {
      const r = await twice(run, '', () => road(run, browser, V16, ROAD_SLUG, { restOptions: { png: true, crops: true } })).catch((e) => { l1.push(`THE ROAD STOPPED: ${e.message.split('\n')[0]}`); throw e; });
      roadSlug = r.slug;
      Object.assign(found, { clip16: r.clip, rest16: r.restFile });
      inputs = `${r.inputsToInfo} to the record on the deck (title and cover on the fall; category, date, status, role, tagline and link on the lip); ${r.inputsToSheet} to the opened project sheet (/projects/${r.slug}); 1 more to return`;
      l1.push(...r.lines, `input count, rest to project content: ${inputs}`);
    });
    if (!found.rest16) await section(run, 'E3 1920x1080 (the road failed before or at its rest frame)', async () => { const r = await home.rest(run, browser, V16, { png: true, crops: true }); Object.assign(found, { clip16: r.clip, rest16: r.file }); });

    const clipFile = path.join(run.out, '.e3-3440-desk.png');
    await section(run, 'E3 3440x1440', async () => { found.clip21 = (await home.rest(run, browser, V21, { clipFile })).clip; });
    await section(run, 'E3 3840x1080', () => home.rest(run, browser, V32));
    await section(run, 'E4 hovers, L2 control frame', () => home.hovers(run, browser));
    await section(run, 'L2 lamp measurement', async () => {
      const r = await lamp.measure(run, 'E3-rest-1920x1080.png', 'L2-lamp-off-1920x1080.png', found.clip16);
      found.l2 = r;
      console.log(r.text);
    });

    await section(run, 'E5c second project, by its tab', async () => {
      const r = await viaTab(run, browser, V16, SECOND_SLUG);
      secondSlug = r.slug;
      l1.push('', ...r.lines);
    });
    for (const size of [V21, V32]) await section(run, `E5c ${size.join('x')} by direct load`, () => home.deckDirect(run, browser, size, [roadSlug, secondSlug]));

    await section(run, 'E6 project pages 1920x1080', () => docs.projects(run, browser, V16, [roadSlug, secondSlug], { crops: true }));
    await section(run, 'E6 first screens 3440x1440', () => docs.projects(run, browser, V21, [roadSlug, secondSlug], { firstOnly: true }));
    await probe(run, 'E6 probes: crop-E6-3 to crop-E6-6', () => probes.projects(run, browser));
    await section(run, 'E8 about', () => docs.about(run, browser));
    await section(run, 'E8 contact slip, E7 listing, E8 summary: from the bail', async () => { l1.push('', 'routes that skip the 3D path, one real click each', ...(await docs.fromNav(run, browser))); });

    const offline = [];
    await section(run, 'E9 recruiter version 1920x1080', async () => { offline.push(await docs.recruiter(run, browser, V16, { crops: true, full: true })); });
    await section(run, 'E9 recruiter version 3840x1080', async () => { offline.push(await docs.recruiter(run, browser, V32)); });
    await probe(run, 'E9 recruiter version 1280x720', async () => { offline.push(await docs.recruiter(run, browser, X)); });
    offline.forEach((line) => note(run, line));

    await section(run, 'X pass 1280x720: E3, E5a, E5c', async () => {
      const r = await twice(run, 'X pass ', () => road(run, browser, X, roadSlug, { prefix: 'X-', only: ['fanned', 'highlighted', 'E5c'], until: 'E5c' }));
      l1.push('', 'extra pass at 1280x720 (rest -> crate -> sleeve -> deck)', ...r.lines);
    });
    await section(run, 'X pass 1280x720: E6 first screens', () => docs.projects(run, browser, X, [roadSlug, secondSlug], { prefix: 'X-E6', id: 'X (E6)', firstOnly: true }));
  } catch (e) {
    if (!run.software) throw e; // a software renderer ends the captures; the manifest is still written and the exit is 2
    console.error(e.message);
  } finally {
    await browser.close();
    console.log('\nbrowser closed');
  }

  // from here on nothing needs the browser
  const wrote = (file) => run.files.some((f) => f.file === file) && fs.existsSync(path.join(run.out, file));
  const soft = async (id, fn) => { try { await fn(); } catch (e) { miss(run, id, e.message); } };
  if (!run.software) {
    await soft('E3-320 / E3-crop200-3440', () => (found.rest16 ? sheets.derivatives(run, found.rest16, found.clip21 && path.join(run.out, '.e3-3440-desk.png'), found.clip21) : Promise.reject(new Error('no E3 1920x1080 frame'))));
    if (!found.clip21) miss(run, 'E3-crop200-3440', 'no E3 3440x1440 frame to enlarge');
    await soft('contact-sheet.jpg', () => sheets.contactSheet(run));
    const pick = (file) => (wrote(file) ? file : null);
    await sheets.sideBySides(run, [
      { id: 'E3', size: '1920x1080', baseline: 'cockpit-rest-light-1920x1080.jpg', candidate: pick('E3-rest-1920x1080.jpg') },
      { id: 'E3', size: '3840x1080', baseline: 'cockpit-rest-light-3840x1080.jpg', candidate: pick('E3-rest-3840x1080.jpg') },
      { id: 'E5c', size: '1920x1080', baseline: 'deck-playing-light-1920x1080.jpg', candidate: pick(`E5c-${secondSlug}-1920x1080.jpg`) },
      { id: 'E6', size: '1920x1080', baseline: 'project-page-light-1920x1080.jpg', candidate: pick(`E6-${secondSlug}-1-first-1920x1080.jpg`) },
      { id: 'E9', size: '1920x1080', baseline: 'fallback-unavailable-light-1920x1080.jpg', candidate: pick('E9-1-first-1920x1080.jpg') },
    ]);
    await soft('L3-facts-diff.txt', () => sheets.factsDiff(run));
    try { probes.writeOffline(run); } catch (e) { run.optional.push({ id: 'M-offline.txt', why: e.message }); }
    fs.writeFileSync(path.join(run.out, 'L1-input-log.txt'), [...l1, ...unheld].join('\n') + '\n');
    run.files.push({ file: 'L1-input-log.txt', id: 'L1', state: `Input log: the road E3 -> E5d -> E10 at 1920x1080 with the input count, the second project by its tab, the bail routes, the 1280x720 pass, and ${unheld.length ? 'the entry timing with nothing held (navigation start to data-print="live" and to rest, zero inputs)' : 'NO unheld entry timing (it could not be taken)'}`, how: 'Written by the script as it made each input; every "changed" line is a DOM read before and after' });
    for (const id of ['E1', 'E2', 'E3', 'E4', 'E5a', 'E5b', 'E5c', 'E5d', 'E6', 'E7', 'E8', 'E9', 'E10']) {
      if (!run.files.some((f) => f.file.startsWith(id + '-')) && !run.missing.some((m) => m.id.includes(id))) miss(run, id, 'no file with this evidence ID was written');
    }
  }
  fs.rmSync(path.join(run.out, '.e3-3440-desk.png'), { force: true });

  const failed = run.steps.filter((s) => !s.ok);
  const exit = run.software ? 2 : run.missing.length || failed.length ? 3 : 0;
  const seconds = Math.round((Date.now() - t0) / 1000);
  sheets.writeIndex(run, { branch: git('rev-parse', '--abbrev-ref', 'HEAD'), head: git('rev-parse', '--short', 'HEAD'), dirty: git('status', '--porcelain').split('\n').filter(Boolean).length, seconds, exit, roadSlug, secondSlug, inputs });
  console.log(`\n${run.name}: ${fs.readdirSync(run.out).length} files in ${run.out}`);
  console.log(`renderer: ${run.renderer}`);
  console.log(`vinyl road: ${run.steps.map((s) => `${s.ok ? 'ok' : 'FAILED'} ${s.name}`).join('; ') || 'not run'}`);
  console.log(`missing: ${run.missing.map((m) => m.id).join('; ') || 'none'}`);
  console.log(`optional probes not produced: ${run.optional.map((m) => m.id).join('; ') || 'none'}`);
  console.log(`console/page errors: ${run.errors.length}`);
  console.log(`${seconds} s; exit ${exit}`);
  process.exitCode = exit;
}

main().catch((e) => { console.error(e); process.exitCode = /usage|refusing/.test(e.message) ? 1 : 3; });

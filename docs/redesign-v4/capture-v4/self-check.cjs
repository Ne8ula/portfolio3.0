// Browser regression checks for the capture tool, not evidence of the product.
// node docs/redesign-v4/capture-v4/self-check.cjs <empty scratch directory>
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const lib = require('./lib.cjs');
const facts = require('./facts.cjs');
const stage = require('./stage.cjs');

async function main() {
  const out = process.argv[2];
  assert.ok(out && path.isAbsolute(out), 'supply an absolute scratch directory');
  fs.mkdirSync(out, { recursive: true });
  assert.equal(fs.readdirSync(out).length, 0, 'scratch directory must be empty');
  const f = facts.readFacts();
  const run = { out, base: 'http://localhost:3000', only: null, errors: [], scans: {}, extras: [], items: new Map(), facts: f.strings, stage: 'present', unthemed: new Set(), l2: {} };
  const tea = require('./amendment16.cjs');
  tea.selfCheck();
  lib.need(run, ...tea.ids);
  assert.equal(await tea.hasLandings(run, { evaluate: async () => false }, tea.ids), false);
  for (const id of tea.ids) {
    assert.equal(run.items.get(id).status, 'absent');
    assert.equal(run.items.get(id).why, tea.missingLandings);
  }
  const browser = await lib.launch();
  try {
    const page = await lib.open(run, browser, 'V16', 'dark');
    const teaCSS = fs.readFileSync(path.join(lib.root, 'components/notes/tea-tile.css'), 'utf8');
    const barCSS = fs.readFileSync(path.join(lib.root, 'components/notes/record-bar.css'), 'utf8');
    await page.setContent(`<html data-theme="light"><style>:root{--c:1px;--font-mono:'IBM Plex Mono';--font-nd-xiaowei:'ZCOOL XiaoWei';--nd-ink:#000;--nd-jade:#007755;--nd-sheet:#fff}.record-bar{color:#444}${teaCSS}${barCSS}</style><div class="notes" data-shot="TEA"><div class="record-bar"><span class="record-bar-return">DESK</span></div><div data-tea-reading><div class="tea-reading-controls"><nav class="tea-reading-pages">${['壹', '贰', '叁', '○'].map(n => `<button><span>${n}</span><span>CUP</span></button>`).join('')}</nav><div class="tea-reading-actions"><button>SIP ↓</button><a>READ AS A SHEET</a></div></div></div></div></html>`);
    assert.equal(await tea.hasLandings(run, page, tea.ids), false);
    const row = await page.evaluate(tea.readTea);
    assert(row.labels.every(s => s.family.includes('IBM Plex Mono') && s.weight === '500' && s.size === 12 && s.spacing === .96 && s.transform === 'uppercase'));
    assert(row.numerals.every(s => s.family.includes('XiaoWei') && s.weight === '400' && s.size === 28));
    for (const theme of ['dark', 'light']) for (const view of ['TEA', 'CRATE', 'SLEEVE', 'ASK', 'CONTACT']) {
      await page.evaluate(([theme, view]) => { document.documentElement.dataset.theme = theme; document.querySelector('.notes').dataset.shot = view; }, [theme, view]);
      const word = page.locator('.record-bar-return'), before = await word.evaluate(n => ({ color: getComputedStyle(n).color, box: n.getBoundingClientRect().toJSON() }));
      await page.locator('.record-bar').evaluate(n => n.setAttribute('data-inert-cue', ''));
      assert.equal(await word.evaluate(n => getComputedStyle(n).color), 'rgb(0, 119, 85)', `${theme} ${view} inert return is jade`);
      assert.deepEqual(await word.evaluate(n => n.getBoundingClientRect().toJSON()), before.box);
      await page.locator('.record-bar').evaluate(n => n.removeAttribute('data-inert-cue'));
      assert.equal(await word.evaluate(n => getComputedStyle(n).color), before.color);
    }
    const valid = f.profileName;
    const { aboutChecks } = require('./gate.cjs');
    await page.setContent('<style>body{margin:0}.notes-topline{position:fixed;top:0;height:64px}.notes-page{min-height:100vh;display:flow-root}main{padding:80px 0 32px}.about-passage{background:rgb(30,30,30);min-height:500px}figure{margin:0}svg{width:100px;height:100px;stroke:white}</style><nav class="notes-topline">bar</nav><div class="notes-page"><main data-about-sheet>' + ['CUP · INTRODUCTION', 'BROAD TRAY · SKILLS', 'TEAPOT · NOW'].map((name, i) => `<section class="about-passage" data-tea-layer="${i + 1}"><figure class="about-vessel"><svg viewBox="0 0 100 100"><path d="M20 20L80 80" /></svg><figcaption>${name}</figcaption></figure></section>`).join('') + '</main></div>');
    const reading = await page.evaluate(aboutChecks);
    assert(reading.sheet && reading.backdrop && reading.passages === 3 && reading.drawings.length === 3, JSON.stringify(reading));
    assert(reading.start && !reading.end && !reading.horizontalScroll, 'About may continue below the fold');
    assert(reading.drawings.every(d => d.strokes === 1)); assert.deepEqual(reading.cut, []);
    assert.equal(reading.images + reading.backgrounds, 0);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const end = await page.evaluate(aboutChecks, true);
    assert(end.end && end.backdrop && end.scrollY > 0 && !end.unreachable.length, 'native scroll reaches the sheet end and third drawing clear of the bar');
    await page.evaluate(() => scrollTo(0, 0));
    const barGround = await page.addStyleTag({ content: '.notes-topline::after{content:"";position:absolute;top:64px;height:36px}' });
    const grounded = await page.evaluate(aboutChecks);
    assert.equal(grounded.chromeBottom, 100);
    assert(!grounded.start, 'first drawing under the bar backdrop is rejected');
    await barGround.evaluate(n => n.remove());
    await page.locator('svg').first().evaluate(n => { n.style.transform = 'translateY(-40px)'; });
    assert(!(await page.evaluate(aboutChecks)).start, 'first drawing under the bar is rejected');
    await page.locator('svg').first().evaluate(n => { n.style.transform = ''; });
    await page.locator('svg').last().evaluate(n => { n.style.transform = 'translateX(2000px)'; });
    const cut = await page.evaluate(aboutChecks);
    assert(cut.cut.includes('svg') && cut.horizontalScroll, 'horizontal clipping and page scroll are rejected');
    await page.locator('svg').last().evaluate(n => { n.style.transform = ''; n.style.width = '0'; });
    assert.equal((await page.evaluate(aboutChecks)).drawings.length, 2, 'empty drawing is rejected');
    await page.locator('svg').last().evaluate(n => { n.style.width = ''; });
    await page.locator('.notes-page').evaluate(n => { n.style.height = '100vh'; n.style.overflow = 'hidden'; });
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const blocked = await page.evaluate(aboutChecks, true);
    assert(!blocked.end && blocked.unreachable.length, 'unreachable below-fold content is rejected');
    await page.locator('.notes-page').evaluate(n => { n.style.backgroundImage = 'linear-gradient(red,blue)'; n.style.width = '50vw'; });
    const badBackdrop = await page.evaluate(aboutChecks);
    assert(badBackdrop.backgrounds > 0 && !badBackdrop.backdrop, 'About interior backdrop edge is rejected');
    await page.setContent('<html data-theme="dark"><body><main data-nd-stage data-device="fixture" data-ready="true" data-shot="MAIN" data-busy="true"><p data-fact></p><p data-fact></p></main></body></html>');
    await page.locator('[data-fact]').nth(0).evaluate((n, t) => { n.textContent = t; }, valid);
    await page.locator('[data-fact]').nth(1).evaluate((n, t) => { n.textContent = ` ${t}`; }, valid);
    lib.need(run, 'E3-busy-V16-dark', 'E3-quiet-V16-dark', 'E9-old-V16-dark', 'E9-error-V16-dark');
    await lib.shot(run, page, 'E3-busy-V16-dark', 'fixture', { timed: true });
    assert.equal(run.items.get('E3-busy-V16-dark').status, 'missing');
    assert.equal(fs.existsSync(path.join(out, 'E3-busy-V16-dark.png')), false, 'busy frame never saved');
    lib.need(run, 'SEQ-fixture-half-V16-dark');
    await lib.shot(run, page, 'SEQ-fixture-half-V16-dark', 'transition fixture', { timed: true });
    assert.equal(run.items.get('SEQ-fixture-half-V16-dark').status, 'captured');
    assert.equal(run.items.get('SEQ-fixture-half-V16-dark').busy, 'true');
    assert.match(run.items.get('SEQ-fixture-half-V16-dark').busyGuard, /exempt/);
    await page.locator('[data-nd-stage]').evaluate((n) => { setTimeout(() => { n.dataset.busy = 'false'; }, 250); });
    await lib.shot(run, page, 'E3-quiet-V16-dark', 'fixture');
    assert.equal(run.items.get('E3-quiet-V16-dark').busy, 'false');
    assert.deepEqual(run.items.get('E3-quiet-V16-dark').factsBad, [` ${valid}`], 'whitespace mutations do not pass');
    for (const [shot, attr, hook] of [['SLEEVE', 'data-sleeve-insert', 'insertHome'], ['TEA', 'data-tea-text', 'roundHome']]) {
      await page.evaluate(([shot, attr, hook]) => {
        document.querySelector('[data-nd-stage]').dataset.shot = shot;
        const node = document.createElement('article'); node.setAttribute(attr, ''); node.dataset.home = 'false'; document.body.append(node);
        window.__nd = { scene: { [hook]: () => node.dataset.home === 'true' } };
        setTimeout(() => { node.dataset.home = 'true'; }, 280);
      }, [shot, attr, hook]);
      const start = Date.now(); await lib.calm(page);
      assert(Date.now() - start >= 250, `${shot}: still waits for scene and DOM home`);
    }
    for (const state of ['ASK', 'theme']) {
      await page.evaluate(state => {
        const node = document.querySelector('[data-nd-stage]');
        node.dataset.shot = state === 'ASK' ? 'ASK' : 'MAIN'; node.dataset.askPhase = 'rise';
        let ready = false;
        window.__nd = { scene: { askReady: () => ready, themeInfo: () => ({ change: state === 'theme' && !ready ? {} : null }) } };
        setTimeout(() => { ready = true; node.dataset.askPhase = 'ready'; }, 280);
      }, state);
      const start = Date.now(); await lib.calm(page);
      assert(Date.now() - start >= 250, `${state}: still waits for completed light/drawing`);
    }
    await page.setContent('<html data-theme="dark"><body><div class="sheet-edge perf bail stub">old view</div></body></html>');
    await lib.shot(run, page, 'E9-old-V16-dark', 'fixture');
    assert.equal(run.items.get('E9-old-V16-dark').status, 'absent');
    assert.ok(run.items.get('E9-old-V16-dark').diagnosticFile);
    assert.deepEqual(run.items.get('E9-old-V16-dark').printEra, { 'sheet-edge': 1, perf: 1, bail: 1, stub: 1 });
    const pageError = page.waitForEvent('pageerror');
    await page.evaluate(() => { setTimeout(() => { throw new Error('fixture page error'); }, 0); });
    await pageError;
    await lib.section(run, 'fixture error', ['E9-error-V16-dark'], () => lib.shot(run, page, 'E9-error-V16-dark', 'fixture'));
    assert.equal(run.items.get('E9-error-V16-dark').status, 'missing', 'runtime error is not absent and does not crash the run');
    await page.context().close();

    const refused = await lib.open(run, browser, 'V16', 'dark', { noWebgl: true });
    assert.deepEqual(await refused.evaluate(() => ['webgl', 'webgl2'].map((kind) => document.createElement('canvas').getContext(kind) === null)), [true, true]);
    await refused.context().close();

    // Same public hooks as the brief; no product source or live route is modified.
    const fixtureBrowser = { newContext: async (options) => {
      const context = await browser.newContext(options);
      await context.route('http://localhost:3000/**', (route) => route.fulfill({ contentType: 'text/html', body: '<html data-theme="dark"><body><main data-nd-stage data-ready="true" data-busy="false" data-shot="MAIN" data-weather="clear" data-device="fixture"><canvas width="1920" height="1080" style="position:fixed;inset:0"></canvas>fixture</main><script>window.__nd={scene:{setWeather(){},anchors(){return {}},info(){return {boxes:{}}},mask(on){const c=document.querySelector("canvas").getContext("2d");c.fillStyle=on?"white":"black";c.fillRect(0,0,1920,1080)}}}</script></body></html>' }));
      return context;
    } };
    const restIds = ['E3-main-V16-dark', 'E3-idle-a-V16-dark', 'E3-idle-b-V16-dark'];
    lib.need(run, ...restIds); run.only = restIds;
    const start = Date.now();
    await stage.rest(run, fixtureBrowser, 'V16', 'dark');
    run.only = null;
    assert.ok(Date.now() - start >= 10000, 'E3 waits ten seconds');
    assert.equal(run.items.get('E3-main-V16-dark').status, 'captured');
    assert.ok(['slab', 'slab-lit'].every(name => fs.existsSync(run.l2.dark.masks[name])), 'E3 retains both scene masks');
    const loadingBrowser = { newContext: async (options) => {
      const context = await browser.newContext(options);
      await context.route('http://localhost:3000/**', route => route.fulfill({ contentType: 'text/html', body: '<html data-theme="dark"><body><main data-nd-stage data-ready="false" data-busy="false"><p data-device="lead-in">LEAD-IN</p></main><script>setTimeout(()=>{document.querySelector("p").textContent="READY";setTimeout(()=>{const s=document.querySelector("main");s.dataset.ready="true";s.dataset.busy="true";document.querySelector("p").remove()},180)},100)</script></body></html>' }));
      return context;
    } };
    lib.need(run, 'E1-loading-ready-V16-dark');
    await stage.loadingReady(run, loadingBrowser);
    assert.equal(run.items.get('E1-loading-ready-V16-dark').status, 'captured');
    assert.equal(run.items.get('E1-loading-ready-V16-dark').busyGuard, 'still: must be idle');
    run.only = ['E3', 'E9'];
    assert.ok(lib.wanted(run, 'E3-main-V16-dark') && lib.wanted(run, 'E9-summary-first-V16-dark'));
    assert.equal(lib.wanted(run, 'E6-project-first-V16-dark'), false);
    lib.need(run, 'E6-filtered-V16-dark');
    lib.done(run, 'E6-filtered-V16-dark', 'not-written.png');
    assert.equal(run.items.get('E6-filtered-V16-dark').status, 'skipped');
    run.only = null;
    run.name = 'fixture';
    run.started = new Date();
    const question = { inputs: 'fixture', q: '1', question: 'Fixture question?', url: '/?ask=1', facts: [valid], text: `Fixture answer: ${valid}`, frames: ['E3-quiet-V16-dark.png'] };
    run.l5 = [{ ...question, kind: 'Pressed, bare' }, { ...question, kind: 'Pressed, record' }, { ...question, kind: 'Typed', facts: [], text: 'Fixture unavailable', echoed: true, youAsked: true, unavailable: 'Fixture unavailable', sent: [] }];
    lib.need(run, 'L5-ask');
    stage.writeAsk(run);
    assert.equal(run.items.get('L5-ask').status, 'captured');
    const answerLog = fs.readFileSync(path.join(out, 'L5-ask.md'), 'utf8');
    assert.ok(answerLog.includes(`| ${valid} | ${f.strings.get(valid).join(', ')} | ${valid} |`), 'L5 includes the actual source string beside the answer');
    assert.ok(answerLog.includes('Fixture unavailable') && answerLog.includes(`Fixture answer: ${valid}`), 'L5 keeps verbatim responses');
    lib.need(run, 'L5-ask');
    run.l5.pop();
    stage.writeAsk(run);
    assert.equal(run.items.get('L5-ask').status, 'missing', 'an incomplete L5 is not counted complete');
    console.log('self-check passed: busy refusal, exact facts, print diagnostics, page-error isolation, WebGL refusal, ten-second E3, two-ID filter, L5 source text and incompleteness');
  } finally { await browser.close(); }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });

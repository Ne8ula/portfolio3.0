// Held-clock screenshots bracket the actual stage-ready frame, not a guessed load delay.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { THEMES, section, withPage, load, frame, done, sharp } = require('./lib.cjs');
const { enter } = require('./stage.cjs');
const { tileSheet } = require('./sheets.cjs');
const ids = ['SEQ-projects-record', 'SEQ-deal', 'EX-projects-timeout'];
const edges = ['left', 'top', 'right', 'bottom'];
function monotonic(boxes, target) {
  let worst = 0;
  for (let i = 1; i < boxes.length; i++) for (const key of edges) worst = Math.max(worst, Math.abs(boxes[i][key] - target[key]) - Math.abs(boxes[i - 1][key] - target[key]));
  return worst;
}
async function capture(run, browser) {
  const check = (name, ok, detail = '') => {
    const line = `${ok ? 'PASS' : 'FAIL'} PROJECTS ${name} ${detail}`;
    run.notes.push(line); console.log(line); fs.appendFileSync(path.join(run.out, 'checks.txt'), line + '\n');
  };
  await section(run, 'Projects to record', ['SEQ-projects-record'], async () => {
    const files = [];
    for (const warmth of ['cold', 'warm']) for (const index of [0, 3]) await withPage(run, browser, 'V16', 'dark', {}, async page => {
      // HMR or a stalled virtual-clock command must not hang the round indefinitely.
      const watchdog = setTimeout(() => { void page.context().close(); }, 90000);
      page.on('close', () => clearTimeout(watchdog));
      const slug = run.slugs[index], label = `${warmth}-${index + 1}`, prefix = `SEQ-projects-record-${label}`;
      if (warmth === 'warm') await enter(run, page, `/?record=${slug}`);
      await load(run, page, '/projects');
      await page.locator('[data-printed-cover][data-painted="true"]').first().waitFor();
      check(`${label} no canvas before click`, await page.locator('canvas').count() === 0);
      await page.evaluate(() => scrollTo(0, 100));
      const link = page.locator('.notes-record-row').nth(index);
      await link.scrollIntoViewIfNeeded();
      const scroll = await page.evaluate(() => scrollY);
      await page.clock.install(); await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
      await page.evaluate(() => {
        window.__flightSamples = []; window.__flightStart = null;
        document.addEventListener('click', event => { if (event.target.closest('.notes-record-row')) window.__flightStart = performance.now(); }, { capture: true, once: true });
        const watch = () => {
          if (window.__flightStart !== null) {
            const cover = document.querySelector('[data-flight-cover]'), disc = document.querySelector('[data-flight-disc]');
            const visible = node => node?.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && node.getBoundingClientRect().bottom > 0 && node.getBoundingClientRect().top < innerHeight;
            const text = [...document.querySelectorAll('.notes-record-row [data-fact], .needle-name [data-fact], [data-sleeve-insert] [data-fact]')].some(visible);
            const painted = (!!cover && cover.getContext('2d').getImageData(Math.floor(cover.width / 2), Math.floor(cover.height / 2), 1, 1).data[3] > 0) || [...document.querySelectorAll('.notes-sleeves [data-cover-art]')].some(visible);
            window.__flightSamples.push({ ms: performance.now() - window.__flightStart, box: cover?.getBoundingClientRect().toJSON(), phase: document.documentElement.dataset.recordFlight, ready: document.querySelector('[data-nd-stage]')?.dataset.ready === 'true', disc: visible(disc) ? getComputedStyle(disc).transform : null, painted, text, scene: document.querySelector('[data-nd-stage]')?.dataset.ready === 'true', url: location.pathname + location.search });
          }
          window.__flightWatch = requestAnimationFrame(watch);
        }; window.__flightWatch = requestAnimationFrame(watch);
      });
      const tiles = [];
      const take = async (name, bytes) => {
        const file = `${prefix}-${name}.png`;
        if (bytes) fs.writeFileSync(path.join(run.out, file), bytes);
        else await frame(run, page, file, { timed: true, sequence: true });
        files.push(file); tiles.push({ input: path.join(run.out, file), label: `${label} ${name}` }); return file;
      };
      await link.click({ force: true, noWaitAfter: true });
      check(`${label} first paint placed`, await page.evaluate(() => ['[data-flight-cover]', '[data-flight-disc]'].every(selector => {
        const node = document.querySelector(selector);
        return node?.checkVisibility({ visibilityProperty: true }) && ['left', 'top', 'width', 'height'].every(key => node.style[key]) && node.getBoundingClientRect().width > 0;
      })));
      await take('0000');
      await page.clock.runFor(240); await take('0240');
      await page.clock.runFor(60);
      const urlAt = await page.evaluate(slug => window.__flightSamples.find(s => s.url === `/?record=${slug}`)?.ms, slug);
      check(`${label} URL by 300ms`, new URL(page.url()).searchParams.get('record') === slug, `at=${urlAt ?? 'not sampled'}ms ${new URL(page.url()).pathname}${new URL(page.url()).search}`);
      await page.clock.runFor(200); await take('0500');
      let previous = await page.screenshot(), pre = null, post = null, at = 500;
      const state = () => page.evaluate(i => {
        const disc = document.querySelector('[data-flight-disc]');
        const tones = Object.fromEntries(['vinyl', 'rim', 'groove', 'label', 'label-text'].map(part => {
          const css = getComputedStyle(disc.querySelector(`.player-${part}`));
          return [part, { fill: css.fill, stroke: css.stroke }];
        }));
        return { ready: document.querySelector('[data-nd-stage]')?.dataset.ready === 'true', box: document.querySelector('[data-flight-cover]')?.getBoundingClientRect().toJSON(), target: window.__nd?.scene.coverBox?.(i), phase: document.documentElement.dataset.recordFlight, disc: { transform: getComputedStyle(disc).transform, tones } };
      }, index);
      pre = await state();
      while (!pre.ready && at < 7900) {
        await page.clock.runFor(16); at += 16;
        post = await state();
        const current = await page.screenshot();
        if (post.ready) {
          await take('before-ready', previous); await take('after-ready', current); break;
        }
        pre = post; previous = current;
      }
      check(`${label} ready bracket`, !!post?.ready && !pre.ready, `before=${at - 16}ms after=${at}ms clock`);
      if (!post?.ready || pre.ready) throw new Error(`${label}: no actual before/after ready pair; no substitute frame`);
      const target = post.target;
      const raw = async file => sharp(path.join(run.out, file)).extract({ left: Math.round(target.left), top: Math.round(target.top), width: Math.round(target.right) - Math.round(target.left), height: Math.round(target.bottom) - Math.round(target.top) }).removeAlpha().raw().toBuffer();
      const a = await raw(`${prefix}-before-ready.png`), b = await raw(`${prefix}-after-ready.png`);
      assert.equal(a.length, b.length);
      let sum = 0; for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
      const mean = sum / a.length, edge = Math.max(...edges.map(key => Math.abs(pre.box?.[key] - post.box?.[key])));
      check(`${label} handoff tone <=4/255; edge <=1px`, mean <= 4 && edge <= 1, `mean=${mean.toFixed(4)}/255 edge=${edge.toFixed(4)}px fallback=${post.phase}`);
      check(`${label} seam fallback retains cover`, post.phase === 'face' && !!post.box);
      await page.clock.runFor(400); await take('plus-0400');
      const samples = await page.evaluate(() => window.__flightSamples);
      const flight = samples.filter(s => s.box && s.phase !== 'face' && !s.ready);
      const reversal = monotonic(flight.map(s => s.box), target);
      check(`${label} monotonic to coverBox`, reversal <= .1, `maximum reversal=${reversal.toFixed(4)}px`);
      const blank = samples.filter(s => !s.scene && !s.painted && !s.text);
      check(`${label} no empty-ground frame`, blank.length === 0, `blank=${blank.length}/${samples.length}`);
      if (warmth === 'cold') {
        const first = samples.find(s => s.disc), later = first && samples.find(s => s.disc && s.ms >= first.ms + 500);
        check(`${label} DOM disc turns over 500ms`, !!later && later.disc !== first.disc, `first=${first?.ms}ms later=${later?.ms}ms`);
      }
      check(`${label} no travelling img or scaled raster`, await page.evaluate(() => !document.querySelector('.record-flight img') && [...document.querySelectorAll('.record-flight canvas')].every(c => !getComputedStyle(c).transform.includes('scale'))));
      fs.writeFileSync(path.join(run.out, `${prefix}-samples.json`), JSON.stringify({ scroll, pre, post, samples }));
      run.extras.push({ file: `${prefix}-samples.json`, of: 'SEQ-projects-record', clock: 'Held virtual clock; real network and shader work, not a speed measurement' });
      await page.evaluate(() => cancelAnimationFrame(window.__flightWatch));
      await page.clock.resume();
      await page.waitForSelector('[data-sleeve-insert][data-home="true"]', { timeout: 30000 });
      await page.goBack(); await page.waitForURL(url => url.pathname === '/projects');
      await page.locator('.notes-record-row').first().waitFor(); await page.waitForTimeout(150);
      const restored = await page.evaluate(() => scrollY);
      check(`${label} Back restores list and scroll`, await page.locator('.notes-record-row').count() === 6 && await page.locator('canvas').count() === 0 && Math.abs(scroll - restored) <= 1, `native route; ${scroll}->${restored}px`);
      await take('Back-list');
      const sheet = `${prefix}.png`; await tileSheet(path.join(run.out, sheet), tiles, { tw: 640, th: 360, cols: 3 }); files.push(sheet);
    });
    done(run, 'SEQ-projects-record', files, { how: 'Records 1/4, cold new context and warm compiled context; 0/240/500, consecutive held-clock frames bracketing actual data-ready, +400 and native Back to the restored list. Checks and exact sample log retained, including failures.' });
  });
  await section(run, 'Deal back to the list', ['SEQ-deal'], async () => {
    const files = [];
    for (const theme of THEMES) await withPage(run, browser, 'V16', theme, {}, async page => {
      await enter(run, page, `/?record=${run.slugs[3]}`);
      await page.clock.install(); await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
      const take = async name => {
        const file = `SEQ-deal-${name}-${theme}.png`;
        await frame(run, page, file, { timed: true, sequence: true }); files.push(file);
      };
      await take('before');
      await page.evaluate(() => { window.__dealLanded = false; addEventListener('needle-drop:scene', e => { if (e.detail.type === 'deal' && e.detail.phase === 'landed') window.__dealLanded = true; }); });
      await page.locator('[data-bar-band="projects"]').click({ force: true, noWaitAfter: true });
      await page.clock.runFor(350); await take('half-0350');
      check(`deal ${theme} midpoint remains in scene`, await page.locator('.needle-canvas').count() === 1 && new URL(page.url()).pathname === '/');
      await page.clock.runFor(450); await page.clock.resume();
      await page.waitForURL(url => url.pathname === '/projects');
      await page.locator('[data-printed-cover][data-painted="true"]').first().waitFor();
      await take('list');
      check(`deal ${theme} lands on six-record list`, await page.evaluate(() => window.__dealLanded === true) && await page.locator('.notes-record-row').count() === 6);
    });
    done(run, 'SEQ-deal', files, { how: 'SLEEVE before PROJECTS, held-clock deal midpoint +350, then the landed list; three frames per theme, no document-commit substitute for the midpoint.' });
  });
  await section(run, 'Projects 8s timeout', ['EX-projects-timeout'], () => withPage(run, browser, 'V16', 'dark', {}, async page => {
    const watchdog = setTimeout(() => { void page.context().close(); }, 45000);
    page.on('close', () => clearTimeout(watchdog));
    await load(run, page, '/projects'); await page.locator('[data-printed-cover][data-painted="true"]').first().waitFor();
    await page.clock.install(); await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
    let released = false; const held = [];
    await page.route('**/*', route => { if (!released && route.request().resourceType() === 'script') held.push(route); else return route.continue(); });
    await page.locator('.notes-record-row').first().click({ force: true, noWaitAfter: true });
    await page.clock.runFor(7999);
    check('timeout not before 8s', !new URL(page.url()).pathname.startsWith('/projects/'));
    await page.clock.runFor(1); released = true;
    await Promise.all(held.map(route => route.continue().catch(() => {})));
    await page.clock.resume();
    await page.waitForURL(url => url.pathname === `/projects/${run.slugs[0]}`, { timeout: 30000 });
    await page.waitForFunction(() => !document.querySelector('[data-record-flight]'));
    check('8s fallback to liner notes', await page.locator('.liner-printed').count() === 1 && await page.locator('canvas').count() === 0, `held scripts=${held.length}`);
    const file = 'EX-projects-timeout.png'; await frame(run, page, file);
    done(run, 'EX-projects-timeout', file, { how: 'Scene scripts held until virtual 8000ms, then released; fallback reaches the chosen plain liner cover.' });
  }));
}
function selfCheck() {
  const b = n => ({ left: n, top: n, right: n + 10, bottom: n + 10 });
  assert.equal(monotonic([b(0), b(5), b(10)], b(10)), 0);
  assert.equal(monotonic([b(0), b(5), b(4)], b(10)), 1);
}
module.exports = { ids, capture, selfCheck };

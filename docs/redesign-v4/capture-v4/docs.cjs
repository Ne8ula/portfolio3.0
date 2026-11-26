// capture-v4: the frames that need no canvas: E1's first paint, E6 liner notes, E7 listing and its
// covers, E8 about and the insert card, E9 the recruiter sheet with WebGL refused.
const path = require('path');
const { STAGE, sharp, sleep, Absent, withPage, load, calm, shot, done } = require('./lib.cjs');
const { tileSheet } = require('./sheets.cjs');

/** Wait for fonts and observable readiness; no guessed document delay. */
async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await calm(page);
}

/**
 * A page's first screen and, with `scrolled`, one scrolled screen: `anchor` uses the page's
 * native fragment offset (including its section heading), or one screen down if absent.
 */
async function pageFrames(run, browser, size, theme, url, { first, scrolled, anchor, noWebgl = false, how }) {
  await withPage(run, browser, size, theme, { noWebgl }, async (page) => {
    await load(run, page, url);
    await settle(page);
    const sceneView = url.startsWith('/?record=') || url === '/?about=1';
    if (sceneView) {
      await page.waitForSelector('[data-nd-stage][data-ready="true"]', { timeout: 120000 });
      await page.evaluate(() => window.__nd.scene.setWeather('clear', { instant: true }));
      await calm(page);
      await page.waitForSelector(url === '/?about=1' ? '[data-tea-text][data-home="true"]' : '[data-sleeve-insert][data-home="true"]');
      if (url === '/?about=1') await require('./direction13.cjs').teaReady(page);
    }
    await shot(run, page, first, `${how}; first screen`);
    if (!scrolled) return;
    if (!sceneView && !url.startsWith('/projects/') && run.items.get(first).status === 'captured' && !(await page.locator(anchor).count())) throw new Absent(`${url} lacks the ${anchor} scrolled-view hook`);
    const moved = await page.evaluate((sel) => {
      const panel = document.querySelector('[role="tabpanel"]:not([hidden])');
      if (panel) { panel.scrollTop = 300 * Math.min(1, innerHeight / 1080, innerWidth / 1500); return panel.scrollTop > 0 ? `insert scrolled ${panel.scrollTop}px` : null; }
      if (location.pathname.startsWith('/projects/')) {
        const before = scrollY;
        scrollTo({ top: 900, behavior: 'instant' });
        if (scrollY <= before) throw new Error(`plain project page did not scroll: ${before} -> ${scrollY}`);
        return `plain page scrollTop ${scrollY}`;
      }
      const el = document.querySelector(sel);
      if (el) {
        el.scrollIntoView({ block: 'start', behavior: 'instant' });
        return `anchor ${sel} brought to y ${Math.round(el.getBoundingClientRect().top)} with the native fragment offset`;
      }
      scrollBy({ top: innerHeight, behavior: 'instant' });
      return scrollY > 0 ? `no ${sel} on the page: scrolled one screen instead (scrollY ${Math.round(scrollY)})` : null;
    }, anchor);
    if (!moved) throw new Absent(sceneView ? `${url}: this part fits without scrolling; amendment 03 assigns the scrolled sleeve view to Tencent Games part 3` : `${url} has no ${anchor} and its window does not scroll: there is no scrolled screen`);
    await sleep(400);
    await shot(run, page, scrolled, `${how}; ${moved}`);
  });
}

/** E1's first frame: what the server's HTML paints before any script runs. */
async function firstPaint(run, browser) {
  await withPage(run, browser, 'V16', 'dark', {}, async (page) => {
    let held = 0;
    await page.route('**/*', (route) => { if (route.request().resourceType() === 'script') held++; else route.continue(); });
    await load(run, page, '/', 'commit');
    await page.waitForFunction(() => document.body && document.readyState !== 'loading', null, { timeout: 15000 }).catch(() => {});
    await sleep(1000);
    await shot(run, page, 'E1-first-paint-V16-dark', `First visit to / with every script request held (${held} held, never answered): the server's HTML and styles alone, 1 s after the document was parsed`, { timed: true });
    await shot(run, page, 'SEQ-loading-held-V16-dark', 'Loading held before script release; requested after the first-paint screenshot', { timed: true });
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });
}

/** E7: the listing, and its six covers together. */
async function listing(run, browser) {
  await withPage(run, browser, 'V16', 'dark', {}, async (page) => {
    await load(run, page, '/projects');
    await settle(page);
    await shot(run, page, 'E7-projects-V16-dark', 'Direct load of /projects; first screen');
    if (run.items.get('E7-projects-V16-dark').status === 'absent') throw new Absent('/projects is still the print-era listing; its covers are not Needle Drop evidence');
    const covers = '[data-cover]';
    if ((await page.locator(covers).count()) < 6) throw new Absent('/projects holds fewer than six [data-cover] nodes');
    const tiles = [];
    const source = path.join(run.out, run.items.get('E7-projects-V16-dark').file);
    for (let i = 0; i < 6; i++) {
      const el = page.locator(covers).nth(i);
      const b = await el.boundingBox();
      if (!b || b.x < 0 || b.y < 0 || b.x + b.width > 1920 || b.y + b.height > 1080) throw new Error(`cover ${i + 1} is not wholly in the listing's first screen`);
      tiles.push({ input: await sharp(source).extract({ left: Math.floor(b.x), top: Math.floor(b.y), width: Math.floor(b.width), height: Math.floor(b.height) }).png().toBuffer(), label: (await el.getAttribute('data-cover')) || `cover ${i + 1}` });
    }
    const file = `E7-covers-V16-${page.nd.tag}.png`;
    await tileSheet(path.join(run.out, file), tiles, { tw: 400, th: 400, cols: 6 });
    done(run, 'E7-covers-V16-dark', file, { how: `The first six \`${covers}\` nodes of /projects, each cut at 100% and fitted whole into 400 x 400, in page order`, url: '/projects', theme: page.nd.tag });
  });
}

/** E8: the cartridge at home, and a timed observation of its flight. */
async function contact(run, browser) {
  await withPage(run, browser, 'V16', 'dark', {}, async page => {
    await require('./stage.cjs').enter(run, page);
    await page.clock.install();
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
    await page.locator('[data-bar-band="contact"]').click({ force: true });
    await page.clock.runFor(1000);
    await shot(run, page, 'E8-mid-V16-dark', 'Contact cartridge flight at 1000 ms; one frame of SEQ-contact, not a ready card', { timed: true, sequence: true });
    await page.clock.runFor(1600);
    await page.clock.resume();
    await page.waitForSelector('[data-contact-card][data-ready="true"]', { timeout: 120000 });
    await shot(run, page, 'E8-contact-V16-dark', 'Contact cartridge ready after a real bar click from MAIN');
  });
}

module.exports = { pageFrames, firstPaint, listing, contact };

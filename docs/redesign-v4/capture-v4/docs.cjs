// capture-v4: the frames that need no canvas: E1's first paint, E6 liner notes, E7 listing and its
// covers, E8 about and the insert card, E9 the recruiter sheet with WebGL refused.
const path = require('path');
const { STAGE, sharp, sleep, Absent, withPage, load, calm, shot, done } = require('./lib.cjs');
const { tileSheet } = require('./sheets.cjs');

/** A document page has settled: the network is quiet (soft: a dev server keeps sockets open) and half a second has passed. */
async function settle(page) {
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await sleep(500);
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
      await calm(page);
      await page.waitForSelector(url === '/?about=1' ? '[data-tea-text][data-home="true"]' : '[data-sleeve-insert][data-home="true"]');
      if (url === '/?about=1' && !(await page.evaluate(() => Number.isFinite(window.__nd?.scene.info().tea?.pitch)))) throw new Absent('Amendment 06 overhead tea scene has not landed: info().tea.pitch absent');
    }
    await shot(run, page, first, `${how}; first screen`);
    if (!scrolled) return;
    if (!sceneView && !url.startsWith('/projects/') && run.items.get(first).status === 'captured' && !(await page.locator(anchor).count())) throw new Absent(`${url} lacks the ${anchor} scrolled-view hook`);
    const moved = await page.evaluate((sel) => {
      const panel = document.querySelector('[role="tabpanel"]:not([hidden])');
      if (panel) { panel.scrollTop = 300 * Math.min(1, innerHeight / 1080, innerWidth / 1500); return `insert scrolled ${panel.scrollTop}px`; }
      if (location.pathname.startsWith('/projects/')) { scrollTo(0, 900); return `plain page scrollTop ${scrollY}`; }
      const el = document.querySelector(sel);
      if (el) {
        el.scrollIntoView({ block: 'start', behavior: 'instant' });
        return `anchor ${sel} brought to y ${Math.round(el.getBoundingClientRect().top)} with the native fragment offset`;
      }
      scrollBy({ top: innerHeight, behavior: 'instant' });
      return scrollY > 0 ? `no ${sel} on the page: scrolled one screen instead (scrollY ${Math.round(scrollY)})` : null;
    }, anchor);
    if (!moved) throw new Absent(`${url} has no ${anchor} and its window does not scroll: there is no scrolled screen`);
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

/** E8: the insert card, by one real click on the top line's contact link from `/`. */
async function contact(run, browser) {
  await withPage(run, browser, 'V16', 'dark', {}, async (page) => {
    await load(run, page, '/');
    await settle(page);
    if (run.stage === 'present') await page.waitForSelector(`${STAGE}[data-ready="true"]`, { timeout: 45000 });
    await calm(page);
    const link = page.locator('a[href$="#contact"]:visible').first();
    if (!(await link.count())) throw new Absent('/ has no visible a[href$="#contact"]: the insert card has no link');
    const label = (await link.innerText()).replace(/\s+/g, ' ').trim();
    await page.clock.install();
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
    await link.click();
    const card = page.locator('#contact').first();
    if (!(await card.count())) throw new Absent('no #contact element after the click: the insert card is not built');
    await card.waitFor({ state: 'visible', timeout: 5000 });
    await page.clock.runFor(300);
    await shot(run, page, 'E8-mid-V16-dark', 'One real click from MAIN; capture clock held 300 ms into the contact mist transition', { timed: true, sequence: true });
    await page.clock.runFor(400);
    if (await card.getAttribute('aria-modal') !== 'true') throw new Error('Contact card did not open its dialog');
    await shot(run, page, 'E8-contact-V16-dark', `One real click on "${label}" (a[href$="#contact"]) from / ${run.stage === 'present' ? '(MAIN)' : '(this build has no stage: the card stands over what / shows)'}`);
  });
}

module.exports = { pageFrames, firstPaint, listing, contact };

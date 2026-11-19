// capture-v4: the document pages. E6 (project pages) and /about by direct load; the contact slip,
// E7 (listing) and the summary by real clicks in the bail; E9 (recruiter version, WebGL forced off).
const { V16, open, goto, settle, settleDoc, state, checkGpu, shot, crop, note, miss, probe: optional } = require('./lib.cjs');
const probes = require('./probes.cjs');

const tag = ([w, h]) => `${w}x${h}`;
const heads = (page) => page.evaluate(() => ({
  url: location.pathname + location.search,
  h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.replace(/\s+/g, ' ').trim()),
  place: (document.querySelector('.place-marker') || {}).textContent || null,
  back: (document.querySelector('.bail-left > .stub') || {}).textContent || null,
  height: document.documentElement.scrollHeight,
  canvasStage: document.querySelectorAll('[data-feed-stage]').length,
}));
const describe = (d) => `url ${d.url}, h1 ${JSON.stringify(d.h1)}, place "${(d.place || '').trim()}", return "${(d.back || '').trim()}"`;
const FULL_NOTE = 'full-page screenshot: the sticky bail and tabs are drawn where the capture tool places them, not where a visitor sees them';

/** E6: first screen, one screen down, and the whole page, for each slug. */
async function projects(run, browser, size, slugs, { prefix = 'E6', id = 'E6', firstOnly = false, crops = false } = {}) {
  const { ctx, page } = await open(run, browser, size, { where: `${id} project pages` });
  try {
    for (const slug of slugs) {
      const res = await settleDoc(page, `/projects/${slug}`);
      const d = await heads(page);
      if (!res || res.status() !== 200) { miss(run, `${prefix} ${slug} ${tag(size)}`, `/projects/${slug} answered HTTP ${res && res.status()}`); continue; }
      const how = `Direct load of /projects/${slug} in a fresh context; fonts, covers and the route print-in waited for`;
      await shot(run, page, `${prefix}-${slug}-1-first-${tag(size)}.jpg`, id, `Project page, first screen (${describe(d)})`, how);
      if (firstOnly) continue;
      await page.evaluate(() => scrollTo(0, innerHeight));
      await page.waitForTimeout(400);
      await shot(run, page, `${prefix}-${slug}-2-scrolled-${tag(size)}.jpg`, id, `Project page, scrolled: scrollTo(0, ${size[1]}) reached scrollY ${await page.evaluate(() => Math.round(scrollY))} of a ${d.height} px page`, `${how}; then scrollTo(0, innerHeight)`);
      if (crops && slug === slugs[0]) {
        await crop(run, page, 'crop-E6-1.jpg', 'E6 chrome', ['.project-form .form-perf', '.form-perf'], `E6 chrome: the first form perforation and its label on /projects/${slug}`, 'Clip of the E6 page at the scroll position stated', 'start');
        await crop(run, page, 'crop-E6-2.jpg', 'E6 chrome', ['.project-pagination', '.project-actions'], `E6 chrome: the left end of the adjacent-sheet stubs at the foot of /projects/${slug}`, 'Clip of the E6 page at the scroll position stated', 'start');
      }
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(300);
      await shot(run, page, `${prefix}-${slug}-3-full-${tag(size)}.jpg`, id, `Project page, whole page (${d.height} px tall; ${FULL_NOTE})`, `${how}; scrolled back to the top, fullPage screenshot`, { fullPage: true });
    }
  } finally {
    await ctx.close();
  }
}

/** E8's /about by direct load, and the contact slip over it. */
async function about(run, browser) {
  const { ctx, page } = await open(run, browser, V16, { where: 'E8 about' });
  try {
    const res = await settleDoc(page, '/about');
    const d = await heads(page);
    if (!res || res.status() !== 200) return miss(run, 'E8 about', `/about answered HTTP ${res && res.status()}`);
    await shot(run, page, 'E8-1-about-first-1920x1080.jpg', 'E8', `About, first screen (${describe(d)})`, 'Direct load of /about');
    await shot(run, page, 'E8-2-about-full-1920x1080.jpg', 'E8', `About, whole page (${d.height} px tall; ${FULL_NOTE})`, 'Direct load of /about; fullPage screenshot', { fullPage: true });
    await openContact(page);
    await shot(run, page, 'E8-4-contact-slip-on-about-1920x1080.jpg', 'E8', `Contact slip open over /about (${await slipText(page)})`, 'Real mouse click on CONTACT in the bail on /about; slip animation left to finish; pointer then parked bottom-left');
  } finally {
    await ctx.close();
  }
}

async function openContact(page) {
  const box = await page.locator('.bail-nav [aria-haspopup="dialog"]').boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.locator('dialog[open], [role="dialog"]').first().waitFor({ timeout: 8000 });
  await page.evaluate(() => Promise.all([...document.querySelectorAll('dialog')].flatMap((el) => el.getAnimations({ subtree: true })).map((a) => a.finished.catch(() => {}))));
  await page.waitForTimeout(300);
  await page.mouse.move(4, page.viewportSize().height - 4);
  await page.waitForTimeout(200);
}
const slipText = (page) => page.evaluate(() => { const el = document.querySelector('dialog[open], [role="dialog"]'); if (!el) return 'no dialog in the DOM'; const r = el.getBoundingClientRect(); return `dialog box x ${Math.round(r.left)}, y ${Math.round(r.top)}, ${Math.round(r.width)} x ${Math.round(r.height)} px in a ${innerWidth} x ${innerHeight} viewport, ${Math.max(0, Math.round(Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)))} px of its height on screen; text: "${el.textContent.replace(/\s+/g, ' ').trim().slice(0, 160)}"`; });

/** From the main view by the bail alone: the contact slip, then the listing (E7), then the summary; one real click each. */
async function fromNav(run, browser) {
  const lines = [];
  const { ctx, page } = await open(run, browser, V16, { where: 'E8 from the nav' });
  try {
    await settle(page, '/');
    let s = await state(page);
    checkGpu(run, s);
    await openContact(page);
    await shot(run, page, 'E8-3-contact-slip-from-desk-1920x1080.jpg', 'E8', `Contact slip open over the main view (${await slipText(page)}; CONTACT aria-expanded ${await page.locator('.bail-nav [aria-haspopup="dialog"]').getAttribute('aria-expanded')})`, 'Real mouse: from a settled / one click on CONTACT in the bail; slip animation left to finish; pointer then parked bottom-left');
    lines.push(`contact, from rest\nINPUT 1: mouse click on CONTACT in the bail\n    url after: ${(await state(page)).url}\n    changed: contact slip opened (${await slipText(page)})\n    frame: E8-3-contact-slip-from-desk-1920x1080.jpg`);
    await page.keyboard.press('Escape');
    await page.locator('dialog[open], [role="dialog"]').first().waitFor({ state: 'detached', timeout: 5000 }).catch(() => note(run, 'E8: the contact slip was still in the DOM 5 s after Escape'));

    for (const [href, file, id, what] of [['/projects', 'E7-listing-1920x1080.jpg', 'E7', 'The listing'], ['/summary', 'E8-5-summary-from-nav-1920x1080.jpg', 'E8', 'Summary, first screen']]) {
      const from = (await heads(page)).url;
      const link = await page.locator(`.bail-nav a[href="${href}"]`).boundingBox();
      await page.mouse.click(link.x + link.width / 2, link.y + link.height / 2);
      await page.waitForURL('**' + href, { timeout: 60000 });
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => [...document.querySelectorAll('.cover-plate canvas')].every((el) => el.dataset.painted === 'true') && !document.querySelector('.route-reveal.is-printing'), null, { timeout: 8000 }).catch(() => {});
      await page.mouse.move(4, 1076);
      await page.waitForTimeout(900);
      const d = await heads(page);
      const rows = href === '/projects' ? `; ${await page.locator('.listing-row').count()} rows with class listing-row in the DOM` : '';
      await shot(run, page, file, id, `${what} (${describe(d)}${rows})`, `Real mouse: one click on ${href.slice(1).toUpperCase()} in the bail of ${from}; pointer then parked bottom-left`);
      if (href === '/projects') await optional(run, 'crop-E7-1', () => probes.fixed(run, page, 'crop-E7-1.jpg', 'E7 probe', 'E7 probe: the listing interior', [900, 400], `Clip of the page ${file} shows, same moment`));
      lines.push(`${href.slice(1)}, from ${from}
INPUT 1: mouse click on ${href.slice(1).toUpperCase()} in the bail
    url after: ${d.url}
    changed: h1 ${JSON.stringify(d.h1)}; place "${(d.place || '').trim()}"; return "${(d.back || '').trim()}"
    frame: ${file}`);
      if (href === '/summary') await shot(run, page, 'E8-6-summary-full-1920x1080.jpg', 'E8', `Summary, whole page (${d.height} px tall; ${FULL_NOTE})`, 'Same page; fullPage screenshot', { fullPage: true });
    }
    return lines;
  } finally {
    await ctx.close();
  }
}

/** The WebGL stub the brief specifies; runs before any page script. */
const noWebGL = () => {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    return type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl' ? null : get.call(this, type, ...rest);
  };
};

/** E9: `/` with renderer failure forced. Returns the line the log quotes. */
async function recruiter(run, browser, size, { crops = false, full = false } = {}) {
  const { ctx, page } = await open(run, browser, size, { init: noWebGL, where: 'E9 recruiter' });
  try {
    await goto(page, '/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => !document.querySelector('.route-reveal.is-printing'), null, { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const d = await heads(page);
    const probe = await page.evaluate(() => ['webgl2', 'webgl', 'experimental-webgl'].map((t) => `${t}: ${document.createElement('canvas').getContext(t) === null ? 'null' : 'CONTEXT'}`).join(', '));
    const offline = /offline/i.test(d.place || '');
    const line = `E9 ${tag(size)}: getContext stubbed (${probe}); the page reports the offline state: ${offline ? 'YES' : 'NO'} (place marker "${(d.place || '').trim()}"; stage with canvas in the DOM: ${d.canvasStage}; h1 ${JSON.stringify(d.h1)})`;
    console.log(`  ${line}`);
    if (!offline) miss(run, `E9 ${tag(size)} offline state`, `with WebGL stubbed out the place marker reads "${(d.place || '').trim()}", not an offline state`);
    const how = 'Direct load of / in a fresh context with HTMLCanvasElement.prototype.getContext stubbed to return null for webgl, webgl2 and experimental-webgl before any script';
    await shot(run, page, `E9-1-first-${tag(size)}.jpg`, 'E9', `Recruiter version, first screen (${describe(d)}; reports offline: ${offline ? 'yes' : 'NO'})`, how);
    const measured = { size: tag(size), first: await probes.measure(page).catch(() => null), scrolled: null };
    await page.evaluate(() => scrollTo(0, innerHeight));
    await page.waitForTimeout(400);
    await shot(run, page, `E9-2-scrolled-${tag(size)}.jpg`, 'E9', `Recruiter version, scrolled: scrollTo(0, ${size[1]}) reached scrollY ${await page.evaluate(() => Math.round(scrollY))} of a ${d.height} px page (the page's end when that is less than ${size[1]})`, `${how}; then scrollTo(0, innerHeight)`);
    measured.scrolled = await probes.measure(page).catch(() => null);
    if (measured.first) run.offline.push(measured);
    if (crops) {
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(300);
      const clip = 'Clip of the E9 1920x1080 first screen (same load, scrolled back to the top)';
      await optional(run, 'crop-E9-3', () => probes.fixed(run, page, 'crop-E9-3.jpg', 'E9 probe', 'E9 probe: the listing region of the offline first screen', [1000, 600], clip));
      await optional(run, 'crop-E9-4', () => probes.fixed(run, page, 'crop-E9-4.jpg', 'E9 probe', 'E9 probe: the offline first screen away from the bail (plate, feed line, sheet edge)', [628, 230], clip));
      await optional(run, 'crop-E9-5', () => crop(run, page, 'crop-E9-5.jpg', 'E9 probe', ['main p.lead', 'p.lead', 'main p'], 'E9 plain text: the middle of the summary lead paragraph on the offline first screen', clip));
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(300);
      await crop(run, page, 'crop-E9-1.jpg', 'E9 chrome', ['.bail-left'], 'E9 chrome: the bail with the offline place marker', 'Clip of the E9 1920x1080 first screen', 'start');
      await crop(run, page, 'crop-E9-2.jpg', 'E9 chrome', ['.listing-row', '.form-perf'], 'E9 chrome: the first listing row of the summary sheet (number chip, title, data lines)', 'Clip of the E9 1920x1080 page', 'start');
    }
    if (full) {
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(300);
      await shot(run, page, `E9-3-full-${tag(size)}.jpg`, 'E9', `Recruiter version, whole page (${d.height} px tall; ${FULL_NOTE})`, `${how}; fullPage screenshot`, { fullPage: true });
    }
    return line;
  } finally {
    await ctx.close();
  }
}

module.exports = { projects, about, fromNav, recruiter };

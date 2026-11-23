const assert = require('node:assert/strict');
const path = require('node:path');
const { open, load, calm } = require('./lib.cjs');
const states = [
  ['DESK', '/'], ['CRATE', '/?view=crate'], ['DECK', '/?record=songofmaka'], ['NOTES', '/projects/songofmaka'],
  ['SUMMARY', '/summary'], ['ASK', '/?ask=1'], ['PROJECTS', '/projects'], ['ABOUT', '/about'], ['CONTACT', '/'],
];
assert.equal(new Set(states.map(([place]) => place)).size, 9);

async function settled(env, page, route) {
  await load(env, page, route);
  if (route.split('?')[0] === '/') await page.waitForSelector('[data-nd-stage][data-ready="true"]', { timeout: 45000 });
  await calm(page);
}
function inspectBand() {
  const visible = n => n.checkVisibility() && getComputedStyle(n).visibility !== 'hidden';
  const rect = n => n.getBoundingClientRect().toJSON();
  const places = [...document.querySelectorAll('[data-place]')].filter(visible), place = places[0];
  const band = [...document.querySelectorAll('.notes-topline')].find(visible), box = rect(band);
  const margin = Math.max(12, 16 * Math.min(innerWidth / 1500, innerHeight / 1080));
  const parts = [...band.querySelectorAll('.player-loose,.player-caption,.player-choice-arm [data-form="arm"],.notes-way-back,.notes-record-index')].filter(visible);
  const escapes = parts.map(n => ({ text: n.textContent, rect: rect(n) })).filter(({ rect: r }) => r.x < margin - .1 || r.y < margin - .1 || r.right > innerWidth - margin + .1 || r.bottom > box.bottom - margin + .1);
  const headings = [...document.querySelectorAll('h1,h2')].filter(visible).map(rect).filter(r => r.bottom > box.bottom && r.y < innerHeight);
  const collisions = headings.flatMap(h => parts.map(rect).filter(c => Math.hypot(Math.max(0, h.x - c.right, c.x - h.right), Math.max(0, h.y - c.bottom, c.y - h.bottom)) < margin - .1));
  const targets = [...band.querySelectorAll('a,button')].filter(visible).map(n => ({ text: n.textContent, rect: rect(n) })).filter(({ rect: r }) => r.width < 43.99 || r.height < 43.99);
  const s = getComputedStyle(place), jade = s.getPropertyValue('--nd-jade').trim();
  const color = document.createElement('span'); color.style.color = jade; document.body.append(color); const rgb = getComputedStyle(color).color; color.remove();
  return { count: places.length, place: place.dataset.place, text: place.textContent, rect: rect(place), band: box,
    rim: getComputedStyle(place.querySelector('.player-rim')).stroke, jade: rgb,
    destination: band.querySelector('.notes-sides [aria-current="page"] .player-caption')?.textContent ?? null,
    pose: band.querySelector('.notes-sides [data-form="arm"]')?.dataset.pose,
    h1: [...document.querySelectorAll('h1')].filter(visible).map(n => n.textContent),
    label: place.querySelector('[data-control-text="label"]')?.textContent ?? '',
    returnLabel: place.querySelector('.player-place-return')?.textContent ?? '',
    F1: collisions.length === 0, collisions, F2: escapes.length === 0, escapes, targets, targetPass: !targets.length };
}
async function bands(env, browser, out, report, legacy) {
  report.bands = []; report.returns = []; report.chrome = []; report.scroll = []; report.relations = [];
  for (const theme of ['dark', 'light']) {
    const page = await open(env, browser, 'V16', theme);
    try {
      let baseline;
      for (const [place, route] of states) {
        await settled(env, page, route);
        if (place === 'CONTACT') { await page.locator('.notes-sides a[href="#contact"]:visible').click(); await page.waitForSelector('[data-contact-open]'); await calm(page); }
        await page.mouse.move(1, 1);
        const result = await page.evaluate(inspectBand);
        baseline ??= result.rect;
        const sameSlot = ['x', 'y', 'width', 'height'].every(k => Math.abs(result.rect[k] - baseline[k]) <= 2);
        const destination = ['ASK', 'PROJECTS', 'ABOUT', 'CONTACT'].includes(place) ? place : null;
        const pass = result.count === 1 && result.place === place && result.text.includes(place) && sameSlot && result.rim === result.jade && result.destination === destination && result.pose === (destination ? 'lowered' : 'parked') && result.label === (place === 'DESK' ? '' : 'ESC') && (place === 'DESK' ? !result.returnLabel : !!result.returnLabel) && result.h1.length === 1 && result.F1 && result.F2 && result.targetPass && result.band.height === 128;
        report.bands.push({ theme, route, expected: place, sameSlot, pass, ...result });
        await page.screenshot({ path: path.join(out, `band-${place.toLowerCase()}-V16-${theme}.png`), clip: { x: 0, y: 0, width: 1920, height: 128 } });
      }
      // Both ways of reaching notes, the nested Escape road, and contact over a DOM document.
      await settled(env, page, '/?view=crate');
      for (const [key, expected] of [['Enter', 'DECK'], ['Enter', 'DECK'], ['Escape', 'DECK'], ['f', 'NOTES'], ['Escape', 'DECK'], ['Escape', 'CRATE'], ['Escape', 'DESK']]) {
        await page.keyboard.press(key); await calm(page);
        const result = await page.evaluate(inspectBand);
        report.returns.push({ theme, key, expected, actual: result.place, label: result.returnLabel, pass: result.place === expected && result.count === 1 });
      }
      for (const [route, back] of [['/summary?ask=1#ask', 'SUMMARY'], ['/summary#contact', 'SUMMARY'], ['/projects#contact', 'PROJECTS']]) {
        await settled(env, page, route);
        const result = await page.evaluate(inspectBand);
        const sameSlot = ['x', 'y', 'width', 'height'].every(k => Math.abs(result.rect[k] - baseline[k]) <= 2);
        const legendInside = await page.locator('[data-place]:visible').evaluate(node => {
          const p = node.getBoundingClientRect(), l = node.querySelector('.player-place-return').getBoundingClientRect();
          return l.left >= p.left && l.right <= p.right && l.top >= p.top && l.bottom <= p.bottom;
        });
        report.bands.push({ theme, route, expected: route.includes('ask=') ? 'ASK' : 'CONTACT', ...result, sameSlot, legendInside, pass: result.count === 1 && result.place === (route.includes('ask=') ? 'ASK' : 'CONTACT') && sameSlot && legendInside && result.h1.length === 1 && result.F1 && result.F2 });
        await page.screenshot({ path: path.join(out, `band-${result.place.toLowerCase()}-from-${back.toLowerCase()}-V16-${theme}.png`), clip: { x: 0, y: 0, width: 1920, height: 128 } });
        await page.keyboard.press('Escape'); await calm(page);
        report.returns.push({ theme, route, key: 'Escape', expected: back, actual: await page.locator('[data-place]:visible').getAttribute('data-place'), pass: await page.locator('[data-place]:visible').getAttribute('data-place') === back });
      }
      const expected = {}, profile = await legacy.source('lib/portfolio/profile.ts', 'PROFILE'), projects = await legacy.source('lib/projects/catalog.ts', 'PROJECTS');
      legacy.flatten(profile, 'profile', expected); for (const p of projects) legacy.flatten(p, `projects.${p.slug}`, expected);
      for (const [width, height] of [[1920, 1080], [1280, 900], [1024, 768], [768, 1024]]) {
        await page.setViewportSize({ width, height }); await settled(env, page, '/summary');
        const old = await legacy.measure(page, expected);
        // §06 supersedes only the old requirement for a lowered destinations Arm on SUMMARY.
        old.tests['3-rest-arms'] = old.restArms[0].lowered === 0 && old.restArms[1].lowered === 1;
        report.chrome.push({ width, height, theme, ...old });
        const samples = await legacy.scrollChecks(page);
        // Keep the old raw SVG bounds: lead-in circles extend outside their clipped plinth.
        for (const sample of samples) {
          await page.evaluate(y => scrollTo(0, y), sample.scrollY);
          sample.clippedBandF2 = (await page.evaluate(inspectBand)).F2;
        }
        report.scroll.push({ width, height, theme, samples });
        await page.evaluate(() => scrollTo(0, 0));
        const result = await page.evaluate(inspectBand);
        report.bands.push({ width, theme, route: '/summary', expected: 'SUMMARY', ...result, pass: result.count === 1 && result.F1 && result.F2 && result.targetPass });
      }
      await page.setViewportSize({ width: 1920, height: 1080 }); await settled(env, page, '/summary');
      report.relations.push({ theme, rows: await legacy.relation(page, '.notes-summary') });
      await page.mouse.wheel(0, 700); await calm(page);
      const before = await page.evaluate(() => scrollY);
      await page.locator('.notes-sides a[href="#contact"]').click(); await calm(page);
      const during = await page.evaluate(() => scrollY);
      await page.locator('[data-place] a').click(); await calm(page);
      const after = await page.evaluate(() => scrollY), actual = await page.locator('[data-place]').getAttribute('data-place');
      report.returns.push({ theme, route: '/summary#contact', action: 'place Player click after scroll', before, during, after, actual, pass: before > 0 && before === during && before === after && actual === 'SUMMARY' });
    } finally { await page.context().close(); }
  }
}
module.exports = { bands, settled, inspectBand };

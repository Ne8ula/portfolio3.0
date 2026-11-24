// Standalone idiom evidence: real Tab focus and the document's own scroll Side.
const assert = require('node:assert/strict');
const { THEMES, wanted, withPage, load, calm, shot, missing, Absent, section } = require('./lib.cjs');
const cases = [
  ['EX-focus-band', '/', '[data-bar-band="projects"]'],
  ['EX-focus-crate', '/?view=crate', '.needle-crate-cue'],
  ['EX-focus-summary-row', '/summary', '.notes-summary .player-row'],
  ['EX-focus-project-link', '/projects/songofmaka', '.liner-links .notes-back-link'],
  ['EX-scroll-summary', '/summary'],
  ['EX-scroll-project', '/projects/songofmaka'],
];
const groups = cases.map(([id]) => id);
const ids = () => groups.flatMap(id => THEMES.map(theme => `${id}-V16-${theme}`));

async function tabTo(page, selector) {
  for (let count = 1; count <= 100; count++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(sel => document.activeElement?.matches(sel), selector)) return count;
  }
  throw new Error(`100 real Tab presses did not reach ${selector}`);
}
function inspectFocus() {
  const node = document.activeElement, style = getComputedStyle(node), box = node.getBoundingClientRect();
  const sample = document.createElement('span'); sample.style.color = style.getPropertyValue('--nd-jade'); document.body.append(sample);
  const jade = getComputedStyle(sample).color; sample.remove();
  const barRing = node.closest('[data-bar]')?.querySelector('[data-bar-focus]');
  const marker = node.closest('.notes')?.querySelector('[data-focus-marker]'), ring = (barRing ?? marker)?.querySelector('[data-focus-ink]');
  const drawing = barRing ?? marker, radii = new Set([...drawing?.querySelectorAll('circle') ?? []].map(n => n.getAttribute('r')));
  const label = !!drawing?.querySelector('[data-focus-label]') || !!node.closest('.player')?.querySelector('[data-label-circle]') || !!node.querySelector('[data-part="numeral"], .notes-tab, [data-label-circle]');
  const r = ring?.getBoundingClientRect(), weight = ring ? parseFloat(getComputedStyle(ring).strokeWidth) : 0;
  return { bar: !!node.closest('[data-bar]'), pointers: document.querySelectorAll('[data-pointer]').length, outlineColor: style.outlineColor, outlineWidth: parseFloat(style.outlineWidth), tag: node.tagName, text: node.textContent, focusVisible: node.matches(':focus-visible'), outline: style.outlineStyle,
    rings: radii.size, label, marker: barRing ? 'bar' : marker?.dataset.focusMarker, ring: r?.toJSON(), weight, color: ring ? getComputedStyle(ring).stroke : null, jade, shadow: style.boxShadow,
    rect: box.toJSON(), visible: node.checkVisibility() && box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth,
    whole: !!r && r.left - weight / 2 >= 0 && r.top - weight / 2 >= 0 && r.right + weight / 2 <= innerWidth && r.bottom + weight / 2 <= innerHeight };
}
function inspectScroll() {
  const node = document.querySelector('.notes-scroll .player-scroll'), box = node.getBoundingClientRect();
  const heads = [...document.querySelectorAll('.notes-page [data-track],.notes-page [data-section-player]')].filter(n => n.checkVisibility());
  const active = Math.max(0, heads.filter(n => n.getBoundingClientRect().top <= innerHeight * .4).length - 1);
  const arm = node.querySelector('[data-form="arm"]'), progress = scrollY / (document.documentElement.scrollHeight - innerHeight);
  return { progress, percent: Number(node.getAttribute('aria-valuenow')), label: node.getAttribute('aria-valuetext'), expectedLabel: heads[active]?.dataset.sectionHan ?? '',
    radiusError: Math.abs(Math.hypot(Number(arm.dataset.tipX) - 32, Number(arm.dataset.tipY) - 32) - 32 * (.96 - .32 * progress)),
    forms: [...node.querySelectorAll('[data-form]')].map(n => n.dataset.form), rect: box.toJSON(), visible: node.checkVisibility() && box.top >= 0 && box.bottom <= innerHeight };
}
async function capture(run, browser, theme) {
  const results = [];
  for (const [group, route, selector] of cases) {
    const id = `${group}-V16-${theme}`;
    if (!wanted(run, id)) continue;
    await section(run, id, [id], () => withPage(run, browser, 'V16', theme, {}, async page => {
      await load(run, page, route);
      if (route.split('?')[0] === '/') await page.waitForSelector('[data-nd-stage][data-ready="true"]', { timeout: 45000 });
      if (route.split('?')[0] === '/') await page.evaluate(() => window.__nd.scene.setWeather('clear', { instant: true }));
      await calm(page); await page.mouse.move(1, 1);
      let check, how;
      if (selector) {
        if (!await page.locator(selector).count()) throw new Absent(`no focus target ${selector} at ${route}`);
        const tabs = await tabTo(page, selector); await calm(page);
        check = { tabs, ...await page.evaluate(inspectFocus) };
        check.pass = check.bar ? check.pointers === 1 && check.focusVisible && check.outline !== 'none' && check.outlineWidth > 0 && check.outlineColor === check.jade && check.visible : check.rings >= 2 && check.label && check.focusVisible && check.outline === 'none' && check.marker && check.weight >= 3 && check.color === check.jade && check.shadow === 'none' && check.visible && check.whole;
        how = `${tabs} real Tab presses from a fresh ${route}; keyboard focus on ${selector}; no focus() or injected style`;
      } else {
        if (!await page.locator('.notes-scroll .player-scroll').count()) throw new Absent('this build has no document scroll Side; native document scrolling remains');
        const distance = await page.evaluate(() => (document.documentElement.scrollHeight - innerHeight) / 2);
        await page.mouse.wheel(0, distance); await calm(page);
        check = await page.evaluate(inspectScroll);
        check.pass = check.progress > .4 && check.progress < .6 && Math.abs(check.percent - check.progress * 100) <= 1 && (!check.expectedLabel || check.label === check.expectedLabel) && check.radiusError < .1 && check.forms.includes('side') && check.forms.includes('arm') && check.visible;
        how = `Real mouse wheel to the middle of ${route}; the site's banded scroll Side and Arm, no replacement scrollbar`;
      }
      const item = await shot(run, page, id, how);
      if (item) item.interaction = check;
      results.push({ id, ...check });
      // Preserve the diagnostic frame even when its style or relation fails.
      if (!check.pass && item) {
        item.diagnosticFile = item.file; delete item.file;
        missing(run, id, 'focus/scroll defect; diagnostic frame retained');
      }
      assert(check.pass, `${id}: focus/scroll defect (diagnostic frame retained)`);
    }));
  }
  return results;
}
function selfCheck() {
  assert.equal(ids().length, 12);
  assert.equal(new Set(ids()).size, 12);
  const run = { only: ['EX-focus-band'] };
  assert(wanted(run, 'EX-focus-band-V16-dark'));
  assert(!wanted(run, 'EX-focus-crate-V16-dark'));
  assert(!wanted(run, 'E3-main-V16-dark'));
  assert(wanted({ only: ['EX'] }, 'EX-scroll-project-V16-light'));
  assert(wanted({ only: ['E5'] }, 'E5c-deck-V16-dark'));
}
module.exports = { groups, ids, capture, selfCheck };

const assert = require('node:assert/strict');
const path = require('node:path');
const { open, calm, SIZES } = require('./lib.cjs');
const { settled } = require('./r6-band.cjs');
const numerals = ['壹', '贰', '叁', '肆', '伍', '陆'];
assert.equal(new Set(numerals).size, 6);

function inspectCue() {
  const cue = document.querySelector('.needle-crate-cue'), proof = document.querySelector('.needle-proof');
  const box = cue.getBoundingClientRect(), p = proof.getBoundingClientRect(), u = Math.min(innerWidth / 1500, innerHeight / 1080);
  const overlap = r => box.left < r.right && box.right > r.left && box.top < r.bottom && box.bottom > r.top;
  const solids = window.__nd.scene.anchors().solids ?? [];
  const lettering = [...document.querySelectorAll('.needle-page h1,.notes-topline,.needle-now,.needle-hover')].filter(n => n.checkVisibility()).map(n => n.getBoundingClientRect());
  const label = cue.querySelector('.player-label-text'), s = getComputedStyle(label), color = document.createElement('span');
  color.style.color = s.getPropertyValue('--nd-jade'); document.body.append(color); const jade = getComputedStyle(color).color; color.remove();
  const result = { box: box.toJSON(), proof: p.toJSON(), gap: (box.top - p.bottom) / u, aligned: Math.abs(box.left - p.left) < .1,
    numeral: label.textContent, jade: s.fill === jade, legends: [...cue.querySelectorAll('[data-control-text="legend"]')].map(n => n.textContent),
    coveredProof: overlap(p), coveredScene: solids.filter(overlap), coveredLettering: lettering.filter(overlap).map(r => r.toJSON()), withinViewport: box.bottom <= innerHeight && box.right <= innerWidth };
  result.pass = Math.abs(result.gap - 24) < .1 && result.aligned && result.jade && !result.coveredProof && !result.coveredScene.length && !result.coveredLettering.length && result.withinViewport;
  return result;
}
async function crates(env, browser, out, report, legacy) {
  report.crates = []; report.crateInputs = [];
  const projects = await legacy.source('lib/projects/catalog.ts', 'PROJECTS');
  for (const theme of ['dark', 'light']) {
    const page = await open(env, browser, 'V16', theme);
    try {
      for (const [size, [width, height]] of Object.entries(SIZES)) {
        await page.setViewportSize({ width, height }); await settled(env, page, '/?view=crate');
        const layout = await page.evaluate(inspectCue);
        report.crates.push({ theme, size, ...layout });
        await page.screenshot({ path: path.join(out, `crate-${size}-${theme}.png`) });
      }
      await page.setViewportSize({ width: 1920, height: 1080 });
      for (let index = 0; index < projects.length; index++) {
        const project = projects[index];
        await settled(env, page, '/?view=crate');
        await page.mouse.move(1, 1);
        await page.evaluate(() => {
          window.__r6Highlight = null;
          document.querySelector('.needle-canvas').addEventListener('pointermove', () => requestAnimationFrame(() => {
            window.__r6Highlight = { numeral: document.querySelector('.needle-crate-cue .player-label-text')?.textContent, title: document.querySelector('.needle-title')?.textContent };
          }), { once: true, capture: true });
        });
        const point = await page.evaluate(i => {
          const p = window.__nd.scene.anchors().objects[`sleeve-${i}`], b = document.querySelector('.needle-canvas').getBoundingClientRect();
          return { x: p.x + b.x, y: p.y + b.y };
        }, index);
        await page.mouse.move(point.x, point.y);
        await page.waitForFunction(() => window.__r6Highlight !== null);
        const firstFrame = await page.evaluate(() => window.__r6Highlight);
        await calm(page);
        const hovered = await page.locator('.needle-title').textContent();
        await page.keyboard.press('Enter'); await calm(page);
        const enter = new URL(page.url()).searchParams.get('record');
        await page.keyboard.press('Escape'); await calm(page);
        // Return restores the highlighted sleeve; moving onto the cue must not change it.
        await page.locator('.needle-crate-cue').click(); await calm(page);
        const click = new URL(page.url()).searchParams.get('record');
        report.crateInputs.push({ theme, index, firstFrame, hovered, enter, click,
          pass: firstFrame.numeral === numerals[index] && firstFrame.title === project.title && hovered === project.title && enter === project.slug && click === project.slug });
      }
    } finally { await page.context().close(); }
  }
}
module.exports = { crates };

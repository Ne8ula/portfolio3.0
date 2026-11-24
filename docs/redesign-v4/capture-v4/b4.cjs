// Amendment 01 DOM checks. Every failed observation stays failed, including absent planned hooks.
const fs = require('node:fs/promises');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const sharp = require('sharp');
const square = require('./square.cjs');
const root = path.resolve(__dirname, '../../..');
const out = path.join(root, 'docs/redesign-v4/captures/b4-stage');
async function run({ source }) {
  await fs.mkdir(out, { recursive: true });
  const checks = [], errors = [], projects = await source('lib/projects/catalog.ts', 'PROJECTS');
  const check = (name, pass, detail = '') => { checks.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name} ${detail}`); };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  let renderer = '';
  const calm = async page => { await page.waitForSelector('[data-nd-stage][data-ready="true"][data-busy="false"]', { timeout: 45000 }); await page.waitForTimeout(650); };
  const capture = (page, name) => page.screenshot({ path: path.join(out, `${name}.png`) });
  try {
    const stripDrawing = text => text.replaceAll('\r', '').replace(/    <svg className="record-bar-pointer"[\s\S]*?<\/svg>/, '');
    const stripDrawingCss = text => text.replaceAll(String.fromCharCode(13), '').split('\n').filter(line => !/pointer > path|pointer g > rect|pointer \[data-part/.test(line)).join('\n');
    const file = 'components/notes/record-bar.tsx', css = 'components/notes/record-bar.css';
    const baseline = stripDrawing(await fs.readFile(path.join(root, file), 'utf8')) === stripDrawing(execFileSync('git', ['show', `39fa26d:${file}`], { cwd: root, encoding: 'utf8' })) && stripDrawingCss(await fs.readFile(path.join(root, css), 'utf8')) === stripDrawingCss(execFileSync('git', ['show', `39fa26d:${css}`], { cwd: root, encoding: 'utf8' }));
    check('bar layout source identical to 39fa26d outside pointer drawing', baseline);
    for (const theme of ['dark', 'light']) {
      const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark' });
      await context.addInitScript(t => localStorage.setItem('nd-theme', t), theme);
      const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
      const go = async route => { await page.goto(`http://localhost:3000${route}`, { waitUntil: 'networkidle' }); if (route.startsWith('/?') || route === '/') await calm(page); else await page.evaluate(() => document.fonts.ready); };
      await go('/');
      renderer = await page.evaluate(() => { const gl = document.querySelector('.needle-canvas').getContext('webgl2'), ext = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER); });
      console.log(`RENDERER ${renderer}`);
      await page.evaluate(() => window.__nd.scene.setWeather('clear', { instant: true }));
      for (const route of ['/', '/?view=crate', `/?record=${projects[0].slug}`, `/?record=${projects[0].slug}&track=1`, '/?ask=1', '/projects', '/about', '/summary', `/projects/${projects[0].slug}`]) {
        await go(route);
        const geometry = await page.evaluate(() => {
          const bar = document.querySelector('[data-bar]'), pointer = document.querySelector('[data-pointer]');
          const nodes = [...bar.querySelectorAll('*')].filter(n => !n.closest('[data-pointer]'));
          const before = nodes.map(n => n.getBoundingClientRect().toJSON()), drawing = pointer.innerHTML;
          pointer.innerHTML = '';
          const error = Math.max(...nodes.flatMap((n, i) => ['x', 'y', 'width', 'height'].map(k => Math.abs(n.getBoundingClientRect()[k] - before[i][k]))));
          pointer.innerHTML = drawing;
          return { error, pointers: document.querySelectorAll('[data-pointer]').length, parts: pointer.querySelectorAll('[data-part]').length, arms: document.querySelectorAll('[data-form="arm"]').length };
        });
        check(`needle five parts / bar boxes ${theme} ${route}`, baseline && geometry.error <= .5 && geometry.pointers === 1 && geometry.parts === 5 && !geometry.arms, `max drawing-induced displacement ${geometry.error}px`);
      }
      await go('/');
      await page.mouse.move(-100, -100); await page.waitForTimeout(850);
      const grooveError = await page.evaluate(() => {
        const groove = document.querySelector('[data-bar-record] ellipse:nth-child(3)'), r = document.querySelector('[data-pointer-tip]').getBoundingClientRect(), length = groove.getTotalLength(), matrix = groove.getScreenCTM();
        let distance = Infinity;
        for (let i = 0; i < 2048; i++) { const p = groove.getPointAtLength(length * i / 2048).matrixTransform(matrix); distance = Math.min(distance, Math.hypot(p.x - r.x - r.width / 2, p.y - r.y - r.height / 2)); }
        return distance;
      });
      check(`needle rests on outer groove ${theme}`, grooveError <= 1, `${grooveError.toFixed(3)}px`);
      await page.locator('[data-bar-band="about"]').hover(); await page.waitForTimeout(850);
      const tipError = await page.evaluate(() => { const w = document.querySelector('[data-bar-word="about"]').getBoundingClientRect(), p = document.querySelector('[data-pointer-tip]').getBoundingClientRect(); return Math.abs(w.x + w.width / 2 - p.x - p.width / 2); });
      check(`needle word centre ${theme}`, tipError <= 2, `${tipError.toFixed(3)}px`);
      const box = await page.locator('[data-pointer]').boundingBox();
      const crop = await page.screenshot({ clip: { x: Math.max(0, box.x - 80), y: 0, width: 200, height: 150 } });
      await sharp(crop).resize(400, 300, { kernel: 'nearest' }).png().toFile(path.join(out, `needle-200-${theme}.png`));
      await go('/?view=crate');
      for (const [key, index] of [['3', 2], ['ArrowRight', 3], ['ArrowDown', 4], ['ArrowLeft', 3], ['ArrowUp', 2], ['6', 5], ['ArrowRight', 0]]) {
        await page.keyboard.press(key); await calm(page);
        check(`crate ${key} fronts ${index + 1} ${theme}`, await page.locator('.needle-column h1').textContent() === projects[index].title && await page.locator('[data-nd-stage]').getAttribute('data-shot') === 'CRATE');
      }
      await page.mouse.move(1700, 850); await page.mouse.wheel(0, 150); await calm(page);
      check(`crate wheel next ${theme}`, await page.locator('.needle-column h1').textContent() === projects[1].title);
      const data = await page.evaluate(() => ({ objects: window.__nd.scene.anchors().objects, front: window.__nd.scene.crateFront?.(), title: document.querySelector('.needle-column h1').textContent, text: document.querySelector('.needle-page').innerText }));
      check(`crate title once ${theme}`, data.text.split(data.title).length === 2);
      check(`crate front square ${theme}`, square(data.objects).pass, JSON.stringify(square(data.objects)));
      check(`crate ring agrees ${theme}`, data.front === 1, data.front === undefined ? 'PLANNED crateFront absent' : String(data.front));
      await capture(page, `crate-${theme}`);
      await page.keyboard.press('Enter'); await calm(page);
      check(`front Enter plays ${theme}`, page.url().includes(`record=${projects[1].slug}`));
      const mask = await page.evaluate(() => { const crate = window.__nd.scene.anchors().solids?.find(s => s.name === 'crate'), r = document.querySelector('[data-leader-occlusion]'); if (!crate || !r) return null; return { x: +r.getAttribute('x'), y: +r.getAttribute('y'), w: +r.getAttribute('width'), h: +r.getAttribute('height'), crate, applied: document.querySelector('[data-stylus-leader]').hasAttribute('mask') }; });
      check(`leader crate mask plus 6c ${theme}`, mask && mask.applied && Math.abs(mask.x - mask.crate.left + 6) < .1 && Math.abs(mask.y - mask.crate.top + 6) < .1 && Math.abs(mask.w - mask.crate.right + mask.crate.left - 12) < .1);
      await capture(page, `deck-${theme}`);
      await page.keyboard.press('f'); await calm(page); check(`vinyl NOTES opening ${theme}`, await page.locator('[data-nd-stage]').getAttribute('data-shot') === 'NOTES');
      for (const state of ['DECK', 'CRATE', 'MAIN']) { await page.keyboard.press('Escape'); await calm(page); check(`vinyl return ${state} ${theme}`, await page.locator('[data-nd-stage]').getAttribute('data-shot') === state); }
      check(`last played retained ${theme}`, await page.evaluate(() => sessionStorage.getItem('nd-last-record')) === '1');
      await page.locator('[data-bar-band="contact"]').click(); await page.waitForTimeout(700);
      const contact = await page.evaluate(() => { const o = window.__nd.scene.anchors().objects, r = document.querySelector('.notes-contact').getBoundingClientRect(), css = getComputedStyle(document.querySelector('[data-nd-stage]')); return { gap: o.lanternMin && o.lanternMax ? Math.max(o.lanternMin.x - r.right, r.left - o.lanternMax.x, o.lanternMin.y - r.bottom, r.top - o.lanternMax.y) : -1, marginX: (parseFloat(css.getPropertyValue('--mist-width')) - r.width) / 2, marginY: (parseFloat(css.getPropertyValue('--mist-height')) - r.height) / 2 }; });
      check(`contact lantern gap and mist 48c ${theme}`, contact.gap >= 32 && Math.abs(contact.marginX - 48) < .1 && Math.abs(contact.marginY - 48) < .1, JSON.stringify(contact));
      await capture(page, `contact-${theme}`); await page.keyboard.press('Escape');
      await go('/?ask=1');
      await page.evaluate(() => { const s = window.__nd.scene; window.__b4 = { hover: [], hadHover: !!s.setAskHover }; const original = s.setAskHover; s.setAskHover = row => { window.__b4.hover.push(row); original?.(row); }; });
      await page.locator('[data-question="1"]').hover(); await page.keyboard.press('Tab');
      const ask = await page.evaluate(() => { const o = window.__nd.scene.anchors().objects; return { ...window.__b4, head: !!o.figureHeadMin && !!o.figureHeadMax, clear: parseFloat(getComputedStyle(document.querySelector('[data-nd-stage]')).getPropertyValue('--mist-clear-left')), minX: Math.min(o.figureMin?.x ?? Infinity, o.figureHeadMin?.x ?? Infinity) }; });
      check(`ASK row pointer/focus calls ${theme}`, ask.hover.includes(1) && ask.hover.some(n => n === 0));
      check(`ASK scene hover and head anchors ${theme}`, ask.hadHover && ask.head, 'PLANNED setAskHover / figureHeadMin / figureHeadMax');
      check(`ASK whole figure beyond mist clearing ${theme}`, ask.clear <= ask.minX - 32);
      await capture(page, `ask-${theme}`);
      await go('/');
      await page.evaluate(() => { const s = window.__nd.scene, original = s.setKeepOut; window.__b4 = {}; s.setKeepOut = (rects, options) => { window.__b4.rects = rects; original.call(s, rects, options); }; });
      await page.setViewportSize({ width: 1910, height: 1080 }); await page.waitForTimeout(250);
      check(`weather rects refreshed after layout ${theme}`, await page.evaluate(() => window.__b4.rects?.length > 10));
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.evaluate(() => window.__nd.scene.setWeather('rain', { instant: true })); await page.waitForTimeout(500);
      await capture(page, `rain-${theme}`);
      const textGround = await page.evaluate(() => {
        const rgb = value => value.match(/[\d.]+/g)?.slice(0, 3).map(Number);
        const canvas = document.querySelector('.needle-canvas'), rects = [];
        const walker = document.createTreeWalker(document.querySelector('.needle-page'), NodeFilter.SHOW_TEXT);
        let text;
        while ((text = walker.nextNode())) {
          const node = text.parentElement;
          if (!text.textContent.trim() || !node.closest('.needle-name,[data-bar]') || !node.checkVisibility()) continue;
          const css = getComputedStyle(node), range = document.createRange(); range.selectNodeContents(text);
          let ground = null;
          for (let parent = node; parent && !parent.matches('.needle-page'); parent = parent.parentElement) {
            const color = getComputedStyle(parent).backgroundColor;
            if (/^rgb\(/.test(color)) { ground = rgb(color); break; }
          }
          for (const r of range.getClientRects()) if (r.width > 4 && r.height > 4) rects.push({ text: text.textContent.trim(), left: r.left, top: r.top, right: r.right, bottom: r.bottom, color: rgb(css.color), ground, required: parseFloat(css.fontSize) >= 24 ? 4.5 : 7 });
        }
        const sample = document.createElement('span'); sample.style.color = 'var(--nd-bed)'; document.body.append(sample); const bed = rgb(getComputedStyle(sample).color); sample.remove();
        return { png: canvas.toDataURL().split(',')[1], rects, bed, width: innerWidth, height: innerHeight };
      });
      const pixels = await sharp(Buffer.from(textGround.png, 'base64')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const luminance = rgb => rgb.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((v, n, i) => v + n * [.2126, .7152, .0722][i], 0);
      const ratios = textGround.rects.map(r => {
        let least = Infinity;
        for (let y = Math.max(0, r.top); y < Math.min(textGround.height, r.bottom); y += 4) for (let x = Math.max(0, r.left); x < Math.min(textGround.width, r.right); x += 4) {
          const at = (Math.floor(y / textGround.height * pixels.info.height) * pixels.info.width + Math.floor(x / textGround.width * pixels.info.width)) * 4, alpha = pixels.data[at + 3] / 255;
          const ground = r.ground ?? textGround.bed.map((v, i) => pixels.data[at + i] * alpha + v * (1 - alpha)), a = luminance(r.color), b = luminance(ground);
          least = Math.min(least, (Math.max(a, b) + .05) / (Math.min(a, b) + .05));
        }
        return { text: r.text, least, required: r.required };
      });
      check(`rain lettering contrast ${theme}`, ratios.length > 0 && ratios.every(r => r.least >= r.required), `7:1 small / 4.5:1 large; ${ratios.filter(r => r.least < r.required).length}/${ratios.length} below threshold (${ratios.filter(r => r.least < r.required).map(r => r.text).join(", ")}); minimum ${Math.min(...ratios.map(r => r.least)).toFixed(2)}:1`);
      await page.keyboard.press('w'); await page.waitForTimeout(100);
      check(`W releases weather ${theme}`, await page.locator('.record-bar-weather').getAttribute('aria-pressed') === 'false');
      await page.locator('.record-bar-weather').click();
      check(`caption holds rain ${theme}`, await page.locator('.record-bar-weather').getAttribute('aria-pressed') === 'true');
      for (const [name, route, selector] of [['crate', '/?view=crate', '.needle-crate-cue'], ['summary-row', '/summary', '.notes-summary .player-row'], ['project-link', `/projects/${projects[0].slug}`, '.liner-links .notes-back-link']]) {
        await go(route);
        let reached = false;
        for (let i = 0; i < 100; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(sel => document.activeElement.matches(sel), selector)) { reached = true; break; } }
        const focus = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return { visible: document.activeElement.matches(':focus-visible'), outline: s.outlineStyle, width: s.outlineWidth, marker: !!document.querySelector('[data-focus-marker][data-visible="true"]') }; });
        check(`focus ${name} ${theme}`, reached && focus.visible && (focus.outline !== 'none' && parseFloat(focus.width) > 0 || focus.marker), JSON.stringify(focus));
        await capture(page, `focus-${name}-${theme}`);
      }
      await context.close();
    }
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark' });
    const page = await context.newPage(); await page.goto('http://localhost:3000');
    await page.waitForFunction(() => window.__nd?.scene.info().arrive?.calledAt != null);
    await page.evaluate(() => document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    await page.waitForTimeout(5000);
    const arrival = await page.evaluate(() => ({ domBusy: document.querySelector('[data-nd-stage]').dataset.busy, busy: window.__nd.scene.info().busy, arrive: window.__nd.scene.info().arrive }));
    check('theme during Arrive releases busy', arrival.domBusy === 'false' && !arrival.busy, JSON.stringify(arrival));
    await context.close();
    check('browser exceptions', errors.length === 0, errors.join('; '));
  } finally {
    await browser.close();
    await fs.writeFile(path.join(out, 'checks.json'), JSON.stringify({ renderer, checks, errors }, null, 2));
  }
  console.log(`RESULT ${checks.filter(c => c.pass).length}/${checks.length}; ${out}`);
  if (checks.some(c => !c.pass) || errors.length) process.exitCode = 1;
}
module.exports = { run };

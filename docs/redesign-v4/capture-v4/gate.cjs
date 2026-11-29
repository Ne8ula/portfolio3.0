// Fast DOM/plate trip-point gate; no scene scoring and no full capture.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { open, sharp, SIZES, THEMES, SOFTWARE, line } = require('./lib.cjs');

function edgeDelta(data, width, height, channels, box, ground, chromeBottom = 0) {
  let max = 0, samples = 0;
  const pixel = (x, y) => {
    if (x < 0 || y < chromeBottom || x >= width || y >= height) return;
    const i = (y * width + x) * channels;
    max = Math.max(max, ...ground.map((v, c) => Math.abs(data[i + c] - v)));
    samples++;
  };
  if (box.left > 0) for (let y = Math.max(0, Math.ceil(box.top), Math.ceil(chromeBottom)); y < Math.min(height, Math.floor(box.bottom)); y++) {
    for (let dx = -1; dx <= 2; dx++) pixel(Math.ceil(box.left) + dx, y);
  }
  if (box.bottom < height) for (let x = Math.max(0, Math.ceil(box.left)); x < Math.min(width, Math.floor(box.right)); x++) {
    for (let dy = -3; dy <= 0; dy++) pixel(x, Math.floor(box.bottom) + dy);
  }
  return { max, samples };
}

// R40's SVG drawings contain the silhouette; sample all four outer drawing edges.
function aboutEdgeDelta(data, width, height, channels, box, ground, chromeBottom = 0) {
  let max = 0, samples = 0;
  const pixel = (x, y) => {
    if (x < 0 || y < chromeBottom || x >= width || y >= height) return;
    const i = (y * width + x) * channels;
    max = Math.max(max, ...ground.map((v, c) => Math.abs(data[i + c] - v))); samples++;
  };
  for (let x = Math.ceil(box.left); x < Math.floor(box.right); x++) {
    pixel(x, Math.ceil(box.top)); pixel(x, Math.floor(box.bottom) - 1);
  }
  for (let y = Math.ceil(box.top); y < Math.floor(box.bottom); y++) {
    pixel(Math.ceil(box.left), y); pixel(Math.floor(box.right) - 1, y);
  }
  return { max, samples };
}

// R40 replaced the porcelain plates with a reading sheet and three line drawings.
function aboutChecks(atEnd = false) {
  const sheet = document.querySelector('[data-about-sheet]'), page = document.querySelector('.notes-page');
  const box = n => n.getBoundingClientRect().toJSON();
  const visible = n => n.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && box(n).width > 0 && box(n).height > 0;
  const label = n => n.getAttribute('class') || n.tagName;
  const nodes = sheet ? [sheet, ...sheet.querySelectorAll('*')].filter(visible) : [];
  const cut = nodes.filter(n => { const r = box(n); return r.left < -.5 || r.right > innerWidth + .5; }).map(label);
  const chrome = document.querySelector('.notes-topline');
  let chromeBottom = chrome?.getBoundingClientRect().bottom || 0;
  // The scrolled bar's ground extends below its box; it is not a drawing edge.
  if (chrome) for (const pseudo of ['::before', '::after']) {
    const css = getComputedStyle(chrome, pseudo), bottom = box(chrome).top + parseFloat(css.top) + parseFloat(css.height);
    if (css.content !== 'none' && css.content !== 'normal' && Number.isFinite(bottom)) chromeBottom = Math.max(chromeBottom, bottom);
  }
  const inView = r => r && r.top >= chromeBottom - .5 && r.bottom <= innerHeight + .5;
  const sheetBox = sheet && box(sheet), figures = [...(sheet?.querySelectorAll('.about-vessel') || [])].map(box);
  // At native scroll end, every below-fold leaf must have a reachable interval clear of the fixed bar.
  const unreachable = atEnd ? nodes.filter(n => {
    const r = box(n), top = r.top + scrollY, bottom = r.bottom + scrollY;
    return !n.children.length && bottom > innerHeight && Math.max(0, bottom - innerHeight) > Math.min(scrollY, top - chromeBottom) + .5;
  }).map(label) : [];
  const drawings = [...(sheet?.querySelectorAll('.about-vessel svg') || [])].filter(visible).map(svg => ({
    asset: svg.closest('[data-tea-layer]').dataset.teaLayer,
    caption: svg.parentElement.querySelector('figcaption')?.textContent,
    strokes: [...svg.children].filter(n => n.matches('path,ellipse,circle') && n.getBBox().width > 0 && getComputedStyle(n).stroke !== 'none').length,
    box: box(svg), ground: getComputedStyle(svg.closest('.about-passage')).backgroundColor.match(/\d+/g).slice(0, 3).map(Number),
  }));
  const back = page && box(page);
  const images = [...document.querySelectorAll('.notes-page img, .notes-page canvas')].filter(visible).length;
  const backgrounds = page ? [page, ...page.querySelectorAll('*')].filter(visible).filter(n => !n.closest('.notes-topline') && [null, '::before', '::after'].some(p => getComputedStyle(n, p).backgroundImage !== 'none')).length : 0;
  return { sheet: Boolean(sheet && visible(sheet)), passages: sheet?.querySelectorAll('.about-passage').length || 0, drawings, cut, images, backgrounds,
    horizontalScroll: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) > innerWidth,
    start: Boolean(scrollY === 0 && sheetBox && sheetBox.top >= -.5 && sheetBox.top < innerHeight && inView(figures[0]) && inView(drawings[0]?.box)),
    end: Boolean(sheetBox && sheetBox.bottom >= chromeBottom && sheetBox.bottom <= innerHeight + .5 && inView(figures[2]) && inView(drawings[2]?.box)),
    unreachable, chromeBottom, scrollY, sheetBox,
    backdrop: Boolean(back && back.left <= 0 && back.top <= 0 && back.right >= innerWidth && back.bottom >= innerHeight) };
}

function chromeChecks() {
  const visible = node => {
    const r = node.getBoundingClientRect(), css = getComputedStyle(node);
    return r.width > 0 && r.height > 0 && css.visibility !== 'hidden' && css.display !== 'none' && css.opacity !== '0' && !node.closest('[hidden]');
  };
  const label = node => node.id || node.getAttribute('class') || node.tagName;
  const roots = [...document.querySelectorAll('.notes-topline, .notes-scroll, [data-layout-group]')];
  const nodes = [...new Set(roots.flatMap(root => [root, ...root.querySelectorAll('*')]))].filter(visible);
  const cut = [], masks = [], arms = [];
  const straight = value => value === 'none' || /^(inset|rect|xywh)\([^)]*\)$/.test(value) && !/round/.test(value);
  for (const node of nodes) {
    const r = node.getBoundingClientRect();
    if (!node.closest('defs') && !node.matches('.notes-visually-hidden') && (r.left < -.5 || r.top < -.5 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5)) cut.push(label(node));
    for (const pseudo of [null, '::before', '::after']) {
      const css = getComputedStyle(node, pseudo);
      if (pseudo && (css.content === 'none' || css.content === 'normal')) continue;
      if (!straight(css.clipPath)) masks.push(`${label(node)}${pseudo || ''} clip ${css.clipPath}`);
      if (css.maskImage !== 'none') {
        const maskId = css.maskImage.match(/#([^"\)]+)/)?.[1];
        const mask = maskId && document.getElementById(maskId);
        const rectangular = mask && [...mask.children].every(child => child.tagName === 'rect' && !child.hasAttribute('rx'));
        if (!rectangular && !/^(linear-gradient\([^)]*\)(,\s*)?)+$/.test(css.maskImage)) masks.push(`${label(node)}${pseudo || ''} mask ${css.maskImage}`);
      }
    }
    if (node.closest('[data-pointer]')) continue;
    if (node.matches('[data-form="arm"], [data-device="tonearm"], [data-stylus], [data-part="arm"], [data-part="headshell"], [data-part="cartridge"], [data-part="stylus"], .player-choice-arm')) arms.push(label(node));
    // Also catch an untagged long, straight SVG shaft, not the label's short tick.
    if (node.matches('path, line, polyline') && !node.closest('defs') && r.width > 8 && r.height > 24 && Math.max(r.width, r.height) / Math.min(r.width, r.height) > 3 && !/[aAcCqQsStT]/.test(node.getAttribute('d') || '')) arms.push(`untagged shaft ${label(node)}`);
  }
  for (const node of document.querySelectorAll('[data-form="arm"], [data-groove-clearance], [data-device="tonearm"], [data-stylus], [data-part="arm"], .player-choice-arm')) {
    if (visible(node) && !node.closest('[data-pointer]')) arms.push(label(node));
  }
  return { pointers: document.querySelectorAll('[data-pointer]').length, arms: [...new Set(arms)], cut: [...new Set(cut)], masks: [...new Set(masks)], cues: document.querySelector('[data-nd-stage][data-shot="MAIN"]') ? document.querySelectorAll('[data-device="cue"], .needle-cue').length : 0 };
}

function selfCheck() {
  const aboutData = Buffer.alloc(12 * 12 * 3, 30), aboutBox = { left: 2, top: 2, right: 10, bottom: 10 };
  assert.equal(aboutEdgeDelta(aboutData, 12, 12, 3, aboutBox, [30, 30, 30]).max, 0);
  for (const [x, y] of [[5, 2], [5, 9], [2, 5], [9, 5]]) {
    aboutData[(y * 12 + x) * 3] = 33;
    assert.equal(aboutEdgeDelta(aboutData, 12, 12, 3, aboutBox, [30, 30, 30]).max, 3);
    aboutData[(y * 12 + x) * 3] = 30;
  }
  const data = Buffer.alloc(12 * 12 * 3, 30), box = { left: 4, top: 0, right: 12, bottom: 8 };
  assert.equal(edgeDelta(data, 12, 12, 3, box, [30, 30, 30]).max, 0);
  data[(7 * 12 + 9) * 3] = 33;
  assert.equal(edgeDelta(data, 12, 12, 3, box, [30, 30, 30]).max, 3);
  data[(4 * 12 + 4) * 3] = 80;
  assert.equal(edgeDelta(data, 12, 12, 3, box, [30, 30, 30]).max, 50);
}

async function capture(run, browser) {
  selfCheck();
  const started = Date.now(), deadline = started + 110000;
  const failures = [], counts = { plates: 0, chrome: 0 }, peaks = { edge: 0 }, aboutAssets = [];
  const fail = text => { const row = `FAIL GATE ${text}`; failures.push(row); console.log(row); };
  const remaining = () => { const ms = deadline - Date.now(); if (ms <= 0) throw new Error('110 s budget exhausted; remaining cases NOT CHECKED'); return Math.min(ms, 30000); };
  let page;
  const timer = setTimeout(() => { fail('110 s budget exhausted; remaining cases NOT CHECKED'); page?.context().close().catch(() => {}); }, 110000);
  try {
    page = await open(run, browser, 'V16', 'dark');
    run.renderer = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2'), ext = gl?.getExtension('WEBGL_debug_renderer_info');
      const result = gl ? ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'no debug info' : 'no webgl';
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      return result;
    });
    if (SOFTWARE.test(run.renderer) || run.renderer === 'no webgl') fail(`renderer ${run.renderer}`);
    // Fault injection proves the chrome scan rejects a duplicate, an untagged arm, a cut box and a curved clip.
    await page.setContent('<nav class="notes-topline"><i data-pointer></i><i data-pointer></i><svg width="100" height="100"><path d="M10 10L20 90" /></svg><div style="position:fixed;left:-10px;width:20px;height:20px;clip-path:circle(50%)"></div></nav><div data-nd-stage data-shot="MAIN"><i class="needle-cue"></i></div>');
    const injected = await page.evaluate(chromeChecks);
    assert.equal(injected.pointers, 2); assert(injected.arms.length); assert(injected.cut.length); assert(injected.masks.length); assert.equal(injected.cues, 1);
    await page.context().close(); page = null;

    const batches = [
      ...THEMES.flatMap(theme => [
        { theme, noWebgl: false, routes: ['/summary', '/about', '/projects', ...run.slugs.map(slug => `/projects/${slug}`)] },
        { theme, noWebgl: true, routes: ['/'] },
      ]),
      ...THEMES.map(theme => ({ theme, noWebgl: false, routes: ['/', '/?view=crate', `/?record=${run.slugs[0]}`, '/?ask=1', '/?about=1'] })),
    ];
    for (const { theme, noWebgl, routes } of batches) {
        remaining();
        page = await open(run, browser, 'V16', theme, { noWebgl });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        for (const route of routes) {
          const tag = `${route}${noWebgl ? ' WebGL-off' : ''} ${theme}`;
          try {
            if (route.startsWith('/?') && await page.locator('[data-nd-stage]').count()) {
              await page.evaluate(route => { history.pushState(null, '', route); dispatchEvent(new PopStateEvent('popstate')); }, route);
            } else {
              const response = await page.goto(run.base + route, { waitUntil: 'domcontentloaded', timeout: remaining() });
              if (!response?.ok()) throw new Error(`HTTP ${response?.status()}`);
            }
            await page.locator('[data-pointer]').first().waitFor({ state: 'attached', timeout: remaining() });
            await page.evaluate(() => document.fonts.ready);
            if (noWebgl) await page.locator('.notes-summary').waitFor({ timeout: remaining() });
            else if (route.startsWith('/?') || route === '/') await page.locator('[data-nd-stage][data-ready="true"]').waitFor({ timeout: remaining() });
            const plateRoute = noWebgl || route === '/summary' || route === '/about';
            for (const [size, [width, height]] of Object.entries(SIZES).filter(([size]) => /^V/.test(size))) {
              remaining();
              await page.setViewportSize({ width, height });
              await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
              const result = await page.evaluate(chromeChecks);
              counts.chrome++;
              if (result.pointers !== 1 || result.arms.length) fail(`pointer ${tag} ${size}: count=${result.pointers}; extra=${result.arms.join(',') || 'none'}`);
              if (result.cut.length) fail(`bounds ${tag} ${size}: ${result.cut.join(',')}`);
              if (result.masks.length) fail(`edges ${tag} ${size}: ${result.masks.join(',')}`);
              if (result.cues) fail(`MAIN idle cue ${tag} ${size}: ${result.cues}`);
              if (!plateRoute) continue;
              if (route === '/about') {
                const loadedFont = await page.evaluate(() => [...document.fonts].some(f => /autarchist/i.test(f.family) && f.status === 'loaded'));
                if (!loadedFont) fail('plate ' + tag + ' ' + size + ': intended Autarchist font not loaded');
                for (const atEnd of [false, true]) {
                  await page.evaluate(atEnd => scrollTo({ top: atEnd ? document.documentElement.scrollHeight : 0, behavior: 'instant' }), atEnd);
                  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
                  const reading = await page.evaluate(aboutChecks, atEnd);
                  const position = atEnd ? 'end' : 'first', where = 'plate ' + tag + ' ' + size + ' ' + position;
                  const filename = 'ABOUT-edges-' + size + '-' + theme + (atEnd ? '-end' : '') + '.png';
                  const buffer = await page.screenshot({ timeout: remaining() });
                  fs.writeFileSync(path.join(run.out, filename), buffer);
                  const { data, info } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true });
                  const expected = ['CUP · INTRODUCTION', 'BROAD TRAY · SKILLS', 'TEAPOT · NOW'];
                  if (!reading.sheet || reading.passages !== 3 || reading.drawings.length !== 3 || reading.drawings.some((p, i) => p.asset !== String(i + 1) || p.caption !== expected[i] || !p.strokes)) fail(where + ': expected reading sheet with cup, tray and teapot drawings');
                  if (reading.cut.length || reading.horizontalScroll) fail(where + ': horizontal clipping/scroll: ' + [...new Set(reading.cut)].join(','));
                  if (!reading[position === 'first' ? 'start' : 'end'] || reading.unreachable.length) fail(where + ': reading sheet/drawing not reachable clear of fixed bar: ' + reading.unreachable.join(','));
                  if (!reading.backdrop || reading.images || reading.backgrounds) fail(where + ': unexpected image/backdrop edge');
                  for (const plate of reading.drawings) {
                    const edge = aboutEdgeDelta(data, info.width, info.height, info.channels, plate.box, plate.ground, reading.chromeBottom);
                    if (!edge.samples) continue;
                    aboutAssets.push({ theme, size, position, ...plate, ...edge, reading, screenshot: filename });
                    peaks.edge = Math.max(peaks.edge, edge.max);
                    if (edge.max > 2) fail(where + ' drawing ' + plate.asset + ': delta=' + edge.max + '/255 samples=' + edge.samples);
                  }
                }
                await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
                counts.plates++; continue;
              }
              await page.locator('.notes-plate img').evaluateAll(images => Promise.all(images.filter(img => getComputedStyle(img).display !== 'none').map(img => img.decode())));
              const geometry = await page.evaluate(() => {
                const plate = [...document.querySelectorAll('.notes-plate picture')].find(node => node.getBoundingClientRect().width && getComputedStyle(node).display !== 'none');
                if (!plate) throw new Error('plate missing');
                const r = plate.getBoundingClientRect(), css = getComputedStyle(document.querySelector('.notes-page'));
                return { box: { left: r.left, right: r.right, top: r.top, bottom: r.bottom }, ground: css.backgroundColor.match(/\d+/g).slice(0, 3).map(Number), chromeBottom: document.querySelector('.notes-topline')?.getBoundingClientRect().bottom || 0 };
              });
              const { data, info } = await sharp(await page.screenshot({ timeout: remaining() })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
              const resultEdge = edgeDelta(data, info.width, info.height, info.channels, geometry.box, geometry.ground, geometry.chromeBottom);
              counts.plates++; peaks.edge = Math.max(peaks.edge, resultEdge.max);
              if (geometry.box.top > 0 || geometry.box.right < width || !resultEdge.samples || resultEdge.max > 2) fail(`plate ${tag} ${size}: delta=${resultEdge.max}/255 samples=${resultEdge.samples} top=${geometry.box.top} right=${geometry.box.right}`);
            }
          } catch (error) { fail(`${tag}: ${line(error)}`); if (Date.now() >= deadline) throw error; }
        }
        await page.context().close(); page = null;
    }
  } catch (error) { fail(`NOT CHECKED: ${line(error)}`); }
  finally { clearTimeout(timer); if (page) await page.context().close(); }
  if (counts.chrome !== (run.slugs.length + 9) * 6) fail(`NOT CHECKED: chrome ${counts.chrome}/${(run.slugs.length + 9) * 6} views`);
  if (counts.plates !== 18) fail(`plate coverage ${counts.plates}/18`);
  fs.writeFileSync(path.join(run.out, 'ABOUT-plate-edges.json'), JSON.stringify(aboutAssets, null, 2) + '\n');
  const assets = [...new Set(aboutAssets.map(row => row.asset))];
  const drawings = new Set(aboutAssets.map(row => [row.theme, row.size, row.asset].join('/')));
  if (assets.length !== 3 || drawings.size !== 18) fail('plate About drawing coverage ' + drawings.size + '/18 across six views');
  const lines = [
    'About sampled drawings: ' + assets.join(', '),
    `${failures.some(row => /FAIL GATE plate /.test(row)) || counts.plates !== 18 ? 'FAIL' : 'PASS'} GATE a plate edges: ${counts.plates}/18; maximum ${peaks.edge}/255 (limit 2)`,
    ...[['b', 'one pointer; no extra arm', /pointer|NOT CHECKED|HTTP|Timeout/], ['c', 'chrome within viewport', /bounds|NOT CHECKED|HTTP|Timeout/], ['d', 'straight chrome clips/masks', /edges|NOT CHECKED|HTTP|Timeout/], ['e', 'no MAIN idle cue', /idle cue|NOT CHECKED|HTTP|Timeout/]].map(([id, title, match]) => `${failures.some(row => match.test(row)) ? 'FAIL' : 'PASS'} GATE ${id} ${title}: ${counts.chrome} views`),
    ...failures,
    `${failures.length ? 'FAIL' : 'PASS'} GATE total; renderer ${run.renderer}`,
  ];
  run.gate = { pass: !failures.length && counts.plates === 18, lines };
  fs.writeFileSync(path.join(run.out, 'GATE.txt'), lines.join('\n') + '\n');
  for (const row of lines.filter(row => !failures.includes(row))) console.log(row);
  return run.gate;
}
module.exports = { capture, selfCheck, edgeDelta, aboutEdgeDelta, aboutChecks, chromeChecks };

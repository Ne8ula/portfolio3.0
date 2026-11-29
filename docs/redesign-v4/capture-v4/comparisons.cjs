// Labelled owner comparisons; no resizing of the site's 100% / 200% evidence.
const assert = require('node:assert/strict');
const path = require('node:path');
const { root, sharp, section, withPage, frame, done } = require('./lib.cjs');
const { enter } = require('./stage.cjs');
const { tileSheet } = require('./sheets.cjs');
const ids = ['EX-materials-200', 'EX-jade-compare', 'EX-room-compare', 'EX-guide-compare', 'EX-contact-compare', 'E3-water'];
const ref = name => path.join(root, 'docs/redesign-v4/refs/owner', name);
const box = (o, name) => { const a = o[name + 'Min'], b = o[name + 'Max']; assert(a && b, `missing ${name} anchors`); return { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y }; };
async function cut(source, r, scale = 1) {
  const m = await sharp(source).metadata();
  const left = Math.max(0, Math.floor(r.x)), top = Math.max(0, Math.floor(r.y));
  const width = Math.min(m.width - left, Math.ceil(r.width)), height = Math.min(m.height - top, Math.ceil(r.height));
  assert(width > 0 && height > 0, 'empty anchored crop');
  return sharp(source).extract({ left, top, width, height }).resize(width * scale, height * scale, { kernel: 'nearest' }).png().toBuffer();
}
async function sheet(file, tiles) {
  const sizes = await Promise.all(tiles.map(t => sharp(t.input).metadata()));
  const tw = Math.max(...sizes.map(m => m.width)), th = Math.max(...sizes.map(m => m.height)) + 32;
  const padded = await Promise.all(tiles.map(async (t, i) => ({ ...t, input: await sharp({ create: { width: tw, height: th, channels: 3, background: '#040807' } }).composite([{ input: t.input, left: Math.floor((tw - sizes[i].width) / 2), top: 32 }]).png().toBuffer() })));
  await tileSheet(file, padded, { tw, th, cols: tiles.length > 4 ? 3 : tiles.length });
}
async function materialSheet(file, tiles) {
  const layers = [], files = []; let x = 0, y = 0, row = 0;
  for (const [i, tile] of tiles.entries()) {
    const m = await sharp(tile.input).metadata(), name = file.replace('.png', `-tile-${i + 1}.png`);
    const padded = await sharp({ create: { width: m.width, height: m.height + 32, channels: 3, background: '#040807' } }).composite([{ input: tile.input, left: 0, top: 32 }]).png().toBuffer();
    const label = tile.label.replace('SITE 200% - ', '').replace(' / MAIN', '').replace(' / tea', '').replace('cup lip', 'lip') + ' / 200%';
    await tileSheet(name, [{ input: padded, label }], { tw: m.width, th: m.height + 32, cols: 1 });
    const { width, height } = await sharp(name).metadata(); assert(width <= 1512);
    if (x + width > 1512) { y += row + 8; x = 0; row = 0; }
    layers.push({ input: name, left: x, top: y }); files.push(path.basename(name)); x += width + 8; row = Math.max(row, height);
  }
  await sharp({ create: { width: 1512, height: y + row, channels: 3, background: '#040807' } }).composite(layers).png().toFile(file);
  return files;
}
async function capture(run, browser) {
  for (const id of ids) await section(run, id, [id], () => withPage(run, browser, 'V16', 'dark', {}, async page => {
    const take = async (tag, route) => {
      await enter(run, page, route);
      await page.waitForFunction(() => document.getAnimations().every(a => !Number.isFinite(a.effect.getComputedTiming().endTime) || a.playState === 'finished'), null, { timeout: 5000 });
      const file = `${id}-${tag}.png`; await frame(run, page, file); return path.join(run.out, file);
    };
    const file = `${id}.png`, tiles = [];
    if (id === 'E3-water') {
      await enter(run, page, '/'); await page.mouse.move(-100, -100);
      await page.clock.install(); await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
      const files = [];
      for (const ms of [0, 2000]) { if (ms) await page.clock.runFor(ms); const f = `${id}-${ms}.png`; await frame(run, page, f, { timed: true }); files.push(f); }
      done(run, id, files, { how: 'E3 MAIN, pointer outside; same held clock, exactly 2000 ms apart; water movement comparison' }); return;
    }
    if (id === 'EX-materials-200') {
      const source = await take('MAIN', '/');
      const a = await page.evaluate(() => ({ o: window.__nd.scene.anchors().objects, boxes: window.__nd.scene.info().boxes, u: Math.min(innerWidth / 1500, innerHeight / 1080) }));
      const b = name => { const r = a.boxes[name]; assert(r && !r.absent, `missing material box ${name}`); return { x: r.left * a.u, y: r.top * a.u, width: (r.right - r.left) * a.u, height: (r.bottom - r.top) * a.u }; };
      const patch = async (label, source, r, fx = .5, fy = .5) => {
        const width = Math.min(240, r.width), height = Math.min(180, r.height);
        tiles.push({ label: `SITE 200% - ${label}`, input: await cut(source, { x: r.x + (r.width - width) * fx, y: r.y + (r.height - height) * fy, width, height }, 2) });
      };
      await patch('table top / MAIN', source, b('slab'), .65, .45);
      await patch('table body / MAIN', source, b('base'), .5, .7);
      const post = { x: a.o.lanternMin.x - 24, y: a.o.lanternMax.y - 10, width: 80, height: 180 };
      const sleds = await Promise.all([b('supportL'), b('supportR'), post].map((r, i) => cut(source, { x: i === 2 ? r.x : r.x + r.width / 2 - 40, y: i === 2 ? r.y : r.y + r.height - 180, width: 80, height: 180 }, 2)));
      tiles.push({ label: 'SITE 200% - sleds and post / MAIN', input: await sharp({ create: { width: 480, height: 360, channels: 3, background: '#040807' } }).composite(sleds.map((input, i) => ({ input, left: i * 160, top: 0 }))).png().toBuffer() });
      for (const [label, key] of [['plinth', 'plinth'], ['arm', 'arm'], ['kettle', 'pot']]) await patch(`${label} / MAIN`, source, b(key));
      const tea = await take('tea', '/?about=1'), o = await page.evaluate(() => window.__nd.scene.anchors().objects);
      const rim = box(o, 'cupRim'); await patch('cup lip / tea', tea, { x: rim.x + rim.width - 60, y: rim.y + rim.height / 2 - 90, width: 60, height: 180 });
      await patch('tray / MAIN', source, b('tray'), .5, 1);
      const crate = box(a.o, 'crate'); await patch('crate / MAIN', source, crate, .5, 1);
      // The insert is stowed in MAIN/tea; its own sleeve view is the only visible source.
      const sleeve = await take('sleeve', '/?record=tencentgames'), s = await page.evaluate(() => window.__nd.scene.anchors().objects);
      const insert = box(s, 'insert');
      const pieces = await Promise.all([cut(source, { x: crate.x + 24, y: crate.y + 48, width: 120, height: 180 }, 2), cut(sleeve, { x: insert.x + insert.width - 120, y: insert.y + insert.height - 180, width: 120, height: 180 }, 2)]);
      tiles.push({ label: 'SITE 200% - sleeve MAIN + insert sleeve view', input: await sharp({ create: { width: 480, height: 360, channels: 3, background: '#040807' } }).composite(pieces.map((input, i) => ({ input, left: i * 240, top: 0 }))).png().toBuffer() });
      await patch('lantern / MAIN', source, box(a.o, 'lantern'), .5, 0);
      assert.equal(tiles.length, 11);
    } else if (id === 'EX-jade-compare') {
      const source = await take('MAIN', '/'), o = await page.evaluate(() => window.__nd.scene.anchors().objects);
      const d = o.deckMax.x - o.deckMin.x;
      tiles.push({ label: 'SITE - disc 200%', input: await cut(source, { x: o.platter.x - d * .32, y: o.platter.y - d * .24, width: d * .64, height: d * .48 }, 2) }, { label: 'SITE - gourd 200%', input: await cut(source, box(o, 'gourd'), 2) }, { label: 'OWNER PICTURE - d09-2', input: await sharp(ref('d09-2-jade-vinyl-material.png')).png().toBuffer() }, { label: 'OWNER PICTURE - owner-1', input: await sharp(ref('owner-1-glass-turntable.png')).png().toBuffer() });
    } else if (id === 'EX-room-compare') {
      const source = await take('E3', '/');
      tiles.push({ label: 'SITE - E3 MAIN 100%', input: await sharp(source).png().toBuffer() }, { label: 'OWNER PICTURE - owner-3', input: await sharp(ref('owner-3-bamboo-glass-tearoom.png')).png().toBuffer() });
    } else if (id === 'EX-guide-compare') {
      await enter(run, page, '/?ask=1');
      for (const theme of ['dark', 'light']) {
        if (await page.evaluate(() => document.documentElement.dataset.theme) !== theme) await page.locator('.record-bar-panes').click();
        await page.waitForFunction(theme => document.documentElement.dataset.theme === theme && window.__nd.scene.themeInfo().theme === theme && !window.__nd.scene.themeInfo().change, theme);
        const source = path.join(run.out, `${id}-E11-ready-${theme}.png`);
        await frame(run, page, path.basename(source));
        tiles.push({ label: `SITE - E11 ready / ${theme} / 100%`, input: await sharp(source).png().toBuffer() });
      }
      tiles.push({ label: 'OWNER PICTURE - d13-2 brush strokes / 100%', input: await sharp(ref('d13-2-ink-stroke-panda.png')).png().toBuffer() });
    } else if (id === 'EX-contact-compare') {
      const source = await take('ready', '/?contact=1'); await page.waitForSelector('[data-contact-card][data-ready="true"]');
      tiles.push({ label: 'SITE - grown contact card 100%', input: await cut(source, await page.locator('[data-contact-card]').boundingBox()) }, { label: 'OWNER PICTURE - d10-2', input: await sharp(ref('d10-2-sd-card-robot-label.png')).png().toBuffer() });
    }
    if (id === 'EX-materials-200') {
      const files = await materialSheet(path.join(run.out, file), tiles);
      run.extras.push(...files.map(file => ({ file, of: id, what: 'Tight material tile at native 200%; no shared empty cell around a narrow object' })));
    } else await sheet(path.join(run.out, file), tiles);
    done(run, id, file, { how: tiles.map(t => t.label).join('; ') });
  }));
}
function selfCheck() { assert.equal(new Set(ids).size, 6); assert.deepEqual(box({ aMin: { x: 1, y: 2 }, aMax: { x: 11, y: 22 } }, 'a'), { x: 1, y: 2, width: 10, height: 20 }); assert.throws(() => box({}, 'missing')); }
module.exports = { ids, capture, selfCheck };

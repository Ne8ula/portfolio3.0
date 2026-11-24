const fs = require('node:fs');
const path = require('node:path');
const { launch, createRun, open, load } = require('./lib.cjs');
const targets = { CRATE: ['lantern', 'gourd', 'tray', 'kettle', 'cup'], SLEEVE: ['kettle', 'cup'], TEA: ['cup'], CONTACT: ['crate', 'lantern', 'cup'] };
const routes = { CRATE: '/?view=crate', SLEEVE: '/?record=tencentgames', TEA: '/?about=1', CONTACT: '/?contact=1' };
async function run() {
  require('./speed.cjs').noOtherCapture();
  const run = createRun('r27-stage-run7-inert', { base: 'http://localhost:3000', only: [], allowAbsent: true });
  const browser = await launch(), lines = [];
  const report = line => { lines.push(line); console.log(line); };
  try {
    for (const theme of ['dark', 'light']) for (const size of ['V21', 'V32']) {
      const page = await open(run, browser, size, theme);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (const [view, names] of Object.entries(targets)) {
        await load(run, page, routes[view]);
        await page.waitForSelector('[data-nd-stage][data-ready="true"][data-busy="false"]');
        if (view === 'CONTACT') await page.waitForSelector('[data-contact-card][data-ready="true"]');
        if (view === 'SLEEVE') await page.waitForSelector('[data-sleeve-insert][data-home="true"]');
        if (view === 'TEA') await page.waitForSelector('[data-tea-text][data-home="true"]');
        await page.evaluate(() => { window.__inertHits = []; addEventListener('needle-drop:scene', e => { if (e.detail.type === 'inert') window.__inertHits.push(e.detail.target); }); });
        for (const name of names) {
          const points = await page.evaluate(name => {
            const all = window.__nd.scene.objects(), o = all.find(o => o.name === name), canvas = document.querySelector('.needle-canvas'), points = [];
            if (!o || o.own) return points;
            for (let y = .05; y < 1; y += .1) for (let x = .05; x < 1; x += .1) {
              const p = { x: o.box.left + (o.box.right - o.box.left) * x, y: o.box.top + (o.box.bottom - o.box.top) * y };
              if (document.elementFromPoint(p.x, p.y) === canvas && !all.some(a => a.own && p.x >= a.box.left && p.x <= a.box.right && p.y >= a.box.top && p.y <= a.box.bottom)) points.push(p);
            }
            return points;
          }, name);
          const expected = { cup: 'tea', kettle: 'tea', tray: 'tea' }[name] || name;
          let hit = false;
          for (const p of points) {
            await page.evaluate(() => { window.__inertHits = []; });
            await page.mouse.move(p.x, p.y); await page.mouse.click(p.x, p.y);
            const got = await page.evaluate(() => ({ events: window.__inertHits, shot: document.querySelector('[data-nd-stage]').dataset.shot, cursor: getComputedStyle(document.querySelector('.needle-canvas')).cursor, tag: !!document.querySelector('.needle-hover') }));
            if (got.events.includes(expected)) {
              hit = true; report(`${got.shot === view && got.cursor === 'default' && !got.tag ? 'PASS' : 'FAIL'} INERT ${size} ${theme} ${view} ${name}: hit ${expected}, shot ${got.shot}, cursor ${got.cursor}, tag ${got.tag}`); break;
            }
            if (got.shot !== view) { report(`FAIL INERT ${size} ${theme} ${view} ${name}: navigated to ${got.shot}`); break; }
          }
          if (!hit) report(`UNVERIFIED INERT ${size} ${theme} ${view} ${name}: ${points.length} reachable candidate points, no matching hit`);
        }
      }
      await page.context().close();
    }
  } finally { await browser.close(); fs.writeFileSync(path.join(run.out, 'checks.txt'), lines.join('\n') + '\n'); console.log(`TOTAL ${lines.filter(l => l.startsWith('PASS')).length} PASS; ${lines.filter(l => l.startsWith('FAIL')).length} FAIL; ${lines.filter(l => l.startsWith('UNVERIFIED')).length} UNVERIFIED; browser closed=${!browser.isConnected()}`); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });

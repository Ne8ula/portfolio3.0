// Targeted stage run 8 evidence; reuses the owner's server, never measures performance.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const out = path.resolve(__dirname, '../captures/r28-stage-run8');
fs.mkdirSync(out, { recursive: true });
const checksFile = path.join(out, 'checks.txt');
const lines = fs.existsSync(checksFile) ? fs.readFileSync(checksFile, 'utf8').trimEnd().split('\n') : [];
const profile = fs.readFileSync(path.resolve(__dirname, '../../../lib/portfolio/profile.ts'), 'utf8');
const expectedFacts = Object.fromEntries(['name', 'chineseName', 'email'].map(key => [`profile.${key}`, profile.match(new RegExp(`\\b${key}: '([^']+)'`))[1]]));
[...profile.matchAll(/label: '([^']+)'/g)].forEach((m, i) => { expectedFacts[`profile.links.${i}.label`] = m[1]; });
const line = (ok, name, detail = '') => { const text = `${ok ? 'PASS' : 'FAIL'} ${name} ${detail}`; lines.push(text); console.log(text); };
async function geometry(page, state) {
  const result = await page.evaluate(() => {
    const scene = window.__nd.scene, objects = scene.anchors().objects, canvas = document.querySelector('.needle-canvas').getBoundingClientRect();
    const card = document.querySelector('[data-contact-card]').getBoundingClientRect(), c = Math.min(1, innerHeight / 1080, innerWidth / 1500), rows = [];
    for (const face of document.querySelectorAll('[data-cart-face]')) {
      const name = face.dataset.cartFace, min = objects[name + 'Min'], max = objects[name + 'Max'];
      const quad = ['TL', 'TR', 'BR', 'BL'].map((k, i) => objects[name + k] || [{x:min.x,y:min.y},{x:max.x,y:min.y},{x:max.x,y:max.y},{x:min.x,y:max.y}][i]);
      const matrix = new DOMMatrix(getComputedStyle(face).transform), transform = face.style.transform;
      const project = (x,y) => { const p = matrix.transformPoint(new DOMPoint(x,y)); return { x:p.x/p.w + card.left - canvas.left, y:p.y/p.w + card.top - canvas.top }; };
      const corners = [[0,0],[parseFloat(face.style.width),0],[parseFloat(face.style.width),parseFloat(face.style.height)],[0,parseFloat(face.style.height)]].map(([x,y])=>project(x,y));
      const error = Math.max(...corners.map((p,i)=>Math.hypot(p.x-quad[i].x,p.y-quad[i].y)));
      face.style.transform = 'none'; const flat = face.getBoundingClientRect();
      const words = name === 'cartSlider' ? [] : name === 'cartEject' ? [face] : [...face.querySelectorAll('span')];
      const text = words.map(word => {
        const range = document.createRange(); range.selectNodeContents(word); const rect = range.getBoundingClientRect();
        const points = [[rect.left-flat.left,rect.top-flat.top],[rect.right-flat.left,rect.top-flat.top],[rect.right-flat.left,rect.bottom-flat.top],[rect.left-flat.left,rect.bottom-flat.top]].map(([x,y])=>project(x,y));
        const area = quad.reduce((s,p,i)=>s+p.x*quad[(i+1)%4].y-quad[(i+1)%4].x*p.y,0), sign = Math.sign(area);
        const clearance = Math.min(...points.flatMap(p=>quad.map((a,i)=>{ const b=quad[(i+1)%4]; return sign*((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x))/Math.hypot(b.x-a.x,b.y-a.y); })));
        const em = parseFloat(getComputedStyle(word).fontSize) * +face.dataset.scale;
        return { word:word.textContent, clearance, em, visible:getComputedStyle(word).visibility === 'visible', floor:word.matches('[data-address],.copy-tag,.cartridge-eject-word') ? 11 : 13 };
      });
      face.style.transform = transform;
      rows.push({ name, error, scale:+face.dataset.scale, text });
    }
    return { rows, inset:6*c };
  });
  for (const row of result.rows) {
    line(row.error <= .25, `${state}-${row.name}-corners`, `error=${row.error.toFixed(3)}px`);
    if (row.text.length) line(row.text.every(t=>t.visible && t.clearance >= result.inset-.25 && t.em >= t.floor-.05), `${state}-${row.name}-text`, row.text.map(t=>`${t.word}[${t.visible?'shown':'hidden'} inset=${t.clearance.toFixed(2)}px em=${t.em.toFixed(2)}px]`).join(' '));
  }
  line(result.rows.every(r=>r.scale>=.86), `${state}-face-scale-floor`, `min=${Math.min(...result.rows.map(r=>r.scale)).toFixed(3)} required=0.86`);
}
(async () => {
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { localStorage.setItem('nd-theme', 'dark'); });
    await page.goto('http://localhost:3000/?contact=1', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__nd?.scene.cartridge?.().home && document.querySelector('[data-contact-card]')?.dataset.ground === 'scene', { timeout: 60000 });
    await page.waitForTimeout(1000);
    const renderer = await page.evaluate(() => { const gl = document.querySelector('.needle-canvas').getContext('webgl2'); const ext = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(ext.UNMASKED_RENDERER_WEBGL); });
    line(!/SwiftShader|llvmpipe/i.test(renderer), 'renderer', renderer);
    for (const theme of ['dark', 'light']) {
      if (theme === 'light') { await page.locator('.record-bar-panes').click(); await page.waitForTimeout(2000); }
      await page.screenshot({ path: path.join(out, `CONTACT-${theme}.png`) });
      const result = await page.evaluate(() => {
        const card = document.querySelector('[data-contact-card]'), scene = window.__nd.scene;
        const hidden = [...card.querySelectorAll('[data-cart-face]')].filter(n => getComputedStyle(n).visibility !== 'visible' || n.dataset.words === 'hidden').map(n => n.dataset.cartFace);
        const surfaces = [...card.querySelectorAll('*'), card].filter(n => { const s = getComputedStyle(n); return s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none' || s.boxShadow !== 'none' || s.filter !== 'none' || parseFloat(s.borderTopWidth) || s.opacity !== '1'; }).map(n => n.tagName + '.' + n.className);
        const facts = [...card.querySelectorAll('[data-fact]')].map(n => `${n.dataset.fact}=${n.textContent}`);
        const faces = [...card.querySelectorAll('[data-cart-face]')].map(n => ({ name: n.dataset.cartFace, matrix: getComputedStyle(n).transform, scale: +n.dataset.scale, width: n.getBoundingClientRect().width, height: n.getBoundingClientRect().height }));
        return { hidden, surfaces, facts, faces, cartridge: scene.cartridge(), controls: card.querySelectorAll('[data-control][data-form="key"]').length, eject: card.querySelectorAll('[data-eject]').length };
      });
      line(result.facts.length === Object.keys(expectedFacts).length && result.facts.every(value => { const at=value.indexOf('='); return expectedFacts[value.slice(0,at)] === value.slice(at+1); }), `${theme}-profile-strings`);
      await geometry(page, theme);
      line(!result.hidden.length, `${theme}-words-visible`, result.hidden.join(','));
      line(!result.surfaces.length, `${theme}-no-DOM-surfaces`, result.surfaces.join(','));
      line(result.controls === 5 && result.eject === 1, `${theme}-controls`, `keys=${result.controls} eject=${result.eject} rung=${result.cartridge.rung}`);
      line(result.faces.every(f => f.matrix.startsWith('matrix3d(') || f.matrix.startsWith('matrix(')), `${theme}-face-matrices`, result.faces.map(f => `${f.name}:${f.scale.toFixed(3)}`).join(' '));
      const before = await page.evaluate(() => window.__nd.scene.frames()); await page.waitForTimeout(3000);
      line(await page.evaluate(n => window.__nd.scene.frames() === n, before), `${theme}-still-at-rest`);
      await page.locator('[data-contact-card]').evaluate(n => n.style.visibility = 'hidden');
      await page.locator('[data-cart-face]').first().evaluate(() => { document.querySelectorAll('[data-cart-face]').forEach(n => n.style.visibility = 'hidden'); });
      await page.screenshot({ path: path.join(out, `CONTACT-${theme}-no-words.png`) });
      await page.evaluate(() => { document.querySelector('[data-contact-card]').style.removeProperty('visibility'); window.dispatchEvent(new Event('resize')); }); await page.waitForTimeout(500);
    }
    await page.evaluate(() => {
      window.__cartCalls = []; const s = window.__nd.scene, original = s.setCartridgeKey.bind(s);
      s.setCartridgeKey = (n, state) => { window.__cartCalls.push(`${n}:${state}`); original(n, state); };
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { window.__copied = text; } } });
      window.__links = []; document.querySelector('[data-contact-card]').addEventListener('click', e => { const a = e.target.closest('a'); if (a) { window.__links.push(a.getAttribute('href')); e.preventDefault(); } });
      document.querySelector('[data-contact-card]').focus();
    });
    const tabs = [];
    for (let i = 0; i < 7; i++) { await page.keyboard.press('Tab'); tabs.push(await page.evaluate(() => document.activeElement.dataset.control || (document.activeElement.hasAttribute('data-eject') ? 'eject' : '?'))); }
    line(tabs.join(',') === '1,2,3,4,5,eject,1', 'Tab-order', tabs.join(','));
    for (const key of ['1', '2', '3', '4', '5']) { await page.keyboard.press(key); await page.waitForTimeout(350); }
    await page.locator('[data-control="4"]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(350);
    await page.keyboard.press('Space'); await page.waitForTimeout(350);
    line(await page.locator('.copy-tag').innerText() === 'COPIED', 'copy-feedback');
    const calls = await page.evaluate(() => window.__cartCalls);
    line([1,2,3,4,5].every(n => calls.includes(`${n}:down`) && (calls.includes(`${n}:rest`) || calls.includes(`${n}:hover`))), 'number-key-scene-calls', calls.join(' '));
    const keyBox = await page.locator('[data-control="4"]').boundingBox();
    await page.mouse.move(keyBox.x+keyBox.width/2, keyBox.y+keyBox.height/2); await page.mouse.down(); await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(out, 'PRESS-down.png') }); await geometry(page, 'press-down');
    line(await page.evaluate(() => window.__nd.scene.cartridge().keys[3] < 10), 'pointer-down-travel');
    await page.mouse.up(); await page.waitForTimeout(400);
    line(await page.evaluate(() => window.__nd.scene.cartridge().keys[3] >= 36), 'pointer-up-travel');
    for (const [width,height] of [[1366,768],[2560,1080],[3840,1080]]) {
      await page.setViewportSize({width,height}); await page.waitForTimeout(500); await geometry(page, `${width}x${height}`);
    }
    await page.setViewportSize({width:1920,height:1080}); await page.waitForTimeout(500);
    await page.keyboard.press('Escape'); await page.waitForTimeout(1500);
    line(!new URL(page.url()).searchParams.has('contact'), 'Escape-closes');
    const trigger = page.locator('.record-bar-choice[href="#contact"], .record-bar a[href="#contact"]').first();
    await trigger.focus(); await trigger.click(); await page.waitForTimeout(2500); await page.keyboard.press('Escape'); await page.waitForTimeout(1500);
    line(await trigger.evaluate(n=>n === document.activeElement), 'focus-returns-to-trigger');
    await page.evaluate(() => {
      const scene = window.__nd.scene, original = scene.dealToList.bind(scene);
      scene.dealToList = (boxes, options) => { window.__dealBoxes=boxes; return original(boxes, options); };
      addEventListener('needle-drop:scene', event => { if (event.detail.type === 'deal') {
        window.__dealLanded={route:location.pathname,frames:scene.frames()};
        requestAnimationFrame(()=>{ window.__dealNext={route:location.pathname,frames:scene.frames()}; });
      } });
    });
    await page.locator('.record-bar a[href="/projects"]').click(); await page.waitForURL('**/projects'); await page.waitForTimeout(500);
    const deal = await page.evaluate(() => {
      const actual=[...document.querySelectorAll('.notes-listing [data-cover-art]')].map(n=>n.getBoundingClientRect());
      return { landed:window.__dealLanded, next:window.__dealNext, error:Math.max(...actual.flatMap((box,i)=>['left','top','right','bottom'].map(k=>Math.abs(box[k]-window.__dealBoxes[i][k])))) };
    });
    line(deal.landed?.route === '/' && deal.next?.frames > deal.landed.frames, 'deal-landing-before-route', `landing=${deal.landed?.frames} next=${deal.next?.frames} route-at-event=${deal.landed?.route}`);
    line(deal.error <= 1, 'deal-list-boxes', `max-error=${deal.error.toFixed(3)}px`);
    await page.screenshot({ path: path.join(out, 'DEAL-list.png') });
    const slug = (await page.locator('.notes-record-row').first().getAttribute('href')).split('/').pop();
    await page.goto(`http://localhost:3000/?record=${slug}`, { waitUntil:'networkidle' });
    await page.waitForFunction(()=>window.__nd?.scene && !window.__nd.scene.busy()); await page.waitForTimeout(1000);
    await page.evaluate(()=>addEventListener('needle-drop:scene', event=>{if(event.detail.type==='deal') window.__backLanded=true;}));
    await page.locator('.record-bar .notes-way-back').click(); await page.waitForURL('**/projects');
    line(await page.evaluate(()=>window.__backLanded === true), 'record-Back-deals');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('http://localhost:3000/?contact=1', {waitUntil:'networkidle'});
    await page.waitForFunction(()=>window.__nd?.scene.cartridge?.().home); await page.waitForTimeout(500);
    line(await page.locator('[data-contact-card]').getAttribute('data-ground') === 'scene', 'reduced-contact-cut');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await page.evaluate(()=>{ window.__reducedDeal=false; addEventListener('needle-drop:scene', event=>{if(event.detail.type==='deal') window.__reducedDeal=true;}); });
    await page.locator('.record-bar a[href="/projects"]').click(); await page.waitForURL('**/projects');
    line(await page.evaluate(()=>window.__reducedDeal === false), 'reduced-list-route-fallback');
    line(!errors.length, 'page-errors', errors.join(' | '));
  } finally { await browser.close(); fs.writeFileSync(path.join(out, 'checks.txt'), lines.join('\n') + '\n'); console.log('CLOSED stage cartridge browser'); }
})().catch(e => { console.error(e.stack); process.exitCode = 1; });

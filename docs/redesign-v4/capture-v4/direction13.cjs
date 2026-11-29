// Owner direction 13: layered tea and the same eight objects at every width.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { THEMES, section, withPage, frame, done, sharp, Absent } = require('./lib.cjs');
const { enter } = require('./stage.cjs');
const { tileSheet } = require('./sheets.cjs');
const ids = ['SEQ-tea', 'EX-tea-timing', 'EX-views', 'EX-inert', 'EX-ask-plate', 'EX-contact-320', ...require('./projects-record.cjs').ids];
const views = [['CRATE', '/?view=crate'], ['SLEEVE', '/?record=tencentgames'], ['TEA', '/?about=1'], ['ASK', '/?ask=1'], ['CONTACT', '/?contact=1']];
const widths = [['V16', 1920], ['V21', 2560], ['V32', 3840]];
const teaReady = (page, layer = 0) => page.waitForFunction(layer => {
  const root = document.querySelector('[data-tea-text]');
  return root?.dataset.home === 'true' && root.dataset.layer === String(layer + 1) && window.__nd?.scene.tea?.().layer === layer && window.__nd.scene.roundHome() && !window.__nd.scene.busy();
}, layer);
// Matching an AABB is insufficient when only the slim mast or pull chain reaches the frame.
async function contactLantern(page,out,theme){
  const result=await page.evaluate(theme=>{
    const s=window.__nd.scene,i=s.info(),canvas=document.querySelector('.needle-canvas'),rect=canvas.getBoundingClientRect(),a=s.anchors().objects;
    if(document.querySelector('[data-nd-stage]').dataset.shot!=='CONTACT'||!s.cartridge().home||s.busy()||i.look.theme!==theme)throw Error('CONTACT is not at rest in the requested theme');
    const tag=i.brush.objects,all=tag.lantern.ids,last=Math.max(...all),tail=[last-1,last];
    if(!tag.mast.ids.length||all.length<3||!tail.every(id=>all.includes(id)))throw Error('Cannot identify lantern/tassel part allocation');
    const body=[...new Set([...tag.mast.ids,...all.filter(id=>!tail.includes(id))])];
    const before=s.frames(),card=s.idMask([i.contact.cardId],true,true),gourd=a.gourd, label=['TL','TR','BR','BL'].map(k=>a['cartLabel'+k]);
    const center={x:label.reduce((v,p)=>v+p.x/4,0),y:label.reduce((v,p)=>v+p.y/4,0)};
    const at=(mask,p)=>{const x=Math.floor(p.x*mask.w/rect.width),y=Math.floor(p.y*mask.h/rect.height);return {css:p,native:{x,y},coverage:mask.data[y*mask.w+x]};};
    const cardControl={id:i.contact.cardId,label:at(card,center),gourd:at(card,gourd),coveredPixels:card.data.reduce((n,v)=>n+Number(v>0),0)};
    if(card.w!==canvas.width||card.h!==canvas.height||cardControl.label.coverage!==255||cardControl.gourd.coverage!==0||cardControl.coveredPixels<=1000)throw Error('Native-ID orientation/coverage control failed: '+JSON.stringify(cardControl));
    const images={};
    const image=(name,mask)=>{
      const b=document.createElement('canvas');b.width=mask.w;b.height=mask.h;const ctx=b.getContext('2d'),rgba=ctx.createImageData(mask.w,mask.h);
      for(let j=0;j<mask.data.length;j++){const off=4*j;rgba.data[off]=rgba.data[off+1]=rgba.data[off+2]=mask.data[j];rgba.data[off+3]=255;}
      ctx.putImageData(rgba,0,0);images[name]=b.toDataURL('image/png').split(',')[1];
    };
    image('card',card);
    function measure(name,ids,expected){
      const mask=s.idMask(ids,true,true),live=[],levels={},points=[];
      if(mask.w!==card.w||mask.h!==card.h)throw Error('Native ID masks differ in size');
      let coveredPixels=0;
      for(let y=0;y<mask.h;y++)for(let x=0;x<mask.w;x++){
        const coverage=mask.data[y*mask.w+x];if(!coverage)continue;
        coveredPixels++;levels[coverage]=(levels[coverage]||0)+1;
        const visible=[];
        for(const [dx,dy] of [[.5,.5],[.25,.25],[.75,.25],[.25,.75],[.75,.75]]){
          const cx=rect.left+(x+dx)*rect.width/mask.w,cy=rect.top+(y+dy)*rect.height/mask.h;
          if(document.elementFromPoint(cx,cy)===canvas)visible.push({x:cx,y:cy,native:[x,y],coverage,expected});
        }
        if(visible.length)live.push(visible);
      }
      // Use multiple subpixel pointer locations when only a fraction of a native pixel belonged to the part.
      const n=Math.min(16,live.length);
      for(let k=0;k<n;k++)points.push(...live[Math.floor((k+.5)*live.length/n)]);
      image(name,mask);
      return {ids,coveredPixels,exposedPixels:live.length,levels,points};
    }
    const lantern=measure('lantern',body,'lantern'),pullChain=measure('pullChain',tail,'tassel'),after=s.frames();
    if(before!==after)throw Error('Scene advanced during synchronous native-mask bracket');
    return {theme,shot:i.shot,renderer:i.renderer,canvasCSS:rect.toJSON(),nativeSize:[card.w,card.h],frames:[before,after],card:cardControl,lantern,pullChain,images};
  },theme);
  const prefix='D13-CONTACT-lantern-mask-'+theme;
  for(const [key,png] of Object.entries(result.images))fs.writeFileSync(path.join(out,prefix+'-'+key+'.png'),Buffer.from(png,'base64'));
  delete result.images;
  fs.writeFileSync(path.join(out,prefix+'.json'),JSON.stringify(result,null,2));
  return {...result,visible:result.lantern.coveredPixels+result.pullChain.coveredPixels,exposed:result.lantern.exposedPixels+result.pullChain.exposedPixels,points:[...result.lantern.points,...result.pullChain.points]};
}
async function capture(run, browser) {
  await require('./projects-record.cjs').capture(run, browser);
  const check = (name, ok, detail = '') => {
    const line = `${ok ? 'PASS' : 'FAIL'} D13 ${name} ${detail}`;
    console.log(line); run.notes.push(line);
    fs.appendFileSync(path.join(run.out, 'checks.txt'), line + '\n');
  };
  await section(run, 'SEQ-tea', ['SEQ-tea'], async () => {
    const files = [];
    for (const theme of THEMES) await withPage(run, browser, 'V16', theme, {}, async page => {
      await enter(run, page);
      await page.clock.install(); await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
      const tiles = [];
      const take = async name => {
        const file = `SEQ-tea-${name}-V16-${theme}.png`;
        await frame(run, page, file, { timed: true, sequence: true });
        files.push(file); tiles.push({ input: path.join(run.out, file), label: name });
      };
      check(`tea ${theme} empty at MAIN`, await page.evaluate(() => window.__nd.scene.tea?.().level === 0));
      await take('MAIN');
      await page.locator('[data-bar-band="about"]').click({ force: true });
      await page.clock.runFor(500); await take('0500');
      await page.clock.resume(); await teaReady(page);
      await page.waitForFunction(name => {
        const stage = document.querySelector('[data-nd-stage]');
        const tea = stage?.querySelector('[data-tea-text]');
        const layer = tea?.querySelector('[data-tea-layer="1"]');
        const text = layer?.querySelector('[data-fact="profile.name"]');
        return stage?.dataset.shot === 'TEA' && stage.dataset.busy === 'false' &&
          tea?.dataset.home === 'true' && tea.dataset.layer === '1' && layer && !layer.inert &&
          layer.dataset.written !== 'false' && text?.checkVisibility({visibilityProperty:true,opacityProperty:true}) &&
          text.innerText.trim() === name && !window.__nd.scene.busy() && window.__nd.scene.tea().layer === 0;
      }, run.profileName, { timeout: 120000 });
      check(`tea ${theme} reached layer 1 at rest`, true, 'Scene and stage settled; first layer visible with the complete canonical name.');
      await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
      await take('ready-1');
      await page.locator('[data-tea-select][aria-current="step"]').focus(); await page.keyboard.press('ArrowDown');
      await page.clock.runFor(400); await take('sip-0400');
      for (const n of [2, 3, 4]) {
        if (n > 2) await page.keyboard.press('ArrowDown');
        await page.clock.resume(); await teaReady(page, n - 1);
        await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
        await take(`layer-${n}`);
      }
      check(`tea ${theme} ends at empty layer 4`, await page.evaluate(() => document.querySelector('[data-tea-text]').dataset.layer === '4' && window.__nd.scene.tea().level === 0));
      const file = `SEQ-tea-${theme}.png`;
      await tileSheet(path.join(run.out, file), tiles, { tw: 640, th: 360, cols: 4 }); files.push(file);
    });
    done(run, 'SEQ-tea', files, { how: 'MAIN, held-clock +500, actual ready on layer 1, sip +400, layers 2/3/4; both themes. Readiness requires matching scene and stage state and the visible first-layer name.' });
  });
  if (run.only?.includes('EX-tea-timing')) await section(run, 'Tea readiness, three real-clock takes', ['EX-tea-timing'], async () => {
    const files = [];
    for (const theme of THEMES) await withPage(run, browser, 'V16', theme, {}, async page => {
      await enter(run, page);
      for (let take = 1; take <= 3; take++) {
        await page.evaluate(() => {
          const stage = document.querySelector('[data-nd-stage]');
          window.__teaTiming = {};
          const start = event => {
            if (!event.target.closest('[data-bar-band="about"]')) return;
            document.removeEventListener('click', start, true);
            const began = performance.now(), timing = window.__teaTiming;
            const busy = event => {
              if (event.detail.type === 'busy' && !event.detail.busy) timing.scene = performance.now() - began;
            };
            addEventListener('needle-drop:scene', busy);
            const observer = new MutationObserver(() => {
              if (stage.dataset.shot === 'TEA' && stage.dataset.busy === 'false') timing.stage ??= performance.now() - began;
            });
            observer.observe(stage, { attributes: true, attributeFilter: ['data-busy'] });
            const watch = () => {
              const ms = performance.now() - began, text = document.querySelector('[data-tea-text]');
              if (stage.dataset.shot === 'TEA') {
                if (!window.__nd.scene.busy()) timing.scene ??= ms;
                if (stage.dataset.busy === 'false') timing.stage ??= ms;
                if (text?.dataset.home === 'true') {
                  timing.home ??= ms;
                  const running = text.querySelector('[data-tea-layer="1"]').getAnimations({ subtree: true }).some(a => a.playState === 'running' || a.pending);
                  if (!running) timing.words ??= ms;
                }
              }
              if (timing.scene !== undefined && timing.stage !== undefined && timing.words !== undefined) {
                timing.ready = Math.max(timing.scene, timing.stage, timing.words);
                removeEventListener('needle-drop:scene', busy); observer.disconnect();
              } else if (ms < 8000) requestAnimationFrame(watch);
              else { timing.timeout = true; removeEventListener('needle-drop:scene', busy); observer.disconnect(); }
            };
            requestAnimationFrame(watch);
          };
          document.addEventListener('click', start, true);
        });
        await page.locator('[data-bar-band="about"]').click({ force: true });
        await page.waitForFunction(() => window.__teaTiming.ready !== undefined || window.__teaTiming.timeout);
        const timing = await page.evaluate(() => window.__teaTiming);
        const detail = Object.entries(timing).map(([key, value]) => `${key}=${typeof value === 'number' ? value.toFixed(1) + 'ms' : value}`).join(' ');
        check(`tea ${theme} take ${take} ready <=2300ms`, timing.ready <= 2300, detail);
        check(`tea ${theme} take ${take} stage follows scene within one frame`, timing.stage - timing.scene <= 17, detail);
        const file = `EX-tea-timing-${take}-${theme}.png`;
        await frame(run, page, file); files.push(file);
        await page.keyboard.press('Escape');
        await page.waitForSelector('[data-nd-stage][data-shot="MAIN"][data-busy="false"]');
      }
    });
    done(run, 'EX-tea-timing', files, { how: 'Three real-clock inputs per theme; scene busy event, stage busy attribute, text home and last word-animation frame measured independently. No fixed wait substitutes for readiness.' });
  });
  await section(run, 'Five views at three widths', ['EX-views'], async () => {
    const files = [];
    for (const theme of THEMES) {
      const tiles = [];
      for (const [view, route] of views) for (const [size, width] of widths) await withPage(run, browser, 'V16', theme, {}, async page => {
        await page.setViewportSize({ width, height: 1080 }); await enter(run, page, route);
        if (view === 'TEA') await teaReady(page);
        if (view === 'CONTACT') await page.waitForSelector('[data-contact-card][data-ready="true"]');
        const file = `EX-views-${view}-${size}-${theme}.png`;
        await frame(run, page, file); files.push(file); tiles.push({ input: path.join(run.out, file), label: `${view} ${size} ${width} x 1080` });
        const objects = await page.evaluate(() => window.__nd.scene.objects?.() ?? []);
        check(`objects ${view} ${size} ${theme} all drawn`, objects.length === 8 && objects.every(o => o.drawn), objects.map(o => `${o.name}=${o.drawn}`).join(' '));
        run.extras.push({ file, objects, of: 'EX-views' });
      });
      const file = `EX-views-${theme}.png`;
      await tileSheet(path.join(run.out, file), tiles, { tw: 768, th: 432, cols: 3 }); files.push(file);
    }
    done(run, 'EX-views', files, { how: 'Five rows CRATE/SLEEVE/TEA/ASK/CONTACT, three columns V16/V21/V32, all 1080 high, one sheet per theme; no neighbour is expected to disappear.' });
  });
  await section(run, 'Inert objects and Tab in five views', ['EX-inert'], async () => {
    const files = [];
    for (const theme of THEMES) for (const [view, route] of views) await withPage(run, browser, 'V16', theme, {}, async page => {
      await enter(run, page, route);
      if (view === 'CONTACT') await page.waitForSelector('[data-contact-card][data-ready="true"]');
      if (view === 'ASK') await page.waitForSelector('[data-ask-phase="ready"]');
      if (view === 'TEA') await teaReady(page);
      const objects = await page.evaluate(() => {
        window.__inertEvents = [];
        document.addEventListener('click', () => { window.__inertClickAt = performance.now(); }, true);
        addEventListener('needle-drop:scene', event => { if (event.detail.type === 'inert') { window.__inertEvents.push(event.detail.target); window.__inertCueMs = performance.now() - window.__inertClickAt; } });
        const all = window.__nd.scene.objects(), canvas = document.querySelector('.needle-canvas');
        return all.filter(o => !o.own && o.name !== 'table').map(o => {
          const points = [];
          for (const y of [.5, .25, .75]) for (const x of [.5, .25, .75]) {
            const p = { x: o.box.left + (o.box.right - o.box.left) * x, y: o.box.top + (o.box.bottom - o.box.top) * y };
            if (document.elementFromPoint(p.x, p.y) === canvas && !all.some(other => other.own && p.x >= other.box.left && p.x <= other.box.right && p.y >= other.box.top && p.y <= other.box.bottom)) points.push(p);
          }
          return { name: o.name, points };
        });
      });
      for (const object of objects) {
        if(view==='CONTACT'&&object.name==='lantern'){
          const mask=await contactLantern(page,run.out,theme);
          object.points=mask.points.filter(p=>p.expected==='lantern');
          objects.push({name:'lantern pull-chain',points:mask.points.filter(p=>p.expected==='tassel')});
          const note='D13 CONTACT '+theme+' lantern masked CSS points visible='+mask.visible+' exposed='+mask.exposed+' candidates='+JSON.stringify(mask.points);
          run.notes.push(note);console.log(note);fs.appendFileSync(path.join(run.out,'checks.txt'),note+'\n');
        }
        if (!object.points.length) {
          const line = `UNVERIFIED D13 inert ${view} ${theme} ${object.name}: outside frame or covered by DOM/own object`;
          run.notes.push(line); console.log(line); fs.appendFileSync(path.join(run.out, 'checks.txt'), line + '\n'); continue;
        }
        const expected = { player: 'deck', kettle: 'tea', cup: 'tea', tray: 'tea' }[object.name] ?? object.name;
        let hit = false;
        for (const point of object.points) {
          await page.mouse.move(point.x, point.y);
          const before = await page.locator('.record-bar-return').evaluate(node => ({ color: getComputedStyle(node).color, box: node.getBoundingClientRect().toJSON() }));
          await page.evaluate(() => { window.__inertEvents = []; });
          await page.mouse.click(point.x, point.y); await page.waitForTimeout(80);
          const result = await page.evaluate(() => {
            const sub = document.querySelector('.record-bar-return'), probe = document.createElement('i');
            probe.style.color = 'var(--nd-jade)'; sub.append(probe);
            const jade = getComputedStyle(probe).color; probe.remove();
            return { events: window.__inertEvents, cueMs: window.__inertCueMs, color: getComputedStyle(sub).color, jade, cursor: getComputedStyle(document.querySelector('.needle-canvas')).cursor, tag: !!document.querySelector('.needle-hover'), shot: document.querySelector('[data-nd-stage]').dataset.shot, box: sub.getBoundingClientRect().toJSON() };
          });
          if (result.events.includes(point.expected ?? expected)) {
            hit = true;
            check(`inert ${view} ${theme} ${object.name} arrow/no tag/jade<=100ms/unchanged`, result.cursor === 'default' && result.cueMs <= 100 && !result.tag && result.color === result.jade && result.shot === view && ['x', 'y', 'width', 'height'].every(key => result.box[key] === before.box[key]), `point=${point.x},${point.y} part=${point.id ?? 'box candidate'} before=${JSON.stringify(before)} observed=${JSON.stringify(result)}`);
            await page.waitForTimeout(500);
            check(`inert ${view} ${theme} ${object.name} restored by 600ms`, await page.locator('.record-bar-return').evaluate((node, color) => getComputedStyle(node).color === color && !node.closest('[data-inert-cue]'), before.color));
            break;
          }
          if (result.events.length) await page.waitForTimeout(500);
        }
        check(`inert ${view} ${theme} ${object.name} actual hit exercised`, hit, `tested=${object.points.length} candidate points`);
      }
      const mirror = await page.evaluate(() => {
        const map = { 'data-gourd-hit': 'gourd', 'data-slot-hit': 'gourd', 'data-tea-hit': 'cup', 'data-crate-hit': 'crate' }, objects = window.__nd.scene.objects();
        return Object.entries(map).filter(([, name]) => !objects.find(o => o.name === name).own).map(([attr]) => `[${attr}]`);
      });
      let reached = 0;
      for (let tab = 0; tab < 40; tab++) { await page.keyboard.press('Tab'); reached += await page.evaluate(selectors => Number(selectors.some(s => document.activeElement?.matches(s))), mirror); }
      check(`inert ${view} ${theme} Tab reaches no inert object`, reached === 0 && await page.evaluate(selectors => selectors.every(s => !document.querySelector(s) || document.querySelector(s).inert), mirror), `40 tabs; inert mirrors=${mirror.length}; reached=${reached}`);
      const file = `EX-inert-${view}-${theme}.png`; await frame(run, page, file); files.push(file);
    });
    done(run, 'EX-inert', files, { how: 'Real pointer clicks on exposed non-own objects, cursor/tag/subline timing and unchanged shot; forty Tabs per view/theme. Off-frame or occluded targets explicitly unverified, never counted as a pass. Table has no MAIN action.' });
  });
  await section(run, 'ASK plate, closed and answered at four widths', ['EX-ask-plate'], async () => {
    const files = [], sizes = [...widths.map(([size, width]) => [size, width, 1080]), ['1366', 1366, 768]];
    for (const theme of THEMES) for (const [size, width, height] of sizes) await withPage(run, browser, 'V16', theme, {}, async page => {
      await page.setViewportSize({ width, height }); await enter(run, page, '/?ask=1');
      await page.waitForSelector('[data-ask-phase="ready"]');
      if (!await page.locator('.notes-ask-plate').count()) throw new Absent('R41 replaced the flat ASK plate with projected light on the wall; current questions and answers are captured in E11 and L5');
      for (const answered of [false, true]) {
        if (answered) { await page.locator('[data-question]').first().click(); await page.waitForTimeout(500); }
        await page.waitForFunction(() => document.querySelectorAll('.notes-ask-plate i').length > 0);
        const plate = await page.evaluate(() => {
          const rects = [...document.querySelectorAll('.notes-ask-plate i')].map(n => n.getBoundingClientRect());
          const c = Math.min(1, innerHeight / 1080, innerWidth / 1500), mask = new Uint8Array(innerWidth * innerHeight);
          for (const r of rects) for (let y = Math.max(0, Math.floor(r.top - 16*c)); y < Math.min(innerHeight, r.bottom + 16*c); y++) for (let x = Math.max(0, Math.floor(r.left - 16*c)); x < Math.min(innerWidth, r.right + 16*c); x++) mask[y*innerWidth+x] = 1;
          return { area: mask.reduce((a,b) => a+b,0) / mask.length, count: rects.length, band: getComputedStyle(document.querySelector('.needle-column'), '::before').content, answer: new URLSearchParams(location.search).has('q') };
        });
        check(`ASK plate ${size} ${theme} ${answered ? 'answer' : 'questions'} <=14%`, plate.count > 0 && plate.area <= .14 && plate.band === 'none' && (!answered || plate.answer), `area=${(plate.area * 100).toFixed(3)}% rects=${plate.count} answer=${plate.answer}`);
        const file = `EX-ask-plate-${size}-${theme}-${answered ? 'answer' : 'questions'}.png`;
        await frame(run, page, file); files.push(file);
      }
    });
    done(run, 'EX-ask-plate', files, { how: 'Union of the flat question/answer rects grown 16c, clipped to frame; dark/day at V16/V21/V32/1366x768, no band.' });
  });
  await section(run, 'Contact ready at 320px', ['EX-contact-320'], async () => {
    const files = [];
    for (const theme of THEMES) await withPage(run, browser, 'V16', theme, {}, async page => {
      await enter(run, page, '/?contact=1'); await page.waitForSelector('[data-contact-card][data-ready="true"]');
      const file = `EX-contact-ready-V16-${theme}.png`, tiny = `EX-contact-ready-V16-${theme}-320.png`;
      await frame(run, page, file); await sharp(path.join(run.out, file)).resize({ width: 320 }).png().toFile(path.join(run.out, tiny));
      files.push(file, tiny);
    });
    done(run, 'EX-contact-320', files, { how: 'Five-key cartridge and room, ready, full frame and 320px, dark/light; no mist.' });
  });
}
function selfCheck() {
  require('./projects-record.cjs').selfCheck();
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(views.length * widths.length, 15);
}
module.exports = { ids, capture, selfCheck, teaReady };

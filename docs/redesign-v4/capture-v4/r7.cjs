const fs = require('node:fs/promises');
const path = require('node:path');
const { root, launch, open, load, calm, sharp, SOFTWARE } = require('./lib.cjs');
const { settled, inspectBand } = require('./r6-band.cjs');
const { readFacts } = require('./facts.cjs');
const { chromeDetails, plateDetails, continuity, held } = require('./r7-measures.cjs');
const out = path.join(root, 'docs/redesign-v4/captures/r7-stage');
const rects = ['.notes-sides','.notes-theme','.notes-record-index','.needle-weather','.needle-name','.notes-silk','.notes-name','.notes-role','.needle-cue','.needle-column','.notes-summary-name','.liner-artwork','.liner-head'];
function layout(selectors) {
  return Object.fromEntries(selectors.flatMap(selector => {
    const n = document.querySelector(selector); if (!n?.checkVisibility()) return [];
    const r = n.getBoundingClientRect(); return [[selector, { ...r.toJSON(), font: parseFloat(getComputedStyle(n).fontSize) }]];
  }));
}
async function snap(page, id) {
  const session = await page.context().newCDPSession(page);
  try { const image = await session.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); const buffer = Buffer.from(image.data, 'base64'); await fs.writeFile(path.join(out, `${id}.png`), buffer); return buffer; }
  finally { await session.detach(); }
}
async function focusChecks(page, route, theme, report, output = out) {
  await settled(report.env, page, route === '/#contact' ? '/' : route);
  if (route === '/#contact') { await page.locator('.notes-sides a[href="#contact"],.notes-desk-row[href="#contact"]').click(); await calm(page); }
  await page.mouse.move(1, 1);
  const seen = new Set();
  for (let i = 0; i < 90; i++) {
    await page.keyboard.press('Tab'); await page.waitForTimeout(40);
    const check = await page.evaluate(() => {
      const n = document.activeElement;
      if (!n?.closest('.notes')) return null;
      const nodes = [...document.querySelectorAll('a,button,summary,[tabindex="0"]')], r = n.getBoundingClientRect(), marker = n.closest('.notes').querySelector('[data-focus-marker]'), ring = marker?.querySelector('[data-focus-ink]');
      const box = ring?.getBoundingClientRect(), c = Math.min(1, innerHeight / 1080, innerWidth / 1500);
      return { index: nodes.indexOf(n), text: n.textContent.slice(0,120), rect: r.toJSON(), kind: marker?.dataset.focusMarker, ring: box?.toJSON(), outline: getComputedStyle(n).outlineStyle, focusVisible: n.matches(':focus-visible'), required: 3*c*(r.width+r.height), jade: getComputedStyle(n).getPropertyValue('--nd-jade').trim(), ink: getComputedStyle(n).getPropertyValue('--nd-ink').trim(), whole: !!box && box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight };
    });
    if (!check) continue;
    if (seen.has(check.index)) break;
    seen.add(check.index);
    const focused = await page.screenshot();
    await page.evaluate(() => { window.__r7Focus = document.activeElement; document.activeElement.blur(); });
    await page.waitForTimeout(40);
    const rest = await page.screenshot();
    const a = await sharp(focused).removeAlpha().raw().toBuffer(), b = await sharp(rest).removeAlpha().raw().toBuffer();
    const jade = check.jade.slice(1).match(/../g).map(v=>parseInt(v,16));
    let added = 0;
    // Only the focused target and its marker: moving scene pixels elsewhere cannot buy visibility.
    const r = check.ring || check.rect, left = Math.max(0,Math.floor(Math.min(r.left,check.rect.left)-8)), right=Math.min(1920,Math.ceil(Math.max(r.right,check.rect.right)+8)), top=Math.max(0,Math.floor(Math.min(r.top,check.rect.top)-8)), bottom=Math.min(1080,Math.ceil(Math.max(r.bottom,check.rect.bottom)+8));
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){const p=(y*1920+x)*3;if(jade.every((v,j)=>Math.abs(a[p+j]-v)<=2)&&jade.some((v,j)=>Math.abs(b[p+j]-v)>2))added++;}
    const lum = h => h.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0), contrast=(Math.max(lum(check.jade),lum(check.ink))+.05)/(Math.min(lum(check.jade),lum(check.ink))+.05);
    check.addedJade = added; check.backingContrast = contrast; check.pass = check.outline === 'none' && check.focusVisible && check.whole && added >= check.required && contrast >= 3;
    report.focus.push({route,theme,...check});
    const id = `focus-${route.replace(/\W/g,'-')}-${i}-${theme}`;
    if (!report.focusKinds.has(`${theme}-${check.kind}`) || !check.pass) { await fs.writeFile(path.join(output, `${id}.png`), focused); report.focusKinds.add(`${theme}-${check.kind}`); }
    await page.evaluate(() => window.__r7Focus.focus({preventScroll:true}));
  }
}
async function notesSteps(page, slug, report) {
  if (!page.r7Clock) { await page.clock.install(); page.r7Clock = true; }
  await settled(report.env,page,`/?record=${slug}`); await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+100));
  await page.keyboard.press('f');
  const seen=new Set();
  for(let elapsed=0;elapsed<4500;elapsed+=8){
    await page.clock.runFor(8);
    const step=await page.evaluate(()=>Number(document.querySelector('.needle-landing')?.dataset.step));
    if(!step||seen.has(step))continue;
    seen.add(step);
    await page.locator('.needle-landing-cover canvas[data-painted="true"]').waitFor({timeout:5000});
    const data=await page.evaluate(()=>{
      const cover=document.querySelector('.needle-landing-cover').getBoundingClientRect(),disc=document.querySelector('.needle-landing-record').getBoundingClientRect(),sheet=document.querySelector('.needle-landing-sheet path').getBoundingClientRect();
      return {cover:cover.toJSON(),disc:disc.toJSON(),sheet:sheet.toJSON(),thumb:document.querySelector('.needle-landing-sheet path').getAttribute('d'),handoff:window.__nd.handoff,pageText:[...document.querySelectorAll('.needle-liner h1,.needle-liner p')].some(n=>n.checkVisibility({visibilityProperty:true}))};
    });
    const discOut=(data.disc.right-data.cover.right)/data.disc.width, sheetTravel=(data.sheet.right-data.cover.right)/(1920-data.cover.right);
    report.notes.push({slug,step,...data,discOut,sheetTravel,pass:Math.abs(data.cover.width-data.cover.height)<2&&(step>=11||Math.abs(data.sheet.height-data.cover.height)<2&&!data.pageText)&&(step!==6||discOut>=.4&&discOut<=.6&&sheetTravel>=.35&&sheetTravel<=.65&&data.thumb.includes('a52.8'))});
    await snap(page,`notes-${slug}-step-${String(step).padStart(2,'0')}`);
    if(step===12)break;
  }
  await page.clock.resume(); await calm(page); await page.keyboard.press('Escape'); await calm(page);
  report.returns.push({slug,place:await page.locator('[data-place]:visible').getAttribute('data-place'),url:page.url(),pass:(await page.locator('[data-place]:visible').getAttribute('data-place'))==='DECK'&&page.url().includes(`record=${slug}`)});
}
async function run(legacy) {
  await fs.mkdir(out,{recursive:true});
  const report={renderer:'',errors:[],layout:[],bands:[],focus:[],focusKinds:new Set(),notes:[],notesTravel:[],returns:[],exactReturns:[],crateInputs:[],placeContinuity:[],failedBack:[],scroll:[],facts:[],firstPaint:[],summary:[],C1:[],bandInteractions:[],unverified:['Object-mask height ratios require scene masks; not inferred from boxes.','Crop attribution is the independent reviewer’s test.','The scene sleeve includes a larger backing than its cover anchor; takeover removes it with the existing instant API.']};
  const env=report.env={base:'http://localhost:3000',errors:report.errors,unthemed:new Set()},browser=await launch();
  const facts=readFacts();
  try {
    for(const theme of ['dark','light']) {
      const page=await open(env,browser,'V16',theme);
      try {
        for(const route of ['/','/?record=songofmaka','/projects/songofmaka','/summary']) {
          let base, baseDetail;
          for(const [size,width,height] of [['V16',1920,1080],['V21',3440,1440],['V32',3840,1080]]) {
            await page.setViewportSize({width,height});await settled(env,page,route);
            if(route==='/')await page.waitForTimeout(10000);
            const rows=await page.evaluate(layout,rects);base??=rows;
            const detail=await page.evaluate(chromeDetails);baseDetail??=detail;
            const pinErrors=Object.entries(detail.pins).flatMap(([s,r])=>['edge','top'].map(k=>Math.abs(r[k]-baseDetail.pins[s][k])));
            const deltas=Object.entries(rows).flatMap(([s,r])=>base[s]?['width','height','font'].map(k=>({selector:s,dimension:k,error:Math.abs(r[k]-base[s][k])})):[]);
            const pinned=await page.evaluate(()=>({band:document.querySelector('.notes-topline').getBoundingClientRect().height,name:document.querySelector('.needle-name')?.getBoundingClientRect().left}));
            report.layout.push({route,theme,size,rects:rows,deltas,pinned,detail,pinErrors,pass:deltas.every(x=>x.error<=.5)&&pinErrors.every(x=>x<=1)&&pinned.band===128&&(pinned.name===undefined||pinned.name===48)&&(!detail.leader||detail.leader.anchor<=2&&detail.leader.row<=2)});
            await snap(page,`${route==='/'?'E3':route.startsWith('/?')?'E5c':route.startsWith('/projects/')?'E6':'E9'}-${size}-${theme}`);
            if(route==='/summary'){await page.evaluate(()=>scrollTo(0,innerHeight));const units=await page.locator('.notes-record-row').evaluateAll(ns=>ns.map(n=>n.getBoundingClientRect().toJSON()));report.C1.push({size,theme,units,pass:units.length===6&&units.every(r=>r.left>=0&&r.right<=width&&r.top>=128&&r.bottom<=height)});await snap(page,`E9-second-${size}-${theme}`);}
            if(route==='/')for(const selector of ['.notes-sides a','.notes-theme button','.needle-weather button']){await page.locator(selector).first().hover();await page.waitForTimeout(50);const hover=await page.evaluate(chromeDetails);await page.mouse.move(1,1);await page.keyboard.press('Tab');await page.locator(selector).first().focus();await page.waitForTimeout(50);const focus=await page.evaluate(chromeDetails);report.bandInteractions.push({size,theme,selector,hover:hover.arms,focus:focus.arms,pass:hover.arms.length===1&&focus.arms.length===1&&[...hover.arms,...focus.arms].every(a=>a.pose==='lowered')});await page.evaluate(()=>document.activeElement.blur());}
          }
        }
        await page.setViewportSize({width:1920,height:1080});
        for(const [place,route] of [['DESK','/'],['CRATE','/?view=crate'],['DECK','/?record=songofmaka'],['NOTES','/projects/songofmaka'],['SUMMARY','/summary'],['ASK','/?ask=1'],['PROJECTS','/projects'],['ABOUT','/about'],['CONTACT','/']]) {
          await settled(env,page,route); if(place==='CONTACT'){await page.locator('.notes-sides a[href="#contact"]').click();await calm(page);await page.evaluate(()=>document.activeElement.blur());}
          await page.mouse.move(1,1);const band=await page.evaluate(inspectBand), paint=await page.evaluate(()=>{const b=document.querySelector('.needle-chrome')??document.querySelector('.notes-topline');return {arms:b.querySelectorAll('[data-form="arm"]').length,plinths:b.querySelectorAll('[data-form="plinth"]').length,sides:b.querySelectorAll('[data-form="side"]').length};});
          const detail=await page.evaluate(chromeDetails),destination=['ASK','PROJECTS','ABOUT','CONTACT'].includes(place)?place:null;
          report.bands.push({theme,expected:place,...band,...paint,detail,pass:band.place===place&&band.count===1&&band.targetPass&&band.destination===destination&&(place==='DESK'?paint.arms===0&&paint.plinths===0&&paint.sides===8:paint.plinths===1&&detail.arms.filter(a=>a.pose==='parked').length===1)});await snap(page,`band-${place}-${theme}`);
        }
        for(const route of ['/','/projects/songofmaka','/projects','/summary','/#contact']) await focusChecks(page,route,theme,report);
        for(const [width,height] of [[1920,1080],[1280,900],[1024,768],[768,1024]]){await page.setViewportSize({width,height});await settled(env,page,'/summary');report.scroll.push({width,height,theme,samples:await legacy.scrollChecks(page)});await page.evaluate(()=>scrollTo(0,0));await snap(page,`summary-${width}-${theme}`);}
        await page.setViewportSize({width:390,height:844});await settled(env,page,'/summary');await snap(page,`phone-${theme}`);
        await page.setViewportSize({width:1920,height:1080});
        for(const slug of facts.slugs){await settled(env,page,`/projects/${slug}`);const data=await page.evaluate(()=>({own:document.querySelectorAll('[data-own]').length,facts:[...document.querySelectorAll('[data-fact]')].map(n=>n.textContent)}));report.facts.push({slug,theme,own:data.own,bad:data.facts.filter(t=>!facts.strings.has(t)),pass:data.own===1&&data.facts.every(t=>facts.strings.has(t))});}
        if(theme==='dark'){
          report.renderer=await page.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info'),value=gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER);gl.getExtension('WEBGL_lose_context')?.loseContext();return value;});
          if(SOFTWARE.test(report.renderer))throw Error(report.renderer);
          for(const slug of ['songofmaka','tencentgames'])await notesSteps(page,slug,report);
        }
      } finally {await page.context().close();}
      const first=await open(env,browser,'V16',theme);
      try {await first.route('**/*',route=>{if(route.request().resourceType()!=='script')route.continue();});await load(env,first,'/','commit');await first.locator('[data-place]').waitFor();await first.evaluate(()=>document.fonts.ready);report.firstPaint.push({theme,...await first.locator('[data-place]').evaluate(n=>({place:n.dataset.place,rect:n.getBoundingClientRect().toJSON(),pass:n.dataset.place==='DESK'}))});await snap(first,`E1-DESK-${theme}`);}finally{await first.unrouteAll({behavior:'ignoreErrors'});await first.context().close();}
      for(const size of ['V16','V32']) {
        const p=await open(env,browser,size,theme,{noWebgl:true});
        try {await load(env,p,'/');await p.locator('.notes-renderer-failure').waitFor();await calm(p);await snap(p,`E9-failure-${size}-${theme}`);report.summary.push({size,theme,...await p.evaluate(plateDetails)});}finally{await p.context().close();}
      }
      await continuity(env,browser,theme,snap,report);
      await held(env,browser,theme,facts,report,snap);
    }
    for(const slug of ['songofmaka','tencentgames']){const frames=report.notes.filter(n=>n.slug===slug),centres=frames.slice(0,3).map(n=>(n.cover.left+n.cover.right)/2);report.notesTravel.push({slug,steps:frames.length,positions:frames.slice(0,3).map(n=>n.cover),centres,pass:frames.length===12&&centres[0]>centres[1]&&centres[1]>centres[2]});}
    report.legacyF2Failures=report.scroll.reduce((n,r)=>n+r.samples.filter(s=>!s.F2).length,0);
  } catch(error) {report.executionFailure=error.stack;throw error;} finally {
    delete report.env;delete report.focusKinds;await browser.close();await fs.writeFile(path.join(out,'checks.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,renderer:report.renderer,executionFailure:report.executionFailure,failures:Object.fromEntries(['layout','bands','focus','notes','returns','facts','firstPaint'].map(k=>[k,report[k].filter(r=>!r.pass).length])),legacyF2Failures:report.legacyF2Failures,errors:report.errors},null,2));
  }
}
module.exports={run,notesSteps,snap,focusChecks};

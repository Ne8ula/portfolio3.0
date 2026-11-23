const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { root, launch, open, load, calm, sharp, SOFTWARE, healthy } = require('./lib.cjs');
const { settled, inspectBand } = require('./r6-band.cjs');
const { focusChecks } = require('./r7.cjs');
const { held } = require('./r7-measures.cjs');
const { readFacts } = require('./facts.cjs');
const { watchArrival, readArrival } = require('./arrival.cjs');
const out = path.join(root, 'docs/redesign-v4/captures/r8-stage');
const sizes = [['V16',1920,1080],['V21',3440,1440],['V32',3840,1080],['1024',1024,768]];
async function snap(page, id) {
  await healthy(page);
  const session = await page.context().newCDPSession(page);
  try { const image = await session.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false}); const buffer=Buffer.from(image.data,'base64'); await fs.writeFile(path.join(out,`${id}.png`),buffer); return buffer; }
  finally { await session.detach(); }
}
function mainDetails() {
  const rect=n=>n?.getBoundingClientRect().toJSON(), visible=n=>n.checkVisibility({visibilityProperty:true});
  const c=Math.min(1,innerHeight/1080,innerWidth/1500), root=document.querySelector('.needle-page');
  const boxes=Object.fromEntries(['.notes-silk','.notes-name','.notes-role','.notes-desk-list','.notes-main-chrome','.needle-cue'].map(s=>[s,rect(root.querySelector(s))]));
  const sides=[...root.querySelectorAll('[data-form="side"]')].filter(visible).map(rect);
  const controls=[...root.querySelectorAll('a,button')].filter(visible).map(n=>({text:n.textContent,box:rect(n)}));
  const tiles=[];
  for(let y=0;y+300<=innerHeight;y+=150)for(let x=0;x+400<=innerWidth;x+=200){
    const inside=r=>r.left>=x&&r.right<=x+400&&r.top>=y&&r.bottom<=y+300;
    const words=[...root.querySelectorAll('[data-control-text],.notes-desk-row')].filter(visible).filter(n=>inside(rect(n))).map(n=>n.textContent);
    if(words.length)tiles.push({x,y,words,wholeSides:sides.filter(inside).length,pass:sides.some(inside)});
  }
  const place=root.querySelector('[data-place]'), cue=root.querySelector('.needle-cue');
  return {c,boxes,sides,controls,tiles,place:place?.dataset.place,rows:root.querySelectorAll('.notes-desk-row').length,band:!!root.querySelector('[data-chrome="band"]'),cue:cue?.textContent,restored:document.querySelector('[data-nd-stage]').hasAttribute('data-restored-focus'),active:document.activeElement?.outerHTML,scene:window.__nd.scene.info(),playedAPI:typeof window.__nd.scene.setPlayed==='function',pass:!root.querySelector('[data-chrome="band"]')&&sides.length===5&&place?.dataset.place==='DESK'&&controls.every(({box:r})=>r.width>=43.99&&r.height>=43.99&&(r.right<=420*c+.5||r.left>=innerWidth-300*c-.5&&r.bottom<=140*c+.5))};
}
function summaryDetails() {
  const r=s=>document.querySelector(s)?.getBoundingClientRect().toJSON(), u=Math.min(innerHeight/1080,innerWidth/1500),c=Math.min(u,1);
  const band=r('.notes-plate'),name=r('.notes-summary-name'),copy=r('.notes-summary-copy'),cap=r('.notes-capabilities');
  const img=[...document.querySelectorAll('.notes-plate img')].find(n=>n.checkVisibility({visibilityProperty:true}));
  const content=[...document.querySelectorAll('.notes-summary [data-fact],.notes-summary h2,.notes-summary .player,.notes-summary canvas')].map(n=>n.getBoundingClientRect()).filter(r=>r.width&&r.height&&r.top<innerHeight&&r.bottom>128*c);
  const foot=Math.max(...content.map(r=>r.bottom));
  return {u,c,band,name,copy,cap,image:img?.getBoundingClientRect().toJSON(),source:img?.currentSrc,foot,foldPass:innerHeight<=1080||innerHeight-foot<=240*c,platePass:Math.abs(band.height-560*u)<=1,C3:{copyBottom:copy.bottom,capabilitiesBottom:cap.bottom,pass:copy.bottom<=1040&&cap.bottom<=1040&&[copy,cap].some(r=>r.right>innerWidth/2&&r.top<innerHeight)}};
}
async function firstPaint(env,browser,theme,report) {
  for(const [size] of sizes.slice(0,3)) {
    const page=await open(env,browser,size,theme),scripts=[];
    let released=false;
    const lettering=()=>Object.fromEntries(['.notes-silk','.notes-name','.notes-role','.notes-desk-list','.notes-main-chrome'].map(s=>[s,document.querySelector(`.needle-page ${s}`).getBoundingClientRect().toJSON()]));
    try {
      await page.route('**/*',route=>{if(!released&&route.request().resourceType()==='script')scripts.push(route);else route.continue();});
      await load(env,page,'/','commit');await page.locator('.needle-arrive-plate img:visible').evaluate(n=>n.decode());
      await page.waitForFunction(()=>[...document.fonts].some(f=>f.family.includes('autarchist')));
      await page.evaluate(async()=>{await Promise.all([document.fonts.load('400 24px autarchist-vf'),document.fonts.load('500 80px autarchist-vf')]);await document.fonts.ready;});
      const before=await page.evaluate(lettering);await snap(page,`E1-first-paint-${size}-${theme}`);
      released=true;await Promise.all(scripts.map(route=>route.continue()));await page.unrouteAll({behavior:'ignoreErrors'});
      await page.waitForSelector('[data-nd-stage][data-ready="true"]');const handover=await page.evaluate(lettering);await snap(page,`E2-handover-${size}-${theme}`);
      await calm(page);const rest=await page.evaluate(lettering),errors=[handover,rest].flatMap(sample=>Object.keys(before).flatMap(s=>['x','y','width','height'].map(k=>Math.abs(before[s][k]-sample[s][k]))));
      report.firstPaint.push({theme,size,before,handover,rest,maxRectError:Math.max(...errors),pass:Math.max(...errors)<=1});
    } finally {await page.unrouteAll({behavior:'ignoreErrors'});await page.context().close();}
  }
}
async function run(legacy) {
  await fs.mkdir(out,{recursive:true});
  const report={renderer:'',errors:[],main:[],rows:[],bands:[],cue:[],returns:[],summary:[],facts:[],tencent:[],focus:[],focusKinds:new Set(),scroll:[],crateInputs:[],exactReturns:[],firstPaint:[],timings:[],navigation:[],unverified:['Strict E1/E2 canvas pixel equality, frame-0 object-box deltas and the per-frame Arrive law are not measured by this DOM harness.','Strict E10 masked pixel equality is not inferred from the side-by-side images.','Summary desk-mask ratio and name-to-desk gap require the regenerated scene plate mask.','Independent crop attribution and 320px salience are not scored here.']};
  const env=report.env={base:'http://localhost:3000',errors:report.errors,unthemed:new Set()},browser=await launch(),facts=readFacts();
  try {
    for(const theme of ['dark','light']) {
      const page=await open(env,browser,'V16',theme);
      try {
        for(const [size,width,height] of sizes) {
          await page.setViewportSize({width,height});await settled(env,page,'/');await page.mouse.move(1,1);await page.waitForTimeout(10000);
          const data=await page.evaluate(mainDetails);report.renderer=data.scene.renderer;if(SOFTWARE.test(report.renderer))throw Error(report.renderer);
          report.main.push({size,theme,...data});await snap(page,`E3-main-${size}-${theme}`);
          for(let i=0;i<5;i++) {
            await page.locator('.notes-desk-row').nth(i).hover();await page.evaluate(()=>new Promise(requestAnimationFrame));
            const check=await page.locator('.notes-desk-row').nth(i).evaluate(n=>{const row=n.getBoundingClientRect(),list=n.closest('.notes-desk-list'),side=list.querySelector('.player-vinyl').getBoundingClientRect();return {row:row.toJSON(),side:side.toJSON(),arm:list.querySelector('[data-form="arm"]')?.dataset.pose,error:Math.abs((row.top+row.bottom-side.top-side.bottom)/2)}});
            report.rows.push({size,theme,i,...check,pass:check.error<=1&&check.arm==='lowered'});
          }
          await snap(page,`row-hover-${size}-${theme}`);await page.mouse.move(1,1);
        }
        await page.setViewportSize({width:1920,height:1080});await settled(env,page,'/');
        await page.locator('.notes-desk-row[href="/projects"]').click();await calm(page);report.navigation.push({theme,target:'projects',pass:new URL(page.url()).pathname==='/projects'});
        await settled(env,page,'/');await page.locator('.notes-desk-row[href="#contact"]').click();await calm(page);report.navigation.push({theme,target:'contact',pass:await page.locator('.notes[data-contact-open]').count()===1});await snap(page,`contact-${theme}`);await page.keyboard.press('Escape');await calm(page);
        await page.mouse.move(1,1);const before=await page.locator('.needle-cue .player-vinyl').boundingBox();
        const crate=await page.evaluate(()=>window.__nd.scene.anchors().objects.crate);await page.mouse.move(crate.x,crate.y);await page.waitForTimeout(100);
        const cue=await page.locator('.needle-cue').innerText(),after=await page.locator('.needle-cue .player-vinyl').boundingBox();
        report.cue.push({theme,before,after,text:cue,pass:cue.includes('CRATE · OPEN')&&JSON.stringify(before)===JSON.stringify(after)&&await page.locator('[data-device="pointer-tag"]').count()===0});await snap(page,`E4-hover-crate-V16-${theme}`);
        for(const index of [0,2]) {
          await settled(env,page,'/');await page.mouse.move(1,1);await page.keyboard.press(String(index+1));await snap(page,`band-enter-${index}-${theme}`);await calm(page);
          await page.keyboard.press('Escape');await calm(page);await page.keyboard.press('Escape');await calm(page);
          const data=await page.evaluate(mainDetails),image=await snap(page,`E10-back-main-${index}-${theme}`);report.returns.push({theme,index,cue:data.cue,band:data.band,restored:data.restored,playedAPI:data.playedAPI,scene:data.scene,pass:!data.band&&data.cue==='PICK A RECORD'&&data.restored&&data.playedAPI});
          await settled(env,page,'/');await page.mouse.move(1,1);const reference=await snap(page,`E3-same-record-${index}-${theme}`);
          await sharp({create:{width:3840,height:1080,channels:3,background:'#000000'}}).composite([{input:reference,left:0,top:0},{input:image,left:1920,top:0}]).png().toFile(path.join(out,`E3-E10-${index}-${theme}.png`));
        }
        for(const [place,route] of [['CRATE','/?view=crate'],['DECK','/?record=songofmaka'],['NOTES','/projects/songofmaka'],['SUMMARY','/summary'],['ASK','/?ask=1'],['PROJECTS','/projects'],['ABOUT','/about']]) {await settled(env,page,route);const data=await page.evaluate(inspectBand);report.bands.push({theme,place,...data,pass:data.place===place&&data.targetPass});}
        for(const [size,width,height] of sizes.slice(0,3)) {await page.setViewportSize({width,height});await settled(env,page,'/summary');const data=await page.evaluate(summaryDetails);report.summary.push({size,theme,...data,pass:data.platePass&&data.foldPass});await snap(page,`E9-summary-first-${size}-${theme}`);}
        await page.setViewportSize({width:1920,height:1080});
        for(const slug of facts.slugs) {
          await settled(env,page,`/projects/${slug}`);
          const data=await page.evaluate(()=>({own:document.querySelectorAll('[data-own]').length,facts:[...document.querySelectorAll('[data-fact]')].map(n=>n.textContent)}));report.facts.push({slug,theme,...data,bad:data.facts.filter(t=>!facts.strings.has(t)),pass:data.own===1&&data.facts.every(t=>facts.strings.has(t))});
          if(slug==='tencentgames') {await page.locator('[data-own]').scrollIntoViewIfNeeded();const element=await page.locator('[data-own]').evaluate(n=>({sleeves:n.querySelectorAll('[data-sealed-sleeve]').length,discs:[...n.querySelectorAll('[data-form="side"]')].map(n=>n.getBoundingClientRect().toJSON()).sort((a,b)=>a.left-b.left),constraint:n.querySelector('[data-fact]')?.textContent}));const overlaps=element.discs.slice(1).map((r,i)=>(element.discs[i].right-r.left)/r.width);report.tencent.push({theme,...element,overlaps,pass:element.sleeves===1&&element.discs.length===3&&overlaps.every(v=>v>=.2-.001&&v<=.35+.001)});await snap(page,`E6-tencentgames-scrolled-V16-${theme}`);}
        }
        for(const route of ['/','/projects/songofmaka','/projects','/summary','/#contact'])await focusChecks(page,route,theme,report,out);
        for(const [width,height] of [[1920,1080],[1280,900],[1024,768],[768,1024]]){await page.setViewportSize({width,height});await settled(env,page,'/summary');report.scroll.push({width,height,theme,samples:await legacy.scrollChecks(page)});}
        await page.setViewportSize({width:390,height:844});await load(env,page,'/');await calm(page);await snap(page,`phone-${theme}`);
      } finally {await page.context().close();}
      await firstPaint(env,browser,theme,report);
      const timed=await open(env,browser,'V16',theme);
      try {await watchArrival(timed);await load(env,timed,'/');await timed.waitForSelector('[data-ready="true"]');await calm(timed);report.timings.push({theme,...await readArrival(timed),scene:await timed.evaluate(()=>window.__nd.scene.info().arrive)});}finally{await timed.context().close();}
      await held(env,browser,theme,facts,report,snap);
    }
    report.legacyF2Failures=report.scroll.reduce((n,r)=>n+r.samples.filter(s=>!s.F2).length,0);
  } catch(error) {report.executionFailure=error.stack;throw error;} finally {
    delete report.env;delete report.focusKinds;await browser.close();await fs.writeFile(path.join(out,'checks.json'),JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify({out,renderer:report.renderer,executionFailure:report.executionFailure,failures:Object.fromEntries(['main','rows','bands','cue','returns','summary','facts','tencent','focus','crateInputs','exactReturns','firstPaint'].map(k=>[k,report[k].filter(r=>!r.pass).length])),legacyF2Failures:report.legacyF2Failures,errors:report.errors},null,2));
  }
}
assert.equal(sizes.length,4);
assert.equal(new Set(sizes.map(([name])=>name)).size,4);
module.exports={run,firstPaint};

/* Amendment 10 DOM checks. Existing localhost only; one line per test, failures never waived. */
const fs = require('node:fs/promises')
const path = require('node:path')
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { settle, measure, pixelBounds, firstPaint, contrast, rgb, delta } = require('./r9.cjs')
const out = path.resolve(__dirname, '../captures/r10-stage')
const sizes = [{width:1920,height:1080},{width:3440,height:1440},{width:3840,height:1080},{width:1366,height:768},{width:1280,height:720}]
const overlap = (a,b) => Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left)) * Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))
async function snap(page, name) { await page.screenshot({path:path.join(out,name+'.png')}) }
async function rings(page) {
  return page.evaluate(() => {
    const bar=document.querySelector('[data-bar]'), c=Math.min(1,innerHeight/1080,innerWidth/1500), h=bar.clientHeight/c
    const glyphs=[]
    for(const node of bar.querySelectorAll('[data-bar-word],.record-bar-return')) {
      const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT)
      while(walker.nextNode()) { const text=walker.currentNode; for(let i=0;i<text.length;i++) {
        if(!text.textContent[i].trim())continue
        const range=document.createRange();range.setStart(text,i);range.setEnd(text,i+1)
        const r=range.getBoundingClientRect();glyphs.push({left:r.left/c,right:r.right/c,top:r.top/c,bottom:r.bottom/c})
      }}
    }
    return [...bar.querySelectorAll('[data-bar-ring]')].map(n=>{
      const cx=n.cx.baseVal.value,cy=n.cy.baseVal.value,r=n.r.baseVal.value
      const lo=Math.max(0,cy+Math.sqrt(Math.max(0,r*r-(innerWidth/c-cx)**2))),hi=Math.min(h-6,cy+Math.sqrt(Math.max(0,r*r-cx*cx)))
      const angle=Math.max(0,Math.asin((hi-cy)/r)-Math.asin((lo-cy)/r)),length=r*angle,bow=r*(1-Math.cos(angle/2))
      const clearance=Math.min(...glyphs.map(g=>{const near=Math.hypot(Math.max(g.left-cx,0,cx-g.right),Math.max(g.top-cy,0,cy-g.bottom)),far=Math.max(...[g.left,g.right].flatMap(x=>[g.top,g.bottom].map(y=>Math.hypot(x-cx,y-cy))));return r<near?near-r:r>far?r-far:0}))-Number(n.getAttribute('stroke-width'))/2
      return {kind:n.dataset.barRing,length,bow,lean:Math.asin((64-cy)/r)*180/Math.PI,clearance}
    })
  })
}
async function contact(page, tag, report, main) {
  await page.clock.install();await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+100))
  await snap(page,'E8-rest-'+tag)
  await page.locator('[data-bar-band="contact"]').click()
  const frames=[]
  for(let ms=0;ms<1000;ms+=8) {
    const state=await page.evaluate(()=>({step:+document.querySelector('#contact').dataset.contactStep,head:document.querySelector('[data-bar-head]').dataset.band}))
    if(frames.at(-1)?.step!==state.step)frames.push(state)
    if(state.step===2){await snap(page,'E8-mid-'+tag);break}
    await page.clock.runFor(8)
  }
  const mid=await page.evaluate(()=>{const card=document.querySelector('#contact'),draw=card.firstElementChild;return {step:+card.dataset.contactStep,head:document.querySelector('[data-bar-head]').dataset.band,ratio:(card.getBoundingClientRect().bottom-draw.getBoundingClientRect().bottom)/draw.getBoundingClientRect().height}})
  await page.clock.runFor(100);await snap(page,'E8-open-'+tag)
  report.measures.push({tag:'CONTACT-'+tag,...await measure(page)});report.rings.push({tag:'CONTACT-'+tag,rings:await rings(page)})
  const card=await page.evaluate(()=>{
    const card=document.querySelector('#contact'),r=n=>n.getBoundingClientRect().toJSON(),box=r(card),c=Math.min(1,innerHeight/1080,innerWidth/1500)
    return {box,c,post:r(document.querySelector('[data-bar-band="contact"]')).x,bar:r(document.querySelector('[data-bar]')),links:[...card.querySelectorAll('.player-row')].map(n=>({box:r(n),word:r(n.lastElementChild)})),plinths:[...card.querySelectorAll('[data-form="plinth"]')].filter(n=>n.checkVisibility()).length,step:+card.dataset.contactStep}
  })
  const overlaps=main?['disc','platter','arm','single','lantern'].map(key=>({key,area:overlap(card.box,main.info.boxes[key])})):[]
  if(main?.header)overlaps.push({key:'name',area:overlap(card.box,main.header)})
  await page.keyboard.press('Tab');const focusIn=await page.evaluate(()=>document.querySelector('#contact').contains(document.activeElement))
  await page.keyboard.press('Escape');await page.waitForTimeout(50)
  const reverse=[];for(let i=0;i<5;i++){await page.clock.runFor(42);reverse.push(await page.evaluate(()=>({step:+document.querySelector('#contact').dataset.contactStep,head:document.querySelector('[data-bar-head]').dataset.band,open:document.querySelector('.notes').hasAttribute('data-contact-open')})))}
  await page.clock.resume();await page.waitForTimeout(250)
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('[data-bar-band="contact"]').click()
  const reduced=await page.locator('#contact').getAttribute('data-contact-step')==='4'
  await page.locator('.notes-contact-foot').click();await page.waitForTimeout(150)
  const closed=await page.locator('[data-contact-open]').count()===0
  await page.emulateMedia({reducedMotion:'no-preference'})
  report.cards.push({tag,...card,mid,frames,overlaps,focusIn,reverse,reduced,closed})
}
async function focus(page, selector, tag, report) {
  await page.evaluate(()=>document.activeElement?.blur());await page.keyboard.press('Tab')
  await page.locator(selector).first().focus();await page.waitForTimeout(80)
  const result=await page.evaluate(()=>{
    const target=document.activeElement,bar=target.closest('[data-bar]')?.querySelector('[data-bar-focus]'),marker=bar??target.closest('.notes')?.querySelector('[data-focus-marker]'),circle=marker?.querySelector('[data-focus-ink]'),r=circle?.getBoundingClientRect(),side=target.querySelector('[data-label-circle]')??target.closest('.player')?.querySelector('[data-label-circle]')
    const radii=new Set([...marker?.querySelectorAll('circle')??[]].map(n=>n.getAttribute('r')))
    return {visible:target.matches(':focus-visible'),rings:radii.size,label:!!marker?.querySelector('[data-focus-label]')||!!side||!!target.querySelector('[data-part="numeral"],.notes-tab'),whole:!!r&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}
  })
  report.focus.push({tag,...result});await snap(page,tag)
}
async function summary(page, tag, report) {
  await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return /^webgl/.test(k)?null:get.call(this,k,...args)}})
  await page.goto('http://localhost:3000/');await page.locator('.notes-summary').waitFor();await page.evaluate(()=>document.fonts.ready);await page.addStyleTag({content:'nextjs-portal{display:none!important}'});await page.waitForTimeout(500);await snap(page,'E9-first-'+tag)
  const values=await page.evaluate(()=>{
    const rect=n=>n.getBoundingClientRect().toJSON(),copy=document.querySelector('.notes-summary-copy'),note=document.querySelector('.notes-renderer-failure'),image=[...document.querySelectorAll('.notes-plate img')].find(n=>n.checkVisibility()),r=rect(image),p=rect(copy),n=rect(note),c=Math.min(1,innerHeight/1080,innerWidth/1500)
    const range=document.createRange();range.selectNodeContents(copy)
    return {x:p.x/c,measure:p.width/c,gap:(p.top-n.bottom)/c,image:r,source:image.currentSrc,copy:p,lines:[...range.getClientRects()].map(r=>({left:r.left,right:r.right,top:r.top,bottom:r.bottom})),c}
  })
  // Today's plate's light-ink contour; PROGRESS.md supplies the replacement mask after the scene turn.
  const scale=values.image.width/3840
  const desk={left:values.image.left+1813*scale,right:values.image.left+2293*scale,top:values.image.top+208*scale,bottom:values.image.top+469*scale}
  report.summaries.push({tag,...values,desk,width:(desk.right-desk.left)/values.c,right:(page.viewportSize().width-desk.right)/values.c,middle:(desk.top+desk.bottom)/2/values.c,clearance:(desk.left-values.copy.right)/values.c,mask:'today: exact light ink contour, excludes shadows'})
}
async function run({scrollChecks}) {
  assert.equal(overlap({left:0,right:2,top:0,bottom:2},{left:1,right:3,top:1,bottom:3}),1)
  await fs.mkdir(out,{recursive:true})
  const report={renderer:'',interactions:[],measures:[],pixels:[],rings:[],cards:[],focus:[],summaries:[],firstPaint:[],scroll:[],errors:[]}
  const browser=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
  try {
    for(const size of sizes)for(const theme of ['dark','light']) {
      const page=await browser.newPage({viewport:size,deviceScaleFactor:1});page.setDefaultTimeout(20000)
      page.on('pageerror',e=>report.errors.push(e.message));await page.addInitScript(t=>localStorage.setItem('nd-theme',t),theme)
      const tag=size.width+'-'+theme
      await settle(page,'/');await page.mouse.move(-100,-100)
      const main=await measure(page);report.measures.push({tag:'MAIN-'+tag,...main});report.rings.push({tag:'MAIN-'+tag,rings:await rings(page)})
      if(!report.renderer)report.renderer=await page.evaluate(()=>{const gl=document.querySelector('.needle-canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)})
      await snap(page,'MAIN-'+tag);report.pixels.push({tag,...await pixelBounds(path.join(out,'MAIN-'+tag+'.png'),main)})
      if(size.width===1920) {
        const before=JSON.stringify(main.head)
        await page.locator('[data-bar-band="about"]').hover();await page.waitForTimeout(50)
        const hover=await measure(page)
        const groove=await page.locator('[data-bar-groove="hover"]').count()
        await page.locator('[data-bar-band="weather"]').click();const held=await page.locator('[data-bar-dot="weather"]').count()
        await page.locator('[data-bar-band="weather"]').click();const released=await page.locator('[data-bar-dot="weather"]').count()
        await page.locator('[data-bar-band="day"]').click();const day=await page.evaluate(()=>document.documentElement.dataset.theme)
        await page.locator('[data-bar-band="night"]').click();const night=await page.evaluate(()=>document.documentElement.dataset.theme)
        await page.locator('[data-bar-band="'+(theme==='dark'?'night':'day')+'"]').click();await page.mouse.move(-100,-100)
        report.interactions.push({tag,pass:JSON.stringify(hover.head)===before&&groove===1&&held===1&&released===0&&day==='light'&&night==='dark'})
      }
      await contact(page,'MAIN-'+tag,report,main)
      for(const [place,url] of [['DECK','/?record='+require('./facts.cjs').readFacts().slugs[2]],['NOTES','/projects/songofmaka'],['ABOUT','/about'],['SUMMARY','/summary']]) {
        await settle(page,url);report.measures.push({tag:place+'-'+tag,...await measure(page)});report.rings.push({tag:place+'-'+tag,rings:await rings(page)})
        if(place==='DECK')await snap(page,'DECK-'+tag)
        if(place==='NOTES'&&[1920,1366].includes(size.width))await contact(page,'NOTES-'+tag,report)
      }
      if(size.width===1920) {
        await settle(page,'/');await focus(page,'[data-bar-band="about"]','EX-focus-band-'+theme,report)
        await settle(page,'/?view=crate');await focus(page,'.notes-record-index a:nth-of-type(3)','EX-focus-numeral-'+theme,report);await focus(page,'.needle-proof','EX-focus-crate-'+theme,report)
        await settle(page,'/projects/songofmaka');await focus(page,'.liner-links .notes-back-link','EX-focus-project-link-'+theme,report)
        await summary(page,tag,report)
      }
      await page.close()
    }
    for(const size of sizes.slice(0,3))for(const theme of ['dark','light'])await firstPaint(browser,size,theme,report,out)
    for(const [width,height] of [[1920,1080],[1280,900],[1024,768],[768,1024],[390,844]])for(const theme of ['dark','light']) {
      const page=await browser.newPage({viewport:{width,height}});await page.addInitScript(t=>localStorage.setItem('nd-theme',t),theme);await settle(page,'/summary')
      report.scroll.push({width,theme,samples:await scrollChecks(page)});await page.close()
    }
  } finally {await fs.writeFile(path.join(out,'checks-partial.json'),JSON.stringify(report,null,2));await browser.close()}
  return summarize(report)
}
async function summarize(report) {
  const large=report.measures.filter(m=>m.width>=1920&&!/^E[12]/.test(m.tag)),base=large.find(m=>m.tag==='MAIN-1920-dark')
  const drift=Math.max(...large.flatMap(m=>Object.keys(base.words).filter(k=>k!=='place'&&m.words[k]).map(k=>delta(base.words[k],m.words[k]))))
  const residual=Math.max(...report.pixels.map(p=>p.ringResidual)),offToken=report.pixels.reduce((s,p)=>s+p.nonTokenInterior,0)
  const footMiss=large.reduce((s,m)=>s+m.rings.filter(r=>r.cx+Math.sqrt(Math.max(0,r.r**2-(m.bar.height/m.c-12-r.cy)**2))<0).length,0)
  const target=Math.min(...large.flatMap(m=>m.targets.flatMap(t=>[t.width,t.height]))),targetOverlaps=large.reduce((s,m)=>s+m.overlaps.length,0),tiles=large.reduce((s,m)=>s+m.badTiles,0)
  const widePixels=report.pixels.filter(p=>parseInt(p.tag,10)>=1920)
  const loud=Math.max(...widePixels.map(p=>p.loudShare)),small=Math.max(...widePixels.map(p=>p.smallLoudShare)),accent=Math.max(...widePixels.map(p=>p.accentShare)),component=Math.max(...widePixels.map(p=>p.largest))
  const rr=report.rings.flatMap(m=>m.rings),length=Math.min(...rr.map(r=>r.length)),clearance=Math.min(...rr.map(r=>r.clearance)),bow=Math.min(...report.rings.flatMap(m=>m.rings.slice(0,2).map(r=>r.bow)))
  const ringFailures=report.rings.filter(m=>m.rings.some((r,i)=>r.length<138||r.lean>=8&&r.lean<=22||r.clearance<8||i<2&&r.bow<5||i>0&&r.lean>m.rings[i-1].lean)).length
  const cardFailures=report.cards.filter(c=>c.box.left<0||c.box.right>sizes.find(s=>s.width===+c.tag.split('-')[1]).width||c.box.bottom>sizes.find(s=>s.width===+c.tag.split('-')[1]).height-64*c.c||c.box.width>760*c.c+.1||c.c===1&&c.box.height>312.1||c.plinths!==1||c.links.length!==5||c.links.some(l=>l.box.width<44||l.box.height<44||l.word.right>l.box.right+.1)||c.overlaps.some(o=>o.area>0))
  const motionFailures=report.cards.filter(c=>c.mid.step!==2||c.mid.head!=='contact'||Math.abs(c.mid.ratio-.5)>.01||!c.reduced||!c.closed||!c.focusIn||c.reverse.slice(0,3).some(f=>f.head!=='contact'))
  const summaryFailures=report.summaries.filter(s=>Math.abs(s.x-120)>1||s.measure<520||s.measure>600||s.gap>96||s.width<1000||s.right<96||s.right>160||s.clearance<64||Math.abs(s.middle-560)>40)
  report.tests=[
    [1,drift<=1&&large.every(m=>m.count===1&&m.placeCount===1&&m.headCount===1),`${large.length} screens; word drift ${drift.toFixed(3)}px`],
    [2,!footMiss&&!offToken&&residual<=.75,`09 kept fail: ${footMiss} rings exit left before foot; ${offToken} off-token raster-proxy pixels; residual ${residual.toFixed(3)}c`],
    [3,!motionFailures.length&&report.interactions.every(i=>i.pass),`${report.cards.length} contact operations; four-step/half/reverse/reduced/focus/close failures ${motionFailures.length}; hover/weather/theme failures ${report.interactions.filter(i=>!i.pass).length}`],
    [4,target>=43.99&&!targetOverlaps&&!tiles&&large.every(m=>contrast(rgb(m.tokens.letter),rgb(m.tokens.bed))>=4.5),`09 targets min ${target.toFixed(2)}px; overlaps ${targetOverlaps}; T17 misses ${tiles}`],
    [5,loud<=.21&&small<=.05&&accent<=.03&&component<=700,`loud ${(100*loud).toFixed(3)}%/21; chrome ${(100*small).toFixed(3)}%/5; accent ${(100*accent).toFixed(3)}%/3; component ${component}/700`],
    [6,!ringFailures,`ring length min ${length.toFixed(2)}c; first-two bow min ${bow.toFixed(2)}c; glyph-box clearance min ${clearance.toFixed(2)}c; failing screens ${ringFailures}`],
    [7,report.focus.every(f=>f.visible&&f.rings>=2&&f.label&&f.whole),`${report.focus.length} keyboard focus profiles; failures ${report.focus.filter(f=>!f.visible||f.rings<2||!f.label||!f.whole).length}`],
    [8,!cardFailures.length,`${report.cards.length} card rects; fit/targets/plinth/object-overlap failures ${cardFailures.length}; max MAIN object overlap ${Math.max(...report.cards.flatMap(c=>c.overlaps.map(o=>o.area))).toFixed(2)}px²`],
    [9,!summaryFailures.length&&report.summaries.every(s=>!s.mask.startsWith('today')), 'Full desk/shadow mask unverified; contour proxy — '+report.summaries.map(s=>`${s.tag}: x ${s.x}, measure ${s.measure}, note gap ${s.gap.toFixed(1)}, desk ${s.width.toFixed(1)}, right ${s.right.toFixed(1)}, mid ${s.middle.toFixed(1)}, clearance ${s.clearance.toFixed(1)}c`).join('; ')],
    [10,report.firstPaint.every(p=>p.lettering<=1&&p.changedShare===0)&&report.scroll.every(s=>s.samples.every(x=>x.F2)),`kept fails: first-paint max ${(100*Math.max(...report.firstPaint.map(p=>p.changedShare))).toFixed(3)}% pixels; legacy scroll-F2 ${report.scroll.flatMap(s=>s.samples).filter(s=>!s.F2).length}/${report.scroll.flatMap(s=>s.samples).length} fail (prior 70)`]
  ]
  const lines=report.tests.map(([id,pass,text])=>`Test ${id} ${pass?'PASS':'FAIL'} — ${text}`)
  lines.push(`Renderer — ${report.renderer}`,`Browser errors — ${report.errors.length}`)
  await fs.writeFile(path.join(out,'checks.json'),JSON.stringify(report,null,2)+'\n');await fs.writeFile(path.join(out,'checks.txt'),lines.join('\n')+'\n');lines.forEach(s=>console.log(s))
}
module.exports={run,summarize}

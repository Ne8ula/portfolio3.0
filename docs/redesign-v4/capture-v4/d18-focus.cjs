const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { launch, open, sharp, SOFTWARE } = require('./lib.cjs')

const base = 'http://localhost:3000'
const captures = path.resolve(__dirname, '../captures')
const lock = path.join(captures, '.gpu-lock')
const dir = path.join(captures, 'd18-focus')
const stage = shot => '[data-nd-stage][data-ready="true"][data-busy="false"][data-shot="'+shot+'"]'
async function arrivalProof(browser,out) {
  const run={base,out,errors:[]}, results=[]
  for(const [theme,reduced] of [['light',false],['dark',false],['light',true]]) {
    const page=await open(run,browser,'V16',theme)
    try {
      if(reduced) await page.emulateMedia({reducedMotion:'reduce'})
      await page.addInitScript(()=>{
        window.arrivalTrace={ready:null, samples:[]}
        const trace=window.arrivalTrace
        function observe() {
          if(trace.ready===null && document.querySelector('[data-nd-stage]')?.dataset.ready==='true') trace.ready=performance.now()
        }
        new MutationObserver(observe).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-ready']})
        function sample() {
          observe()
          const block=document.querySelector('.needle-name .notes-name-block')
          if(block) trace.samples.push({time:performance.now(),opacity:Number(getComputedStyle(block).opacity),phase:block.dataset.nameIntro,busy:block.closest('[data-nd-stage]').dataset.busy})
          if(trace.ready===null || performance.now()-trace.ready<4500) requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
      })
      await page.goto(base,{waitUntil:'commit'})
      await page.waitForFunction(()=>window.arrivalTrace?.ready!==null && window.arrivalTrace?.ready!==undefined)
      const prefix=(reduced?'reduced':'first')+'-'+theme
      const timings=[]
      for(const target of (reduced?[150]:[170,1050,2450,3450])) {
        await page.waitForFunction(target=>performance.now()-window.arrivalTrace.ready>=target,target)
        const elapsed=()=>page.evaluate(()=>performance.now()-window.arrivalTrace.ready)
        const start=await elapsed()
        await page.screenshot({path:path.join(out,prefix+'-'+target+'.png')})
        timings.push({target,start,end:await elapsed()})
      }
      const trace=await page.evaluate(()=>window.arrivalTrace)
      const sinceReady=trace.samples.map(s=>({...s,time:s.time-trace.ready}))
      const firstVisible=sinceReady.find(s=>s.time>=0 && s.opacity>.01)
      const renderer=await page.locator('.needle-canvas').evaluate(canvas=>{const gl=canvas.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})
      assert(renderer && !SOFTWARE.test(renderer))
      results.push({prefix,timings,renderer,firstVisible,samples:sinceReady})
      fs.writeFileSync(path.join(out,'arrival.json'),JSON.stringify({results,errors:run.errors},null,2))
      if(reduced) assert(sinceReady.every(s=>s.opacity===1),'Reduced motion should present the complete name immediately')
      else {
        assert(sinceReady.filter(s=>s.time<1200).every(s=>s.opacity===0),'First beat should belong to the desk')
        assert(firstVisible && firstVisible.busy==='false','Name should appear once the opening settles')
        assert.equal(sinceReady.at(-1).opacity,1)
      }
      if(theme==='light' && !reduced) {
        const crate=await page.evaluate(()=>window.__nd.scene.anchors().objects.crate)
        await page.mouse.click(crate.x,crate.y)
        await page.locator(stage('CRATE')).waitFor()
        await page.locator('[data-bar-band="desk"]').click()
        await page.locator(stage('MAIN')).waitFor()
        const back=await page.locator('.needle-name .notes-name-block').evaluate(n=>({phase:n.dataset.nameIntro,opacity:getComputedStyle(n).opacity}))
        assert.deepEqual(back,{phase:'skip',opacity:'1'})
        results.push({deskReturn:back})
        await page.screenshot({path:path.join(out,'returned-desk-light.png')})
        await page.goto(base+'/summary')
        const summaryOpacity=await page.locator('.notes-name-block').evaluate(n=>getComputedStyle(n).opacity)
        assert.equal(summaryOpacity,'1')
        results.push({summaryOpacity})
      }
    } finally {await page.context().close()}
  }
  fs.writeFileSync(path.join(out,'arrival.json'),JSON.stringify({results,errors:run.errors},null,2))
  await require('../captures/r36-stage/name.cjs')(run,browser)
  const checks=fs.readFileSync(path.join(out,'name-checks.txt'),'utf8').trim().split(/\r?\n/)
  assert.equal(checks.length,80)
  assert(checks.every(line=>line.startsWith('PASS')))
}
async function main() {
  fs.mkdirSync(dir, { recursive: true })
  fs.mkdirSync(lock)
  let browser
  try {
    const out = fs.mkdtempSync(path.join(dir,'run-'))
    const run = { base, errors: [] }
    const result = { out, observations: [], paths: [], errors: run.errors }
    const save = () => fs.writeFileSync(path.join(out,'evidence.json'),JSON.stringify(result,null,2))
    async function frame(page,label) {
      const image = await page.screenshot({ path:path.join(out,label+'.png') })
      const measurement = await page.evaluate(() => {
        const rect = n => n ? n.getBoundingClientRect().toJSON() : null
        return {url:location.href,theme:document.documentElement.dataset.theme, fontLoaded:[...document.fonts].some(f=>f.family.includes('autarchist') && f.status==='loaded'), time:performance.now(),
          arrival:window.arrivalSamples?.slice(-1)[0], busy:document.querySelector('[data-nd-stage]')?.dataset.busy, name:rect(document.querySelector('.notes-name-block')), card:rect(document.querySelector('[data-contact-card]')),
          keys:[...document.querySelectorAll('[data-control],[data-eject]')].map(rect),
          contact:window.__nd?.scene?.info()?.contact, objects:window.__nd?.scene?.objects(), viewport:[innerWidth,innerHeight]}
      })
      result.observations.push({label,...measurement})
      if (label.startsWith('main-') && measurement.objects) {
        const box=measurement.objects.find(o=>o.name==='gourd')?.box
        if (box) {
          const left=Math.max(0,Math.floor(box.left-80)), top=Math.max(0,Math.floor(box.top-40))
          const width=Math.min(measurement.viewport[0]-left,Math.ceil(box.right+90)-left)
          const height=Math.min(measurement.viewport[1]-top,Math.ceil(box.bottom+60)-top)
          if(width>0 && height>0) await sharp(image).extract({left,top,width,height}).toFile(path.join(out,label+'-gourd.png'))
        }
      }
      save()
    }
    browser=await launch()
    if(process.argv.includes('--arrival-only')) {await arrivalProof(browser,out);console.log(out);return}
    for(const theme of ['dark','light']) {
      const page=await open(run,browser,'V16',theme)
      page.setDefaultTimeout(90000)
      try {
        await page.addInitScript(()=>{
          window.arrivalSamples=[]
          function sample(time) {
            const name=document.querySelector('.notes-name-block')
            const stage=document.querySelector('[data-nd-stage]')
            if(name && stage?.dataset.ready==='true') {
              const animations=name.getAnimations({subtree:true})
              const box=name.getBoundingClientRect()
              window.arrivalSamples.push({time,area:box.width*box.height/(innerWidth*innerHeight),
                moving:animations.map(a=>a.effect?.target?.getAttribute('class'))})
              if(time-window.arrivalSamples[0].time>=1600)return
            }
            requestAnimationFrame(sample)
          }
          requestAnimationFrame(sample)
        })
        await page.goto(base,{waitUntil:'commit'})
        await page.locator('[data-nd-stage][data-ready="true"]').waitFor()
        for(const i of [1,2,3]) {
          await frame(page,'arrival-'+theme+'-'+i)
          await page.waitForTimeout(250)
        }
        await page.locator(stage('MAIN')).waitFor()
        result['arrival-'+theme]=await page.evaluate(()=>window.arrivalSamples);save()
        result.renderer=await page.evaluate(()=>{
          const gl=document.querySelector('.needle-canvas canvas,canvas.needle-canvas')?.getContext('webgl2') || [...document.querySelectorAll('canvas')].map(n=>n.getContext('webgl2')).find(Boolean)
          return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
        })
        assert(result.renderer && !SOFTWARE.test(result.renderer),result.renderer)
        for(const [label,width,height] of [['V16',1920,1080],['V21',3440,1440],['V32',3840,1080]]) {
          await page.setViewportSize({width,height})
          await page.evaluate(()=>window.__nd.scene.setWeather('clear',{instant:true}))
          await page.waitForTimeout(1100)
          await frame(page,'main-'+label+'-'+theme)
          const crate=await page.evaluate(()=>window.__nd.scene.anchors().objects.crate)
          await page.mouse.click(crate.x,crate.y)
          await page.locator(stage('CRATE')).waitFor()
          await frame(page,'crate-'+label+'-'+theme)
          await page.locator('[data-bar-band="desk"]').click()
          await page.locator(stage('MAIN')).waitFor()
          await page.locator('[href="#contact"]').first().click()
          await page.locator('[data-contact-card][data-ready="true"]').waitFor()
          await page.waitForTimeout(450)
          await frame(page,'contact-'+label+'-'+theme)
          await page.locator('[data-eject]').click()
          await page.locator(stage('MAIN')).waitFor()
        }
        if(theme==='dark') {
          await page.locator('[data-bar-band="projects"]').click()
          await page.waitForURL('**/projects')
          const row=page.locator('.notes-record-row').nth(1)
          const href=await row.getAttribute('href')
          await row.click()
          await page.locator('[data-sleeve-insert][data-home="true"]').waitFor()
          const slug=new URL(page.url()).searchParams.get('record')
          assert.equal(href,'/projects/'+slug)
          await frame(page,'list-opened-sleeve')
          await page.locator('[data-bar-band="desk"]').click()
          await page.locator(stage('MAIN')).waitFor()
          assert.equal(new URL(page.url()).search,'')
          result.paths.push({href,slug,returned:page.url()})
          await page.emulateMedia({reducedMotion:'reduce'})
          await page.goto(base+'/projects')
          await page.locator('.notes-record-row').nth(1).click()
          await page.waitForURL(base+href)
          result.paths.push({plain:page.url(),heading:await page.locator('h1').first().innerText()})
          await frame(page,'plain-project')
        }
      } finally {save();await page.context().close()}
    }
    // Keep each full capture available and group identical views for comparison.
    for(const view of ['main','crate','contact','arrival']) {
      const tiles=[]
      for(const [row,theme] of ['dark','light'].entries()) {
        for(const [col,key] of (view==='arrival'?[1,2,3]:['V16','V21','V32']).entries()) {
          const label=view==='arrival'?[view,theme,key]:[view,key,theme]
          const input=await sharp(path.join(out,label.join('-')+'.png')).resize(480,270,{fit:'contain',background:'#282828'}).png().toBuffer()
          tiles.push({input,left:480*col,top:270*row})
        }
      }
      await sharp({create:{width:1440,height:540,channels:3,background:'#282828'}}).composite(tiles).png().toFile(path.join(out,view+'-comparison.png'))
    }
    console.log(out)
  } finally {try{await browser?.close()}finally{fs.rmdirSync(lock)}}
}
main().catch(error=>{console.error(error);process.exitCode=1})







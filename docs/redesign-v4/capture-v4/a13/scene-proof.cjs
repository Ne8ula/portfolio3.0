// Raw scene measurements. Visitor controls and public routes are exercised by the matrix.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const { execFileSync } = require('node:child_process')
const { open, launch, SIZES, SOFTWARE, sharp, root } = require('../lib.cjs')
require('tsx/cjs')
const { makeCatalogue } = require('../../../../tests/unit/fixtures/seventh-project.ts')
const { numeralAt } = require('../../../../lib/projects/record-number.ts')
const { fanPlace, packedStepScale } = require('../../../../components/feed/scene/record-layout.ts')
const name = process.argv[2], base = process.argv[3] || 'http://localhost:3000'
assert.match(name || '', /^[a-z0-9][a-z0-9-]*$/i)
assert.ok(['localhost','127.0.0.1','[::1]'].includes(new URL(base).hostname))
const out = path.resolve(__dirname,'../../captures/a13',name)
const gpu = path.resolve(__dirname,'../../captures/.gpu-lock')
const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim()
const sha = b => createHash('sha256').update(b).digest('hex')
const source = ['components/feed/scene','components/feed/contract.ts','components/notes','app/v4-scene','lib/projects','tests/unit/fixtures','docs/redesign-v4/capture-v4/a13/scene-proof.cjs']
const files = git('ls-files','--cached','--others','--exclude-standard','--',...source).split(/\r?\n/).sort()
const snapshot = sha(JSON.stringify(files.map(f=>[f,sha(fs.readFileSync(path.join(root,f)))])))
const report = {checkout:git('rev-parse','HEAD'),snapshot,base,geometry:[],timing:[],failures:[],completed:{}}
const save = () => fs.writeFileSync(path.join(out,'scene.json'),JSON.stringify(report,null,2)+'\n')
const check = (condition,id) => { if (!condition) report.failures.push(id) }

async function read(page) {
  return page.evaluate(()=>{
    const scene=window.__feedScene.scene, info=scene.info()
    return {renderer:info.renderer,front:scene.crateFront(),sleeves:info.sleeves}
  })
}
async function start(browser,n,reduced) {
  const p=await open({errors:[]},browser,'V16','dark')
  try {
    await p.addInitScript(records=>{window.__ndCatalogue=records},makeCatalogue(n,'last'))
    await p.goto(base+'/v4-scene?shot=CRATE&front=0&weather=clear&fx=0&rm='+(reduced?1:0),{waitUntil:'domcontentloaded'})
    await p.waitForFunction(()=>window.__feedScene?.ready,null,{timeout:90000})
    const state=await read(p)
    assert.equal(state.sleeves.length,n)
    assert.ok(state.renderer && !SOFTWARE.test(String(state.renderer)),String(state.renderer))
    report.renderer=state.renderer
    return p
  } catch(e) {await p.context().close(); throw e}
}
async function geometry(browser,n){
  const page=await start(browser,n,true)
  try {
    for (const [size,wh] of Object.entries({V16:SIZES.V16,V21:SIZES.V21,V32:SIZES.V32,'1366':[1366,768]})) {
      const [width,height]=wh
      await page.setViewportSize({width,height})
      await page.waitForFunction(w=>window.__feedScene.scene.info().canvas.w===w,width)
      const state=await read(page)
      const u=Math.min(width/1500,height/1080)
      const bar=144*u // height of the visitor's .record-bar (the index is closed in CRATE).
      const caps=await page.evaluate(labels=>{
        const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d')
        const han=getComputedStyle(document.querySelector('canvas')).getPropertyValue('--font-han')
        ctx.textBaseline='middle'
        return labels.map((text,i)=>{
          ctx.font=i<9?'900 100px '+han:'500 80px monospace'
          const m=ctx.measureText(text)
          return (labels.length>6?.056:.072)+m.actualBoundingBoxDescent/1000
        })
      },Array.from({length:n},(_,i)=>numeralAt(i)))
      const rows=state.sleeves.map((s,index)=>({...s,index})).sort((a,b)=>a.slot-b.slot)
      const exposed=rows.slice(1,6).map((s,i)=>({
        index:s.index, sliver:s.right.x-rows[i].right.x,
        glyphClearance:rows[i].right.y-(s.right.y+(s.bottomRight.y-s.right.y)*caps[s.index]),
      }))
      const backClearance=(Math.min(...rows.flatMap(s=>[s.left.y,s.right.y,s.backLeft.y,s.backRight.y]))-bar)/u
      const packed=rows.filter(s=>s.packed).length
      const file='crate-'+n+'-'+size+'.png'
      await page.screenshot({path:path.join(out,file)})
      const id=n+' '+size
      // At six, preserve the measured original face (some Noto numerals extend under the next sleeve).
      check(exposed.length===5 && exposed.every(v=>v.sliver>0 && (n===6 || v.glyphClearance>=0)),id+' stepped strips')
      check(packed===n-6,id+' packed count')
      check(backClearance>=24,id+' bar clearance')
      report.geometry.push({n,size,file,sha256:sha(fs.readFileSync(path.join(out,file))),backClearance,packed,exposed,front:state.front})
      save()
    }
    await page.setViewportSize({width:1920,height:1080})
    await page.waitForFunction(()=>window.__feedScene.scene.info().canvas.w===1920)
    // Let resize, texture preparation and the compositor present the settled V16 frame.
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    await page.evaluate(()=>document.fonts.ready)
    const first=await read(page)
    const before=await page.screenshot()
    for(let i=1;i<=n;i++) await page.evaluate(k=>window.__feedScene.scene.setHighlight(k),i%n)
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    const last=await read(page)
    const after=await page.screenshot()
    const raw=async bytes=>sharp(bytes).ensureAlpha().raw().toBuffer()
    const [a,b]=await Promise.all([raw(before),raw(after)])
    let overTolerance=0,maxDelta=0
    for(let i=0;i<a.length;i+=4){
      const delta=Math.max(...[0,1,2].map(c=>Math.abs(a[i+c]-b[i+c])))
      if(delta>2) overTolerance++
      maxDelta=Math.max(maxDelta,delta)
    }
    check(JSON.stringify(first)===JSON.stringify(last),'complete ring poses '+n)
    check(!overTolerance,'complete ring pixels '+n)
    report.geometry.push({n,cycle:true,overTolerance,maxDelta,exactPoses:JSON.stringify(first)===JSON.stringify(last)})
    if(overTolerance){fs.writeFileSync(path.join(out,'cycle-'+n+'-before.png'),before);fs.writeFileSync(path.join(out,'cycle-'+n+'-after.png'),after)}
    save()
  } finally {await page.context().close()}
}

async function timing(browser,n) {
  const p=await start(browser,n,false)
  try {
    await p.clock.install()
    await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now())+1000))
    const moves=[...Array.from({length:n},(_,i)=>(i+1)%n),Math.floor(n/2),n-1,0]
    const timings=[]
    for(const to of moves){
      await p.evaluate(to=>window.__feedScene.scene.setHighlight(to),to)
      let elapsed=0
      for(const ms of [448,16,16,16,16,16,16,16,16,16,16,16]) {
        await p.clock.fastForward(ms);elapsed+=ms
        const pose=await read(p)
        if(pose.front===to && pose.sleeves.every((s,i)=>{
          const slot=(i-to+n)%n, expected=fanPlace(slot,n,'a',packedStepScale(n,315))
          return Math.abs(s.slot-slot)<.00001 && Math.abs(s.lift-expected.lift)<.00001 && Math.abs(s.x-expected.x)<.00001
        }))break
      }
      check(elapsed<=600,'jump duration '+n+' to '+to)
      timings.push({to,elapsed})
    }
    const longest=Math.max(...timings.slice(0,n).map(t=>t.elapsed))
    const baseline=report.timing.find(row=>row.n===6)?.longest
    if(baseline!==undefined)check(longest<=baseline,'longest browse '+n)
    report.timing.push({n,longest,timings});save()
  } finally {await p.context().close()}
}
async function main(){
  fs.mkdirSync(out,{recursive:true})
  const prior=path.join(out,'scene.json')
  if(fs.existsSync(prior)){
    const old=JSON.parse(fs.readFileSync(prior))
    assert.equal(old.checkout,report.checkout);assert.equal(old.snapshot,snapshot)
    for(const key of Object.keys(old.completed ?? {})){
      const n=Number(key), rows=old.geometry.filter(row=>row.n===n)
      for (const row of rows.filter(row=>row.file)) assert.equal(sha(fs.readFileSync(path.join(out,row.file))),row.sha256)
      report.geometry.push(...rows)
      report.timing.push(...old.timing.filter(row=>row.n===n))
      report.completed[n]=true
    }
    report.renderer=old.renderer
  }
  fs.mkdirSync(gpu)
  let browser
  try {
    browser=await launch()
    for(const n of [6,7,9,12]) {
      if(report.completed[n])continue
      const fails=report.failures.length
      await geometry(browser,n)
      await timing(browser,n)
      if(report.failures.length===fails)report.completed[n]=true
      save();console.log(n,report.failures)
    }
    if(report.failures.length)process.exitCode=1
  } finally {try {await browser?.close()}finally{fs.rmdirSync(gpu);save()}}
}
main().catch(e=>{console.error(e);process.exitCode=1})

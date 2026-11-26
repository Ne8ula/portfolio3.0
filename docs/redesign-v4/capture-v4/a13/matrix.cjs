// One local command for the A13 before/after comparison and injected visitor cases.
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { open, launch, healthy, SIZES, SOFTWARE, root, sharp } = require('../lib.cjs')
const { readFacts } = require('../facts.cjs')
require('tsx/cjs')
const { makeCatalogue, fixtureSlug } = require('../../../../tests/unit/fixtures/seventh-project.ts')
const { runFlows } = require('./visitor.cjs')
const { writePanels } = require('./panels.cjs')
const { compareDefault } = require('./cover-proof.cjs')

const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim()
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const checkout = git('rev-parse','HEAD')
const label = process.argv[2] || 'candidate-'+checkout.slice(0,12)
assert.match(label,/^[a-z0-9][a-z0-9-]*$/i)
const focus=process.argv.slice(3).flatMap(arg=>{
  assert.match(arg,/^--only=[a-z0-9,-]+$/i)
  return arg.slice(7).split(',')
})
const base = 'http://localhost:3000'
const evidence = path.resolve(__dirname,'../../captures/a13')
const out = path.join(evidence,label)
const lock = path.resolve(evidence,'../.gpu-lock')
const manifest = path.join(out,'matrix.json')
const sizes = {...SIZES, compact:[1366,768]}
const files = ['matrix.cjs','visitor.cjs','panels.cjs','cover-proof.cjs','scene-proof.cjs','capture-six.cjs','compare-six.cjs']
const scriptHash = sha(Buffer.concat(files.map(f=>fs.readFileSync(path.join(__dirname,f)))))
const clean = () => {
  assert.equal(git('rev-parse','HEAD'),checkout)
  assert.equal(git('status','--porcelain','--','app','components','lib','public','content','tests/unit'),'', 'Checkpoint product and fixture before capturing')
}
const report = {checkout,scriptHash,base,command:'node docs/redesign-v4/capture-v4/a13/matrix.cjs '+label,cases:{},complete:false}
const save = () => {fs.writeFileSync(manifest+'.tmp',JSON.stringify(report,null,2)+'\n');fs.renameSync(manifest+'.tmp',manifest)}
function valid(row) {
  if(!row?.pass) return false
  const intact=(dir,rows)=>rows.every(({file,sha256})=>fs.existsSync(path.join(dir,file)) && sha(fs.readFileSync(path.join(dir,file)))===sha256)
  if(row.candidate) {
    const source=path.join(evidence,row.candidate)
    const six=JSON.parse(fs.readFileSync(path.join(source,'six.json')))
    if(six.checkout!==checkout || !six.complete || !intact(source,Object.values(six.images).map(r=>({file:r.path,sha256:r.sha256}))))return false
  }
  if(row.directory && !intact(path.join(evidence,row.directory),row.result.geometry.filter(r=>r.file))) return false
  return intact(out,row.images)
}
async function main() {
  clean()
  fs.mkdirSync(out,{recursive:true})
  if (fs.existsSync(manifest)) {
    const prev=JSON.parse(fs.readFileSync(manifest,'utf8'))
    for(const k of ['checkout','scriptHash','base']) assert.equal(prev[k],report[k],k+' changed; choose a new output name')
    report.cases=prev.cases
  }
  const runCase=async(id,params,action)=>{
    if(focus.length && !focus.some(prefix=>id.startsWith(prefix))) return
    if(valid(report.cases[id])) return
    const row={...params,pass:false,images:[]}
    report.cases[id]=row
    const picture=async(stem,source,opts={})=>{
      const bytes=Buffer.isBuffer(source)?source:await source.screenshot(opts)
      const file=stem+'.png'
      fs.writeFileSync(path.join(out,file),bytes)
      row.images.push({file,sha256:sha(bytes)})
    }
    try {row.result=await action(picture);row.pass=true}
    catch(error){row.error=String(error.stack || error);row.diagnostics=error.diagnostics; console.error(id, String(error.message).slice(0,420))}
    save()
    console.log(row.pass?'PASS':'FAIL',id)
  }
  const sixDir=label+'-six'
  await runCase('six-regression',{baseline:'295a96e-baseline',candidate:sixDir},async()=>{
    for(const [script,...args] of [['capture-six.cjs',sixDir],['compare-six.cjs','295a96e-baseline',sixDir]]) {
      execFileSync(process.execPath,[path.join(__dirname,script),...args],{cwd:root,stdio:'inherit'})
    }
    return JSON.parse(fs.readFileSync(path.join(evidence,sixDir,'vs-295a96e-baseline.json')))
  })
  await runCase('fan-geometry-and-timing',{directory:label+'-scene'},async()=>{
    execFileSync(process.execPath,[path.join(__dirname,'scene-proof.cjs'),label+'-scene',base],{cwd:root,stdio:'inherit'})
    const raw=JSON.parse(fs.readFileSync(path.join(evidence,label+'-scene','scene.json')))
    assert.equal(raw.checkout,checkout)
    assert.deepEqual(raw.failures,[])
    return {geometry:raw.geometry,timing:raw.timing,renderer:raw.renderer}
  })
  fs.mkdirSync(lock)
  let browser
  try {
    browser=await launch()
    report.browser=browser.version()
    async function visit({count=7,position='last',cover='generated',size='V16',theme='dark',params={},reduced=true},fn) {
      const catalogue=makeCatalogue(count,position,cover)
      const page=await open({errors:[]},browser,'V16',theme)
      try {
        page.setDefaultTimeout(18000)
        await page.setViewportSize({width:sizes[size][0],height:sizes[size][1]})
        await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
        await page.addInitScript(records=>{window.__ndCatalogue=records},catalogue)
        const query=new URLSearchParams({theme,...params})
        await page.goto(base+'/v4-scene?'+query,{waitUntil:'domcontentloaded'})
        const value=await fn(page,catalogue)
        await healthy(page)
        return value
      } catch(error) {
        const state=await page.evaluate(()=>({
          url:location.pathname+location.search,shot:document.querySelector('[data-nd-stage]')?.dataset.shot,
          history:history.state?.nd?.state,ready:document.querySelector('[data-nd-stage]')?.dataset.ready,
          front:window.__nd?.scene?.crateFront(),busy:window.__nd?.scene?.busy(),focus:document.activeElement?.outerHTML.slice(0,160),
          deal:sessionStorage.getItem('a13-deal'),rows:document.querySelectorAll('.notes-listing .notes-record-row').length,
        })).catch(()=>null)
        error.diagnostics={...error.diagnostics,page:state,pageErrors:page.nd.errors}
        throw error
      } finally {await page.context().close()}
    }
    const slugs=readFacts().slugs
    const canvas = async (page,painter,size)=>{
      const node=page.locator('canvas[data-painter="'+painter+'"]')
      await node.waitFor({state:'attached'})
      await page.waitForFunction(({painter,size})=>{
        const c=document.querySelector('canvas[data-painter="'+painter+'"]')
        return c?.width===size && c.dataset.painted==='true'
      },{painter,size})
      return Buffer.from(await node.evaluate(el=>el.toDataURL().split(',')[1]),'base64')
    }
    for(const cover of ['generated','image']) for(const theme of ['dark','light']) for(const px of [1024,96]){
      const id='cover-'+cover+'-'+theme+'-'+px
      await runCase(id,{cover,theme,px},picture=>visit({cover,theme,params:{cover:fixtureSlug,size:px}},async page=>{
        const dom=await canvas(page,'dom',px), scene=await canvas(page,'scene',px)
        await picture(id+'-dom',dom)
        await picture(id+'-scene',scene)
        return compareDefault({dom,scene,size:px,cover,theme})
      }))
    }
    for(const [slug,choice,px] of [
      ...[...slugs,fixtureSlug].flatMap(slug=>[96,256].map(px=>[slug,'a',px])),
      ...['a','p1b','p1c','p2b'].flatMap(choice=>[256,512].map(px=>[fixtureSlug,choice,px])),
    ]) {
      const id=['row',slug,choice,px].join('-')
      await runCase(id,{slug,choice,px},picture=>visit({params:{cover:slug,choice,size:px}},async page=>{
        await picture(id,await canvas(page,'dom',px))
      }))
    }
    for(const [count,size,choice] of [
      ...[7,8,9,12].map(n=>[n,'V16','a']),[7,'compact','a'],[9,'compact','a'],
      ...[7,9].flatMap(n=>['V16','compact'].map(sz=>[n,sz,'p6b'])),[12,'V16','p5b'],
    ]) {
      const id='projects-'+[count,size,choice].join('-')
      await runCase(id,{count,size,choice},picture=>visit({count,size,params:{sheet:'projects',choice}},async(page,records)=>{
        await page.waitForFunction(n=>document.querySelectorAll('.notes-record-row [data-painted="true"]').length===n,count)
        await page.evaluate(()=>document.fonts.ready)
        if(choice==='p5b') await page.locator('.notes-record-row .notes-tab').evaluateAll(nodes=>{
          const alternatives=['拾','拾壹','拾贰']
          nodes.slice(9).forEach((node,i)=>{
            node.textContent=alternatives[i]
            node.className=nodes[8].className
            node.removeAttribute('style')
            node.removeAttribute('data-figures')
            // This picture-only alternative sets the two-character numerals across one tab.
            if(alternatives[i].length>1) node.style.width='calc(1.75 * var(--tab-side))'
            node.style.whiteSpace='nowrap'
            const text=document.createRange()
            text.selectNodeContents(node)
            const glyph=text.getBoundingClientRect(),tab=node.getBoundingClientRect()
            if(glyph.left<tab.left-1 || glyph.right>tab.right+1 || glyph.bottom>tab.bottom+1)
              throw Error('Clipped alternative numeral '+alternatives[i])
          })
        })
        const view=await page.evaluate(()=>({
          rows:[...document.querySelectorAll('.notes-record-row')].map(n=>{
            const r=n.getBoundingClientRect()
            return {slug:n.querySelector('[data-cover]').dataset.cover,top:r.top,bottom:r.bottom,
              right:r.right,left:r.left,tab:n.querySelector('.notes-tab').textContent}
          }),quiet:document.querySelectorAll('.notes-unpressed > div').length,height:innerHeight
        }))
        await picture(id,page,{fullPage:true})
        assert.deepEqual(view.rows.map(r=>r.slug),records.map(r=>r.slug))
        assert.equal(view.quiet,Math.max(0,9-count))
        const lines=new Set(view.rows.map(r=>Math.round(r.top)))
        assert.equal(lines.size,count>9||choice==='p6b'?2:1,JSON.stringify(view))
        if(lines.size===1) assert.ok(view.rows.every(r=>r.bottom<=view.height+1),'a column falls below the fold')
        return view
      }))
    }
    for(const [slug,choice] of [[fixtureSlug,'a'],[fixtureSlug,'p3b'],[fixtureSlug,'p3c'],['shanghainoir','a'],['procgendungeon','a']]) {
      const id='insert-'+slug+'-'+choice
      await runCase(id,{slug,choice},picture=>visit({cover:'image',params:{sheet:'insert',record:slug,part:3,choice}},async page=>{
        await page.locator('[data-fact^="projects.'+slug+'.contributions"]').first().waitFor({state:'visible'})
        await page.evaluate(()=>document.fonts.ready)
        await picture(id,page)
      }))
    }
    for(const cover of ['generated','image']) {
      const id='page-'+cover
      await runCase(id,{cover},picture=>visit({cover,params:{sheet:'page',record:fixtureSlug}},async page=>{
        await page.locator('[data-project="'+fixtureSlug+'"] [data-painted="true"]').first().waitFor({state:'attached'})
        assert.equal(await page.locator('.insert-part').count(),5)
        assert.equal(await page.locator('[data-own="default"]').count(),1)
        await picture(id,page,{fullPage:true})
      }))
    }
    await runFlows({visit,runCase,fixtureSlug,sizes,SOFTWARE})
    await runCase('picture-panels',{},picture=>writePanels({out,picture,slugs,fixtureSlug,sharp}))
  } finally {try {await browser?.close()} finally {fs.rmdirSync(lock)}}
  clean()
  report.failed=Object.entries(report.cases).filter(([,c])=>!c.pass).map(([id])=>id)
  report.complete=!focus.length && report.failed.length===0
  save()
  console.log(JSON.stringify({out,cases:Object.keys(report.cases).length,failed:report.failed}))
  if(report.failed.length) process.exitCode=1
}
main().catch(e=>{console.error(e);process.exitCode=1})

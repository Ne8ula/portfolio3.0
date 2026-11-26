// Capture the unmodified visitor pages and both actual painters from this checkout.
// Run from the repository root. Supply a new directory name for each revision/run.
const fs = require('node:fs')
const path = require('node:path')
const evidence = path.resolve(__dirname,'../../captures/a13')
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { execFileSync } = require('node:child_process')
const esbuild = require('esbuild')
const { open, launch, healthy, SIZES, SOFTWARE, root } = require('../../capture-v4/lib.cjs')
const { point } = require('../../capture-v4/stage.cjs')
const { readFacts } = require('../../capture-v4/facts.cjs')

const name = process.argv[2]
assert.match(name || '', /^[a-z0-9][a-z0-9-]*$/i)
const base = 'http://localhost:3000'
const dir = path.join(evidence, name)
const lock = path.join(evidence, '../.gpu-lock')
const git = (...args) => execFileSync('git', args, {cwd:root, encoding:'utf8'}).trim()
const hash = data => createHash('sha256').update(data).digest('hex')
const { slugs } = readFacts()
const checkout = git('rev-parse', 'HEAD')
const product = ['app', 'components', 'lib', 'public', 'content']
const checkTree = () => {
  assert.equal(git('rev-parse', 'HEAD'), checkout)
  assert.equal(git('status', '--porcelain', '--', ...product), '', 'Capture requires a clean product snapshot')
}
const src = ['public/v4/plate-*', 'tests/unit/__snapshots__', 'lib/projects/catalog.ts', 'lib/portfolio/profile.ts', 'content/portfolio-approvals.json']
const protectedFiles = Object.fromEntries(git('ls-files','--', ...src).split(/\r?\n/).map(f => [f, hash(fs.readFileSync(path.join(root, f)))]))
const report = { checkout, base, scriptSha256:hash(fs.readFileSync(__filename)), viewport:SIZES.V16, dpr:1, reducedMotion:true,
  clock:'Playwright 2026-01-01 UTC. Pause at 60 s on each fresh page. Reduced motion, clear weather, pointer offstage.',
  protectedFiles, images:{}, complete:false }
const manifest = path.join(dir,'six.json')
function save() {
  fs.writeFileSync(manifest+'.tmp', JSON.stringify(report,null,2)+'\n')
  fs.renameSync(manifest+'.tmp',manifest)
}
function record(id, png, state) {
  fs.writeFileSync(path.join(dir,id+'.png'), png)
  report.images[id] = {path:id+'.png', sha256:hash(png), ...state}
  save()
}
async function visit(browser, route, theme, fn) {
  const page = await open({errors:[]}, browser, 'V16', theme)
  try {
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
    await page.goto(base+route,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(theme=>document.documentElement.dataset.theme===theme,theme)
    await page.mouse.move(-100,-100)
    await page.evaluate(()=>document.fonts.ready)
    await fn(page)
    await healthy(page)
  } finally { await page.context().close() }
}
async function hold(page) {
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
}
async function main(){
  checkTree()
  fs.mkdirSync(dir,{recursive:true})
  if (fs.existsSync(manifest)) {
    const old = JSON.parse(fs.readFileSync(manifest))
    for (const key of ['checkout','scriptSha256','protectedFiles']) assert.deepEqual(old[key],report[key], 'Incompatible capture directory: '+key)
    for (const [id,row] of Object.entries(old.images)) {
      assert.equal(hash(fs.readFileSync(path.join(dir,row.path))),row.sha256)
      report.images[id]=row
    }
  }
  const source = [
    "export * as dom from './components/notes/covers'",
    "export * as scene from './components/feed/scene/covers'",
    "export { INK_DARK, INK_LIGHT } from './components/feed/scene/inks'",
  ].join('\n')
  const bundle = (await esbuild.build({stdin:{contents:source,resolveDir:root}, platform:'browser',
    bundle:true, format:'iife',globalName:'a13Paint',write:false})).outputFiles[0].text
  fs.mkdirSync(lock)
  let browser
  try {
    browser=await launch()
    report.browser=browser.version()
    for (const theme of ['dark','light']) await visit(browser,'/projects',theme,async page=>{
      await page.waitForFunction(n=>document.querySelectorAll('[data-painted="true"]').length===n,slugs.length)
      await page.addScriptTag({content:bundle})
      await page.evaluate(()=>Promise.all([a13Paint.dom.prepareCovers(),a13Paint.scene.prepareCovers()]))
      await hold(page)
      for (const slug of slugs) for (const size of [1024,96]) for (const painter of ['dom','scene']){
        const id = [painter,slug,theme,size].join('-')
        if (report.images[id]) continue
        const data = await page.evaluate(({painter,slug,size,theme})=>{
          const canvas=document.createElement('canvas')
          canvas.width=canvas.height=size
          // Pixel proof reads a Canvas2D buffer. Use Chromium's readback path to
          // avoid GPU dithering in the final text blend. Visitor WebGL stays on D3D11.
          const ctx=canvas.getContext('2d',{willReadFrequently:true})
          if (painter==='dom') a13Paint.dom.paintCover(ctx,slug,size,theme)
          else {
            const p=theme==='dark'?a13Paint.INK_DARK:a13Paint.INK_LIGHT
            a13Paint.scene.paintCover(ctx,slug,size,'poster',{palette:{sheet:p.sheet,ink:p.ink,jade:p.jade,top:p.top,shade:p.topShade}})
          }
          return canvas.toDataURL().split(',')[1]
        },{painter,slug,size,theme})
        record(id,Buffer.from(data,'base64'),{slug,size,painter,theme})
      }
      if (theme==='dark' && !report.images.listing) record('listing',await page.screenshot(),{route:'/projects',theme})
    })
    for (const slug of ['songofmaka','tencentgames']) {
      const route='/projects/'+slug, id='page-'+slug
      if (!report.images[id]) await visit(browser,route,'dark',async page=>{
        await page.waitForSelector('[data-painted="true"]')
        await hold(page)
        record(id,await page.screenshot(),{route,theme:'dark'})
      })
    }
    for (const id of ['main','crate',...slugs.map(s=>'sleeve-'+s)]) {
      if (report.images[id]) continue
      const route=id.startsWith('sleeve-')?'/?record='+id.slice(7):'/'
      await visit(browser,route,'dark',async page=>{
        await page.waitForFunction(()=>document.querySelector('[data-nd-stage]')?.dataset.ready==='true' && window.__nd?.scene && !window.__nd.scene.busy(),null,{timeout:90000})
        await page.evaluate(()=>window.__nd.scene.setWeather('clear',{instant:true}))
        if (id==='crate') {
          const xy=await point(page,['crate'])
          await page.mouse.click(xy.x,xy.y)
          await page.mouse.move(-100,-100)
        }
        const shot=id.startsWith('sleeve-')?'SLEEVE':id.toUpperCase()
        await page.waitForFunction(s=>document.querySelector('[data-nd-stage]')?.dataset.shot===s && !window.__nd.scene.busy(),shot)
        if (shot==='SLEEVE') await page.waitForSelector('[data-sleeve-insert][data-home="true"]')
        await hold(page)
        const renderer=await page.evaluate(()=>{
          const gl=document.querySelector('canvas.needle-canvas, .needle-canvas canvas').getContext('webgl2')
          return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
        })
        assert.ok(renderer && !SOFTWARE.test(renderer),renderer)
        report.renderer=renderer
        record(id,await page.screenshot(),{route,shot,theme:'dark',input:id==='crate'?'click crate anchor':'direct route'})
      })
    }
    checkTree()
    assert.equal(Object.keys(report.images).length,59)
    report.complete=true
    save()
    console.log(manifest, '59 images')
  } finally {try { await browser?.close() } finally { fs.rmdirSync(lock) }}
}
main().catch(e=>{console.error(e);process.exitCode=1})

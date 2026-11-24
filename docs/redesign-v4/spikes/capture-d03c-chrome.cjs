/* Existing localhost server only. Measurement failures stay in checks.json. */
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')
const sharp = require('sharp')
const { chromium } = require('playwright')
const root = path.resolve(__dirname, '../../..')
const out = path.join(root, 'docs/redesign-v4/captures/d03c')
const departures = [
  'Way-back width 344u, not approximately 336u: 16 + 144 hardware + 152 legend + 32. D=96, H=128 unchanged.',
  'Loose-arm pivot is (1.16D, .30D) from the disc top-left, not the specimen’s (139.5,-32) at D96. L120 and the actual stylus radius .80 are retained; this keeps the counterweight in the top band.',
  'Theme pair ends R−64u rather than R−48u to keep its overhanging counterweight at least 16u inside the viewport.',
  'Under 1280, band H=300×max(.916667px,u), rather than 268u. At 1024 this is 275px, rather than 182.95px; the 88px discs and 117.33px back Player cannot share 182.95px without overlap.',
  'Phone: 2×2 destinations, two vertical theme pressings, back Player on row three; band 438px. Navigation D88, gaps 24px. Player hardware is D96 with legends below, rather than D132/D200 beside; text remains at least 14px Chinese and 16px body.',
  'Capabilities at x0+880u,y718u,width800u (instead of x0+920u,y750u,width760u), with four 64u rows in one Player. Last row ends y1030u.',
  'RECORDS Player begins y1416u, not y1140u; its foot aligns with CONTACT and is still 24u above the sleeve tabs, now y1612u instead of y1270u. All six full sleeves fit through y2159.3u on a 2160u sheet.',
  'The sheet’s CONTACT Player sits at x0+880u,y1276u beside the RECORDS head, not below the sleeves: m16 instead of 28, heading-to-rows gap8 instead of 24, row pitch44 instead of 48, height311.734u. The ordinary link Player and insert keep m28/gap24/pitch48. Capabilities/contact gap246u, not 96u, remains a FAIL (+150u).',
  'Contact rows use cap18u and pitch48u; cap26u with the standing 2.4×cap pitch would require at least 62.4u. The capability rows retain cap26u and pitch64u.',
  'At 768–1499px the content column reserves 96px each side (not 48u), clearing the scroll Side; 1024px covers are 96px rather than 120.15px, keeping the original text-column width after that gutter change.',
  'Phone content has a 24px left and 120px right margin to clear the 56px scroll Side; name Chinese 82px rather than 88px. The two destination columns have a 16px gap, not 28u; the theme starts at x240, keeping its arm inside the viewport.',
  '1280–1499px uses the same flowing document and 3×2 sleeve layout as 1024, but keeps the 172×chrome-u one-row band. Covers there are 140u (116.67px at 1280×900), not 256u (213.33px).',
  'Scroll Chinese is 16u (14px at the 56px disc floor), not 14u, preserving the 14px minimum.',
  'The specified light active numeral uses jadeDeep on top: 4.2777:1, below the required 4.5:1. This remains a measured FAIL; no new color or test threshold is substituted.'
]
async function source(file, name) {
  const text = await fs.readFile(path.join(root, file), 'utf8')
  const ast = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  let expression
  const visit = node => { if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name) expression = node.initializer.getText(ast); ts.forEachChild(node, visit) }
  visit(ast)
  assert(expression, `Missing canonical ${name}`)
  const exports = {}
  vm.runInNewContext(ts.transpileModule(`exports.value = ${expression}`, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports })
  return exports.value
}
function flatten(value, prefix, target) {
  if (typeof value === 'string') target[prefix] = value
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) flatten(v, `${prefix}.${k}`, target)
}
async function ready(page) {
  await page.addStyleTag({ content: 'nextjs-portal { display:none!important; }' })
  await page.evaluate(async () => {
    const css = getComputedStyle(document.documentElement)
    await document.fonts.load('400 26px autarchist-vf')
    await document.fonts.load(`400 30px ${css.getPropertyValue('--font-nd-xiaowei')}`, '熊浩辰唱片联系问壹贰叁肆伍')
    await document.fonts.load(`500 13px ${css.getPropertyValue('--font-mono')}`)
    await document.fonts.ready
  })
  await page.waitForTimeout(200)
}
async function measure(page, expected) {
  return page.evaluate(expected => {
    const root = document.querySelector('.notes')
    const visible = node => { const r = node.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(node).visibility !== 'hidden' && !node.closest('[hidden]') }
    const rect = node => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom } }
    const textRect = node => { if (node instanceof SVGElement) return rect(node); const range = document.createRange(); range.selectNodeContents(node); const r = range.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom } }
    const contains = (a, b, tolerance = .5) => b.x >= a.x - tolerance && b.y >= a.y - tolerance && b.right <= a.right + tolerance && b.bottom <= a.bottom + tolerance
    const intersect = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y))
    const rgb = color => color[0] === '#' ? color.slice(1).match(/../g).map(x => parseInt(x, 16)) : (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number)
    const lum = color => rgb(color).map(x => x / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0)
    const contrast = (a, b) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05)
    const style = getComputedStyle(root), token = key => style.getPropertyValue(`--nd-${key}`).trim()
    const tokens = ['bed','ink','letter','sheet','row','rule','top','topShade','jade','jadeDeep','glass','warm','glow','rain'].map(key => rgb(token(key)).join(','))
    const controls = [...root.querySelectorAll('[data-control-text]')].filter(visible).map(node => {
      const box = textRect(node), kind = node.dataset.controlText
      let pass = false, container
      if (kind === 'legend') { container = rect(node.closest('.player').querySelector('.player-body')); pass = contains(container, box) }
      if (kind === 'caption') { container = rect(node.closest('.player-loose').querySelector('.player-vinyl')); pass = Math.abs((box.x + box.width / 2) - (container.x + container.width / 2)) <= 2 && box.y >= container.bottom }
      if (kind === 'label') {
        container = rect(node.closest('[data-form="side"]').querySelector('[data-label-circle]'))
        const cx = container.x + container.width / 2, cy = container.y + container.height / 2
        pass = [[box.x,box.y],[box.right,box.y],[box.x,box.bottom],[box.right,box.bottom]].every(([x,y]) => Math.hypot(x-cx,y-cy) <= container.width / 2 + .5)
      }
      return { text: node.textContent, kind, box, container, pass }
    })
    const forms = [...root.querySelectorAll('[data-form]')].filter(visible).map(node => ({ form: node.dataset.form, pass: ['side','arm','plinth'].includes(node.dataset.form) }))
    const plinths = [...root.querySelectorAll('[data-form="plinth"]')].filter(visible).map(node => {
      const body = rect(node.querySelector('.player-body')), sides = node.querySelectorAll('[data-form="side"]'), arms = node.querySelectorAll('[data-form="arm"]')
      return { box: body, arm: arms[0] && rect(arms[0]), sideCount: sides.length, armCount: arms.length, pass: sides.length === 1 && arms.length === 1 && contains(body, rect(arms[0]), 1) && contains(body, rect(sides[0]), 1) }
    })
    const painted = [...root.querySelectorAll('[data-form] circle, [data-form] path, [data-form] rect, [data-form] text')].filter(visible).flatMap(node => {
      const css = getComputedStyle(node)
      return ['fill','stroke'].flatMap(key => css[key] === 'none' || tokens.includes(rgb(css[key]).join(',')) ? [] : [{ tag: node.tagName, key, value: css[key] }])
    })
    const targets = [...root.querySelectorAll('a,button,[role="slider"],[tabindex="0"]')].filter(visible).map(node => ({ text: node.getAttribute('aria-label') || node.textContent, box: rect(node), pass: rect(node).width >= 43.99 && rect(node).height >= 43.99 }))
    const words = [...root.querySelectorAll('[data-control-text]')].filter(visible).map(node => {
      const css = getComputedStyle(node), svg = node instanceof SVGElement, matrix = svg && node.getScreenCTM(), scale = matrix ? Math.hypot(matrix.a, matrix.b) : 1
      const size = parseFloat(css.fontSize) * scale, han = css.fontFamily.includes('XiaoWei') || node.lang === 'zh-Hans' || node.getAttribute('lang') === 'zh-Hans', mono = css.fontFamily.includes('Mono')
      const pressing = node.closest('[data-pressing]')?.dataset.pressing
      const background = token(node.closest('[data-state="unavailable"]') ? 'bed' : node.dataset.controlText === 'label' ? pressing === 'light' ? 'ink' : 'sheet' : node.closest('.player') ? 'top' : 'bed')
      const foreground = svg ? css.fill : css.color
      const ratio = contrast(foreground, background)
      return { text: node.textContent, size, mono, han, contrast: ratio, pass: ratio >= 4.5 && (!mono || size >= 10.99) && (!han || size >= 13.99) }
    })
    const facts = [...root.querySelectorAll('[data-fact]')].map(node => ({ key: node.dataset.fact, actual: node.textContent, expected: expected[node.dataset.fact], pass: node.textContent === expected[node.dataset.fact] && getComputedStyle(node).textTransform === 'none' }))
    const forbidden = [...root.querySelectorAll('*')].filter(visible).flatMap(node => {
      const css = getComputedStyle(node), bad = []
      for (const key of ['backgroundImage','boxShadow','textShadow','filter','backdropFilter']) if (css[key] !== 'none') bad.push(`${key}: ${css[key]}`)
      for (const key of ['opacity','fillOpacity','strokeOpacity']) if (Number(css[key]) !== 1) bad.push(`${key}: ${css[key]}`)
      for (const key of ['fill','stroke','color','backgroundColor']) if (css[key].startsWith('rgba(')) { const alpha = Number(css[key].match(/[\d.]+/g)[3]); if (alpha > 0 && alpha < 1) bad.push(`${key}: ${css[key]}`) }
      if (css.maskImage !== 'none') bad.push(`mask requires pixel alpha check: ${css.maskImage}`)
      return bad.map(value => ({ class: node.getAttribute('class'), value }))
    })
    const numerals = [...root.querySelectorAll('.player-row')].filter(visible).map(row => {
      const a = textRect(row.querySelector('.player-number')), b = textRect(row.querySelector('.player-row-word')), cap = parseFloat(getComputedStyle(row.querySelector('.player-row-word')).fontSize) * .69
      const gap = b.x - a.right, overlap = intersect(a,b)
      return { text: row.textContent, gap, cap, overlap, pass: overlap === 0 && gap >= .3 * cap - .2 && gap <= .7 * cap + .2 }
    })
    const jadeGlyphs = [...root.querySelectorAll('[data-part="numeral"],text')].filter(visible).filter(node => {
      const css = getComputedStyle(node); return [token('jade'),token('jadeDeep')].some(color => rgb(color).join(',') === rgb(node instanceof SVGElement ? css.fill : css.color).join(','))
    })
    const letterGlyphs = [...root.querySelectorAll('[data-control-text], [data-fact]')].filter(visible).filter(node => {
      const css = getComputedStyle(node); return rgb(token('letter')).join(',') === rgb(node instanceof SVGElement ? css.fill : css.color).join(',')
    })
    const overlaps = jadeGlyphs.flatMap(a => letterGlyphs.filter(b => a !== b && !a.contains(b) && !b.contains(a) && intersect(textRect(a),textRect(b)) > 0).map(b => ({ a: a.textContent, b: b.textContent, area: intersect(textRect(a),textRect(b)) })))
    const covers = [...root.querySelectorAll('.notes-cover canvas')].filter(visible).map(canvas => {
      const art = rect(canvas), unit = canvas.closest('.notes-record-row')
      const overlaps = [...unit.querySelectorAll('.notes-tab,.notes-record-title,.notes-credit [data-fact],.notes-tagline')].filter(visible).map(node => ({ text: node.textContent, overlap: intersect(art,rect(node)) })).filter(x => x.overlap > .1)
      return { art, overlaps, pass: overlaps.length === 0 }
    })
    const fonts = [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family)
    const restArms = [1,6].map(subject => ({subject,lowered:root.querySelectorAll(`[data-subject="${subject}"] [data-form="arm"][data-pose="lowered"]`).length}))
    return { restArms, controls, forms, plinths, painted, targets, words, facts, forbidden, numerals, overlaps, covers, fonts, horizontalScroll: { scrollWidth: document.documentElement.scrollWidth, viewport: innerWidth, pass: document.documentElement.scrollWidth <= innerWidth },
      tests: { '3-rest-arms': restArms.every(x=>x.lowered===1), '1-containment': controls.every(x=>x.pass), '2-forms': forms.every(x=>x.pass) && plinths.every(x=>x.pass) && painted.length===0, '4-measures': targets.every(x=>x.pass)&&words.every(x=>x.pass), 'B-1':numerals.every(x=>x.pass), 'B-2':overlaps.length===0, 'D-2':covers.every(x=>x.pass), facts:facts.every(x=>x.pass), flatPaint:forbidden.length===0, threeFamilies: fonts.some(x=>x.includes('autarchist'))&&fonts.some(x=>x.includes('XiaoWei'))&&fonts.some(x=>x.includes('Mono')) } }
  }, expected)
}
async function relation(page, selector) {
  const rows = page.locator(selector).locator('.player-row'), result = []
  for (let i=0;i<await rows.count();i++) {
    await rows.nth(i).hover()
    result.push(await rows.nth(i).evaluate(row => {
      const player = row.closest('.player'), band = player.querySelector(`[data-band="${row.dataset.row}"]`), tip = player.querySelector('[data-stylus]')
      const centre = new DOMPoint(+band.getAttribute('cx'),+band.getAttribute('cy')).matrixTransform(band.getScreenCTM())
      const point = new DOMPoint(0,15).matrixTransform(tip.getScreenCTM())
      const radius = +band.getAttribute('r') * Math.hypot(band.getScreenCTM().a,band.getScreenCTM().b)
      const error = Math.abs(Math.hypot(point.x-centre.x,point.y-centre.y)-radius)
      const color = getComputedStyle(band).stroke, expected = getComputedStyle(player).getPropertyValue('--nd-jade').trim()
      const rgb = expected.slice(1).match(/../g).map(x=>parseInt(x,16)).join(', ')
      const luminance = value => value.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0)
      const foreground = getComputedStyle(row.querySelector('.player-number')).color, background = getComputedStyle(player.querySelector('.player-body')).fill
      const a = luminance(foreground), b = luminance(background), ratio = (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
      return { row:+row.dataset.row, error, color, pass:error<=2&&color===`rgb(${rgb})`, activeContrast:{foreground,background,ratio,pass:ratio>=4.5} }
    }))
  }
  await page.mouse.move(1,1)
  return result
}
async function scrollChecks(page) {
  const height = await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight), samples=[]
  for (let y=0;y<=height+199;y+=200) {
    await page.evaluate(y=>scrollTo(0,y),Math.min(y,height)); await page.waitForTimeout(25)
    samples.push(await page.evaluate(()=>{
      const heads=[...document.querySelectorAll('.notes-page [data-section-player]')], active=heads.filter(n=>n.getBoundingClientRect().top<=innerHeight*.4).at(-1)??heads[0]
      const lowered=heads.filter(n=>n.querySelector('[data-form="arm"]').dataset.pose==='lowered')
      const label=document.querySelector('.notes-scroll text')?.textContent??'', expected=(active?.dataset.sectionHan??'').length<3?active?.dataset.sectionHan??'':''
      const band=document.querySelector('.notes-topline'), bandBox=band.getBoundingClientRect(), mask=parseFloat(getComputedStyle(band,'::after').height), edge=bandBox.bottom+mask
      const chrome=[...document.querySelectorAll('.notes-topline a,.notes-topline button,.notes-way-back,.notes-scroll [data-form]')].map(n=>n.getBoundingClientRect())
      const rects=[...document.querySelectorAll('.notes-summary [data-fact],.notes-summary h2,.notes-summary canvas')].map(n=>({text:n.textContent,rect:n.getBoundingClientRect()})).filter(({rect:r})=>r.width&&r.height&&r.bottom>edge&&r.top<innerHeight)
      const collisions=[]
      for(const {text,rect:r} of rects) for(const c of chrome) {
        const dx=Math.max(0,r.left-c.right,c.left-r.right),dy=Math.max(0,Math.max(r.top,edge)-c.bottom,c.top-Math.min(r.bottom,innerHeight))
        if(Math.hypot(dx,dy)<16*Math.min(innerHeight/1080,innerWidth/1500)-.1)collisions.push({text,gap:Math.hypot(dx,dy)})
      }
      const leaves=[...band.querySelectorAll('text,.player-caption,path,rect,circle')].filter(n=>{const r=n.getBoundingClientRect();return r.width&&r.height})
      const safe=Math.max(12,16*Math.min(innerHeight/1080,innerWidth/1500)), escapes=leaves.map(n=>({text:n.textContent,box:n.getBoundingClientRect().toJSON()})).filter(({box:r})=>r.x<safe-.1||r.y<safe-.1||r.right>innerWidth-safe+.1)
      return {scrollY,active:active?.dataset.sectionPlayer,lowered:lowered.map(n=>n.dataset.sectionPlayer),label,expected,relation:lowered.length===1&&lowered[0]===active&&label===expected,F1:collisions.length===0,collisions,F2:escapes.length===0,escapes}
    }))
  }
  return samples
}
async function crop(page, locator, name) {
  const box = await locator.boundingBox()
  const viewport=page.viewportSize()
  const clip={ x:Math.max(0,Math.min(viewport.width-400,box.width>400?box.x-16:box.x+box.width/2-200)), y:Math.max(0,Math.min(viewport.height-300,box.height>300?box.y-16:box.y+box.height/2-150)), width:400,height:300 }
  await page.screenshot({path:path.join(out,name),clip,animations:'disabled'})
  return clip
}
async function main() {
  await fs.mkdir(out,{recursive:true})
  // Unit self-check lives here because the repository runner only includes tests/unit (not owned here).
  const geometry = {}
  vm.runInNewContext(ts.transpileModule(await fs.readFile(path.join(root,'components/notes/player.tsx'),'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports:geometry,require:()=>({})})
  for(const size of [96,132,200])for(const count of [4,5])for(let band=0;band<count;band++) {
    const radius=size/2*geometry.bandRadius(band,count),pose=geometry.armPose(size,radius)
    assert(Math.abs(Math.hypot(pose.x-size/2,pose.y-size/2)-radius)<1e-8)
  }
  for(const size of [96,132,200]) {const pose=geometry.armPose(size,size*.56);assert(Math.abs(Math.hypot(pose.x-size/2,pose.y-size/2)-size*.56)<1e-8)}
  const expected={},profile=await source('lib/portfolio/profile.ts','PROFILE'),projects=await source('lib/projects/catalog.ts','PROJECTS')
  flatten(profile,'profile',expected); for(const project of projects)flatten(project,`projects.${project.slug}`,expected)
  const browser=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
  let previous
  try { previous=JSON.parse(await fs.readFile(path.join(out,'checks.json'),'utf8')) } catch(error) { if(error.code!=='ENOENT')throw error }
  const priorMeasuredFailures=previous ? [...(previous.priorMeasuredFailures??[]),{tests:previous.tests,measurements:[...previous.specimen,...previous.summary,...(previous.insert??[])].flatMap(s=>[...s.controls.filter(x=>!x.pass),...s.targets.filter(x=>!x.pass),...s.words.filter(x=>!x.pass)].map(x=>({width:s.width??1920,theme:s.theme,...x}))),scroll:previous.scroll.map(s=>({width:s.width,theme:s.theme,samples:s.samples.filter(x=>!x.F1||!x.F2)}))}] : []
  const checks={priorMeasuredFailures,resolvedExecutionFailures:[{test:'summary contact-row hover',failure:'RECORDS section intercepted row 1 after moving CONTACT beside its head; Playwright timed out.',fix:'Place the contact section above the empty records-section area; rerun normal, unforced hover.'}],renderer:'',pageRenderer:'DOM, SVG and canvas-2D covers; WebGL is a detached environment probe',departures,specimen:[],summary:[],relations:[],scroll:[],frames:[],insert:[],interactions:[],errors:[]}
  try {
    const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
    page.on('pageerror',e=>checks.errors.push(e.message))
    await page.addInitScript(()=>localStorage.setItem('nd-theme','dark'))
    await page.goto('http://localhost:3000/v4-bakeoff',{waitUntil:'networkidle'});await ready(page)
    checks.renderer=await page.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl2');if(!gl)return 'unavailable';const ext=gl.getExtension('WEBGL_debug_renderer_info'),value=gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER);gl.getExtension('WEBGL_lose_context')?.loseContext();return value})
    for(const theme of ['dark','light']) {
      await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme)
      for(let i=1;i<=7;i++) {
        const loc=page.locator(`[data-crop-subject="${i}"]`);await loc.scrollIntoViewIfNeeded();await page.mouse.move(1,1)
        await crop(page,loc,`crop-${i}-${theme}.png`)
        await loc.screenshot({path:path.join(out,`subject-${i}-${theme}-whole.png`),animations:'disabled'})
      }
      await page.locator('[data-state-strip]').screenshot({path:path.join(out,`states-${theme}.png`),animations:'disabled'})
      checks.specimen.push({theme,...await measure(page,expected)})
      checks.relations.push({route:'specimen',theme,rows:await relation(page,'[data-crop-subject="4"], [data-crop-subject="5"]')})
      const slider=page.locator('[data-crop-subject="7"] [role="slider"]');await slider.scrollIntoViewIfNeeded();await slider.focus();await page.keyboard.press('Home');await page.keyboard.press('ArrowDown');assert.equal(await slider.getAttribute('aria-valuenow'),'5')
      const box=await slider.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height*.2);await page.mouse.down();await page.mouse.move(box.x+box.width/2,box.y+box.height*.8,{steps:4});await page.mouse.up();await page.waitForTimeout(50);const dragged=Number(await slider.getAttribute('aria-valuenow'));checks.interactions.push({theme,keyboard:5,dragged,pass:Math.abs(dragged-80)<=1})
    }
    for(const width of [1280,1024,768]) {
      await page.setViewportSize({width,height:1080})
      for(const theme of ['dark','light']) {await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);await page.waitForTimeout(300);checks.specimen.push({width,theme,...await measure(page,expected)})}
    }
    await page.setViewportSize({width:1920,height:1080})
    const themeControl=page.locator('[data-crop-subject="6"]')
    await themeControl.scrollIntoViewIfNeeded();await themeControl.locator('[data-theme-choice="dark"] button').click();await page.waitForTimeout(300)
    await themeControl.locator('[data-theme-choice="light"] button').click();await page.waitForTimeout(70)
    const mid=await themeControl.locator('.player-choice-arm').evaluate(n=>parseFloat(getComputedStyle(n).left))
    await page.waitForTimeout(250)
    const end=await themeControl.locator('.player-choice-arm').evaluate(n=>parseFloat(getComputedStyle(n).left))
    checks.interactions.push({themeMotion:{mid,end,pass:mid>0&&mid<end&&end===124},persisted:await page.evaluate(()=>localStorage.getItem('nd-theme'))})
    await page.emulateMedia({reducedMotion:'reduce'});await themeControl.locator('[data-theme-choice="dark"] button').click()
    checks.interactions.push({reducedMotion:await themeControl.locator('.player-choice-arm').evaluate(n=>({left:getComputedStyle(n).left,transition:getComputedStyle(n).transitionDuration}))})
    await page.emulateMedia({reducedMotion:'no-preference'})
    for(const [width,height] of [[1920,1080],[3440,1440],[3840,1080],[1280,900],[1024,768],[768,1024],[390,844]]) {
      await page.setViewportSize({width,height});await page.goto('http://localhost:3000/summary',{waitUntil:'networkidle'});await ready(page)
      if(width===1920) {
        await page.locator('.notes-way-back a').focus();await page.waitForTimeout(30)
        const focus=await page.locator('.notes-way-back [data-form="arm"]').getAttribute('data-pose')
        await page.evaluate(()=>document.activeElement?.blur());await page.waitForTimeout(30)
        const rest=await page.locator('.notes-way-back [data-form="arm"]').getAttribute('data-pose')
        checks.interactions.push({backFocus:{focus,rest,pass:focus==='lowered'&&rest==='parked'}})
      }
      for(const theme of ['dark','light']) {
        await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;scrollTo(0,0);document.activeElement?.blur()},theme);await page.mouse.move(1,1);await page.waitForTimeout(100)
        const first=await measure(page,expected)
        checks.summary.push({width,height,theme,...first})
        for(const screen of [1,2]) {
          await page.evaluate(y=>scrollTo(0,y),(screen-1)*height);await page.waitForTimeout(50)
          const name=`summary-${theme}-${width}-${screen}.png`;await page.screenshot({path:path.join(out,name),animations:'disabled'})
          const frame=await page.evaluate(()=>{
            const rect=n=>n.getBoundingClientRect().toJSON(),units=[...document.querySelectorAll('.notes-record-row')].map(rect),cap=document.querySelector('.notes-capabilities'),copy=document.querySelector('.notes-summary-copy'),band=document.querySelector('.notes-topline').getBoundingClientRect().bottom
            const gap=(document.querySelector('.notes-summary-links').getBoundingClientRect().top-cap.getBoundingClientRect().bottom)/Math.min(innerHeight/1080,innerWidth/1500)
            return {capabilityContactGap:{u:gap,pass:Math.abs(gap-96)<.1},scrollY,units,C1:units.length===6&&units.every(r=>r.x>=0&&r.right<=innerWidth&&r.y>=band&&r.bottom<=innerHeight),C3:rect(copy).bottom+scrollY<=1040&&rect(cap).bottom+scrollY<=1040,rightOfCentre:[...document.querySelectorAll('.notes-summary [data-fact]')].some(n=>{const r=rect(n);return r.right>innerWidth/2&&r.y<innerHeight&&r.bottom>band}),documentHeight:document.documentElement.scrollHeight,twoScreens:document.documentElement.scrollHeight<=2*innerHeight}
          });checks.frames.push({width,height,theme,screen,name,...frame})
        }
        if(width===1024) {
          await page.locator('.notes-sleeves').evaluate(n=>scrollTo(0,n.getBoundingClientRect().top+scrollY-document.querySelector('.notes-topline').getBoundingClientRect().bottom-24));await page.waitForTimeout(50)
          const cells=await page.locator('.notes-record-row').evaluateAll(ns=>ns.map(n=>({box:n.getBoundingClientRect().toJSON(),viewport:innerHeight,pass:n.getBoundingClientRect().bottom<=innerHeight&&n.getBoundingClientRect().top>=document.querySelector('.notes-topline').getBoundingClientRect().bottom})))
          checks.frames.push({width,theme,test:'C-4',cells,pass:cells.every(x=>x.pass)})
          await page.screenshot({path:path.join(out,`summary-${theme}-1024-records.png`),animations:'disabled'})
        }
        if([1920,1280,1024,768,390].includes(width))checks.scroll.push({width,height,theme,samples:await scrollChecks(page)})
        if(width===1920) {
          checks.relations.push({route:'summary',theme,rows:await relation(page,'.notes-summary')})
          await page.evaluate(()=>scrollTo(0,0));await page.locator('.notes-sides a[href="#contact"]').click();await page.waitForFunction(()=>document.querySelector('.notes').hasAttribute('data-contact-open'));await page.waitForTimeout(300)
          await page.screenshot({path:path.join(out,`insert-${theme}.png`),animations:'disabled'});checks.insert.push({theme,...await measure(page,expected)})
          await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('.notes').hasAttribute('data-contact-open'))
        }
      }
    }
    await page.setViewportSize({width:1920,height:1080});await page.goto('http://localhost:3000/summary',{waitUntil:'networkidle'});await ready(page);await page.evaluate(()=>document.documentElement.dataset.theme='dark')
    const regions=['.notes-sides','.notes-way-back','.notes-theme','.notes-summary-name','.notes-capabilities','.notes-records > .player',...Array.from({length:6},(_,i)=>`.notes-record-row:nth-child(${i+1})`),'.notes-summary-links','.notes-scroll']
    const tiles=[]
    for(let i=0;i<regions.length;i++) {
      const loc=page.locator(regions[i]);if(!regions[i].includes('way-back')&&!regions[i].includes('sides')&&!regions[i].includes('theme')&&!regions[i].includes('scroll'))await loc.evaluate(n=>scrollTo(0,n.getBoundingClientRect().top+scrollY-216))
      else await page.evaluate(()=>scrollTo(0,0))
      await page.waitForTimeout(40);const name=`furniture-${String(i+1).padStart(2,'0')}.png`;await crop(page,loc,name);tiles.push({input:path.join(out,name),left:(i%4)*400,top:Math.floor(i/4)*300})
    }
    await sharp({create:{width:1600,height:Math.ceil(tiles.length/4)*300,channels:3,background:'#0A1310'}}).composite(tiles).png().toFile(path.join(out,'furniture-grid-dark.png'))
    await page.evaluate(()=>scrollTo(0,0));const glyph=await page.locator('.notes-summary-name [data-silk-glyph="熊"]').boundingBox()
    const dotBox={left:Math.round(glyph.x),top:Math.round(glyph.y+glyph.height*.78),width:Math.round(glyph.width),height:Math.round(glyph.height*.16)}
    const frame=await page.screenshot();const pixels=await sharp(frame).extract(dotBox).removeAlpha().raw().toBuffer({resolveWithObject:true});const runs=[]
    for(let x=0;x<pixels.info.width;x++){let count=0;for(let y=0;y<pixels.info.height;y++){const i=(y*pixels.info.width+x)*3;if(Math.abs(pixels.data[i]-207)+Math.abs(pixels.data[i+1]-203)+Math.abs(pixels.data[i+2]-184)<50)count++}if(count>=3){if(!runs.length||runs.at(-1).end<x-1)runs.push({start:x,end:x});else runs.at(-1).end=x}}
    checks.bearDots={box:dotBox,runs,pass:runs.length===4};await sharp(frame).extract(dotBox).png().toFile(path.join(out,'bear-dots-dark.png'))
    checks.tests={activeContrast:checks.relations.every(x=>x.rows.every(r=>r.activeContrast.pass)),insert:checks.insert.map(x=>({theme:x.theme,...x.tests})),specimen:checks.specimen.map(x=>({theme:x.theme,...x.tests})),summary:checks.summary.map(x=>({width:x.width,theme:x.theme,...x.tests})),relation:checks.relations.every(x=>x.rows.every(r=>r.pass))&&checks.scroll.every(x=>x.samples.every(s=>s.relation)),F1:checks.scroll.every(x=>x.samples.every(s=>s.F1)),F2:checks.scroll.every(x=>x.samples.every(s=>s.F2)),C1:checks.frames.filter(x=>[1920,3440,3840].includes(x.width)&&x.screen===2).every(x=>x.C1),C3:checks.frames.filter(x=>x.width===1920).every(x=>x.C3&&x.rightOfCentre),C4:checks.frames.filter(x=>x.test==='C-4').every(x=>x.pass),capabilityContactGap:checks.frames.filter(x=>[1920,3440,3840].includes(x.width)&&x.screen===1).every(x=>x.capabilityContactGap.pass),twoScreens:checks.frames.filter(x=>[1920,3440,3840].includes(x.width)).every(x=>x.twoScreens),bearDots:checks.bearDots.pass}
    checks.unverified=['Scored crop test/H8 belongs to the independent reviewer.','Project/listing/stage routes are outside this assignment; the checks here cover sheet and specimen only.','Silk masks retain the starting header’s partial-alpha treatment; flat-paint failures are not waived.','Phone screenshots cover 390×844; other phone sizes are not captured.']
    await fs.writeFile(path.join(out,'checks.json'),JSON.stringify(checks,null,2)+'\n')
    console.log(JSON.stringify({output:out,renderer:checks.renderer,tests:checks.tests,errors:checks.errors},null,2))
    assert.equal(checks.errors.length,0,'Browser exceptions')
    assert(checks.summary.every(x=>x.tests.facts),'Source facts must remain exact')
  } finally {await browser.close()}
}
(process.argv.includes('--b5') ? require('../capture-v4/b5.cjs').run({ source }) : process.argv.includes('--b4') ? require('../capture-v4/b4.cjs').run({ source }) : process.argv.includes('--b2') ? require('../capture-v4/b2.cjs').run({ source, flatten }) : process.argv.includes('--r13') ? require('../capture-v4/r13.cjs').run() : process.argv.includes('--r12') ? require('../capture-v4/r12.cjs').run() : process.argv.includes('--r11') ? require('../capture-v4/r11.cjs').run() : process.argv.includes('--r10') ? require('../capture-v4/r10.cjs').run({ scrollChecks }) : process.argv.includes('--r9') ? require('../capture-v4/r9.cjs').run() : process.argv.includes('--r8') ? require('../capture-v4/r8.cjs').run({ measure, relation, scrollChecks, source, flatten }) : process.argv.includes('--r7') ? require('../capture-v4/r7.cjs').run({ measure, relation, scrollChecks, source, flatten }) : process.argv.includes('--r6') ? require('../capture-v4/r6.cjs').run({ measure, relation, scrollChecks, source, flatten }) : main()).catch(error=>{console.error(error);process.exitCode=1})

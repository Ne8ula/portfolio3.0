/* Evidence, not scoring. Run against the existing localhost:3000 server. */
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { chromium } = require('playwright')
const sharp = require('sharp')
require('tsx/cjs')
const ROOT = path.resolve(__dirname, '../../..')
const AMENDMENT = process.argv.includes('amendment')
const OUT = path.join(ROOT, `docs/redesign-v4/captures/${AMENDMENT ? 'd03a-chrome' : 'd03-chrome-r3'}`)
const { PROFILE } = require(path.join(ROOT, 'lib/portfolio/profile.ts'))
const { PROJECTS } = require(path.join(ROOT, 'lib/projects/catalog.ts'))
const { INK_DARK, INK_LIGHT } = require(path.join(ROOT, 'components/feed/scene/inks.ts'))
const vocabulary = require(path.join(ROOT, 'components/feed/stage/labels.ts'))
const { NOTES_LABELS } = require(path.join(ROOT, 'components/notes/labels.ts'))
const strings = value => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : []
const facts = [...new Set([...strings(PROFILE), ...strings(PROJECTS)])]
const labels = [...new Set([...strings(vocabulary), '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '问', '答', '渝', '熊浩辰', '熊', '浩', '辰', '晴', '雨', '唱片', '联系', '联', '系'])]
const stageLabels = [...labels]
labels.push(...NOTES_LABELS)
const expected = { dark: INK_DARK, light: INK_LIGHT }
const result = { generated: new Date().toISOString(), url: 'http://localhost:3000/summary', renderer: null, frames: [], crops: [], tests: {}, errors: [], unverified: [] }
if (fs.existsSync(path.join(OUT, 'checks.json'))) {
  const prior = JSON.parse(fs.readFileSync(path.join(OUT, 'checks.json'), 'utf8'))
  result.previousRuns = [...(prior.previousRuns || []), { generated: prior.generated, failedTests: Object.entries(prior.tests).filter(([, value]) => value.pass === false).map(([key]) => key), cropFailures: prior.tests['17']?.fails?.map(c => c.file), silk: prior.silk, errors: prior.errors }]
}
const save = () => fs.writeFileSync(path.join(OUT, 'checks.json'), JSON.stringify(result, null, 2))
const rectInside = (a, b) => a.x >= b.x - .1 && a.y >= b.y - .1 && a.x + a.width <= b.x + b.width + .1 && a.y + a.height <= b.y + b.height + .1
const intersects = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
assert(rectInside({ x: 1, y: 1, width: 2, height: 2 }, { x: 0, y: 0, width: 4, height: 4 }))
assert(!rectInside({ x: -1, y: 0, width: 2, height: 2 }, { x: 0, y: 0, width: 4, height: 4 }))
assert(intersects({ x: 0, y: 0, width: 2, height: 2 }, { x: 1, y: 1, width: 2, height: 2 }))

async function measure(page) {
  const measurement = await page.evaluate(({ facts, labels, stageLabels, expected }) => {
    const root = document.querySelector('.notes')
    if (!root) return { missing: true, title: document.title, text: document.body.innerText.slice(0, 500) }
    const box = el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height } }
    const shown = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none'
    const inView = el => { const r = el.getBoundingClientRect(); return shown(el) && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth }
    const textNodes = []
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode, el = node.parentElement, text = node.textContent.trim()
      if (text && shown(el)) textNodes.push({ node, el, text })
    }
    const all = [...root.querySelectorAll('*')].filter(shown)
    const styles = all.flatMap(el => {
      const style = getComputedStyle(el), bad = []
      if (['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'].some(k => parseFloat(style[k]) !== 0)) bad.push('radius')
      if (style.boxShadow !== 'none' || style.textShadow !== 'none') bad.push('shadow')
      if (style.backdropFilter !== 'none') bad.push('backdrop-filter')
      if (/gradient/.test(style.backgroundImage)) bad.push('gradient')
      if (style.filter !== 'none' && !el.matches('.notes-glyph-copy')) bad.push('filter')
      if (parseFloat(style.opacity) !== 1) bad.push('opacity')
      if (style.textDecorationLine !== 'none') bad.push('text-decoration')
      return bad.length ? [{ node: el.className, bad }] : []
    })
    const contrast = (a, b) => {
      const lum = s => s.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0)
      const x = lum(a), y = lum(b)
      return (Math.max(x, y) + .05) / (Math.min(x, y) + .05)
    }
    const ground = el => { for (let p = el; p; p = p.parentElement) { const c = getComputedStyle(p).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c } return getComputedStyle(document.body).backgroundColor }
    const small = textNodes.filter(({ el }) => !el.closest('[aria-hidden="true"]') && !el.matches('.notes-han, .notes-numeral, .notes-glyph-real') && parseFloat(getComputedStyle(el).fontSize) < 34 * Math.min(innerHeight / 1080, innerWidth / 1500))
    const contrasts = small.map(({ el, text }) => { const css = getComputedStyle(el); return { text, color: css.color, background: ground(el), ratio: contrast(css.color, ground(el)) } })
    const allReading = textNodes.filter(({ el }) => !el.closest('[aria-hidden="true"]') && !el.matches('.notes-han, .notes-numeral, .notes-glyph-real'))
    const readingContrasts = allReading.map(({ el, text }) => { const css = getComputedStyle(el); return { text, color: css.color, background: ground(el), ratio: contrast(css.color, ground(el)) } })
    const factNodes = [...root.querySelectorAll('[data-fact]')].map(el => ({ key: el.dataset.fact, value: el.textContent, equal: facts.includes(el.textContent), transform: getComputedStyle(el).textTransform, tracking: getComputedStyle(el).letterSpacing }))
    const unknownLabels = textNodes.filter(({ el, text }) => !el.closest('[data-fact], [aria-hidden="true"]') && !labels.includes(text)).map(({ text }) => text)
    const stageUnknownLabels = textNodes.filter(({ el, text }) => !el.closest('[data-fact], [aria-hidden="true"]') && !stageLabels.includes(text)).map(({ text }) => text)
    const families = [...new Set(textNodes.map(({ el }) => getComputedStyle(el).fontFamily.split(',')[0].replaceAll('"', '').trim()))]
    const fontRoles = [
      ['english', '500 32px "autarchist-vf"', 'Alex'],
      ['chinese', `400 34px ${getComputedStyle(root).getPropertyValue('--font-nd-xiaowei').split(',')[0]}`, '熊浩辰壹'],
      ['labels', `500 13px ${getComputedStyle(root).getPropertyValue('--font-mono')}`, 'NIGHT'],
    ].map(([role, font, text]) => ({ role, font, check: document.fonts.check(font, text) }))
    const targets = [...root.querySelectorAll('a, button, input, select, textarea')].filter(shown).map(el => ({ label: el.getAttribute('aria-label') || el.textContent.trim(), ...box(el) }))
    const smallText = textNodes.filter(({ el }) => !el.closest('[aria-hidden="true"]')).map(({ el, text }) => ({ text, px: parseFloat(getComputedStyle(el).fontSize) })).filter(t => t.px < 11)
    const devices = all.filter(inView).filter(el => el.hasAttribute('data-device')).map(el => ({ type: el.dataset.device, tag: el.tagName, text: el.textContent.trim().slice(0, 80), ...box(el) }))
    // A wrapper's empty flex/grid area is not a label; keep the original node count alongside the ink rects.
    const furnitureText = textNodes.filter(({ el }) => inView(el) && !el.closest('p') && ['control', 'pair', 'legend', 'band-row', 'records-index', 'top-line', 'name-block', 'theme-control', 'arm-scale'].includes(el.closest('[data-device]')?.dataset.device)).flatMap(({ node, el, text }) => {
      const range = document.createRange(); range.selectNodeContents(node)
      return [...range.getClientRects()].map(r => ({ type: el.closest('[data-device]').dataset.device, text, x: r.x, y: r.y, width: r.width, height: r.height }))
    })
    const parts = all.filter(inView).filter(el => el.hasAttribute('data-part')).map(el => ({ type: el.dataset.part, device: el.dataset.device, className: el.className, ...box(el) }))
    const unmarkedChrome = all.filter(el => !el.hasAttribute('data-device') && !el.hasAttribute('data-fact')).map(el => el.tagName + '.' + el.className)
    const tokens = Object.fromEntries(Object.keys(expected).map(k => [k, getComputedStyle(document.documentElement).getPropertyValue(`--nd-${k}`).trim().toUpperCase()]))
    const glyphs = [...root.querySelectorAll('.notes-glyph')].filter(shown).map(el => ({ glyph: el.dataset.silkGlyph, cells: el.dataset.silkCells, realSelectable: getComputedStyle(el.querySelector('.notes-glyph-real')).userSelect !== 'none', mask: getComputedStyle(el.querySelector('.notes-glyph-real')).maskImage, ...box(el) }))
    const images = [...root.querySelectorAll('.notes-plate img')].filter(el => shown(el.parentElement)).map(el => ({ src: el.currentSrc, loaded: el.complete && el.naturalWidth > 0, naturalWidth: el.naturalWidth, naturalHeight: el.naturalHeight, ...box(el) }))
    const u = Math.min(innerHeight / 1080, innerWidth / 1500)
    const covers = [...root.querySelectorAll('.notes-cover canvas')].map(canvas => ({ painted:canvas.dataset.painted === 'true', width:canvas.width, height:canvas.height }))
    const records = [...root.querySelectorAll('.notes-record-row')].map(row=>({tag:row.tagName,href:row.getAttribute('href'),nestedControls:row.querySelectorAll('a,button').length,...box(row)}))
    const top = box(root.querySelector('.notes-topline')), foot = box(root.querySelector('.notes-foot'))
    const header = box(root.querySelector('.notes-summary-name')), construction = ['.notes-topline','.notes-way-back','.notes-capabilities .notes-band','.notes-record-row'].every(selector=>root.querySelector(selector))
    return { theme: document.documentElement.dataset.theme, viewport: { width: innerWidth, height: innerHeight }, scroll: scrollY, u, styles, squareBrackets: textNodes.filter(({ text }) => /[\[\]]/.test(text)).map(({ text }) => text), contrasts, readingContrasts, factNodes, unknownLabels: [...new Set(unknownLabels)], stageUnknownLabels: [...new Set(stageUnknownLabels)], families, fontRoles, loadedFaces: [...document.fonts].filter(f => f.status === 'loaded').map(f => ({ family: f.family, weight: f.weight })), targets, smallText, devices, furnitureText, covers, parts, unmarkedChrome, tokens, glyphs, images, top, foot, header, construction, records, scrollWidth: document.documentElement.scrollWidth }
  }, { facts, labels, stageLabels, expected: expected[await page.getAttribute('html', 'data-theme')] })
  if (measurement.missing) return measurement
  const session = await page.context().newCDPSession(page)
  try {
    await session.send('DOM.enable'); await session.send('CSS.enable')
    const { root } = await session.send('DOM.getDocument')
    const { nodeIds } = await session.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '.notes-glyph-real, .notes-side-han, .notes-numeral, .notes-record-index .notes-han' })
    measurement.chineseFonts = []
    for (const nodeId of nodeIds) {
      const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId })
      measurement.chineseFonts.push(...fonts.filter(font => font.glyphCount > 0))
    }
  } finally { await session.detach() }
  return measurement
}

async function cropGrid(page, name, measurement) {
  const regions = await page.locator('.notes-topline,.notes-way-back,.notes-capabilities,.notes-record-row,.notes-summary-links,.notes-theme').evaluateAll(nodes => nodes.map(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, className: el.className } }))
  const used = new Set()
  for (const region of regions) {
    for (let y = 0; y + 300 <= 1080; y += 200) for (let x = 0; x + 400 <= 1920; x += 200) {
      const crop = { x, y, width: 400, height: 300 }, key = `${x}-${y}`
      if (used.has(key) || !intersects(region, crop)) continue
      used.add(key)
      const containers = measurement.devices.filter(d => intersects(d, crop) && ['control', 'pair', 'legend', 'band-row', 'records-index', 'top-line', 'name-block'].includes(d.type))
      const nodes = measurement.furnitureText.filter(d => intersects(d, crop))
      const wholeParts = measurement.parts.filter(p => rectInside(p, crop))
      const longLines = measurement.parts.filter(p => p.type === 'groove' && intersects(p, crop) && p.width > 240 * measurement.u + .1 && !['name-block', 'scroll-thumb', 'stylus-leader'].includes(p.device))
      const file = `${name}-crop-${key}.png`
      await page.screenshot({ path: path.join(OUT, file), clip: crop })
      result.crops.push({ file, region: region.className, ...crop, chromeNodes: nodes.length, containerChromeNodes: containers.length, labels: nodes.map(n=>n.text), wholeParts: wholeParts.length, longLines, pass: (!nodes.length || wholeParts.length > 0) && !longLines.length })
    }
  }
}

async function focusCheck(page) {
  await page.keyboard.press('Tab')
  return page.locator('.notes a,.notes button').evaluateAll(nodes => nodes.filter(el => el.getClientRects().length).map(el => {
    el.focus({ preventScroll: true })
    const style = getComputedStyle(el), probe = document.createElement('span')
    probe.style.color = 'var(--nd-jade)'; el.append(probe)
    const jade = getComputedStyle(probe).color; probe.remove()
    return { text: el.textContent.trim(), focusVisible: el.matches(':focus-visible'), outline: style.outline, pass: el.matches(':focus-visible') && style.outlineStyle === 'solid' && parseFloat(style.outlineWidth) >= 1 && style.outlineColor === jade && style.boxShadow === 'none' && parseFloat(style.borderRadius) === 0 }
  }))
}


async function maskCheck() {
  const front = await sharp(path.join(ROOT,'components/notes/silk-front.svg')).resize(300,300).ensureAlpha().raw().toBuffer()
  const soft = await sharp(path.join(ROOT,'components/notes/silk-soft.svg')).resize(300,300).ensureAlpha().raw().toBuffer()
  const cells = Array(9).fill(0)
  let complementError = 0
  for (let y=0;y<300;y++) for (let x=0;x<300;x++) {
    const i=(y*300+x)*4+3
    cells[Math.floor(y/100)*3+Math.floor(x/100)] += soft[i]/255/10000
    complementError=Math.max(complementError,Math.abs(front[i]+soft[i]-255))
  }
  return { cells, complementError, pass:cells.every((share,i)=>[1,3].includes(i) ? share>0 && share<=.5 : share===0) && complementError<=1 }
}
function blobs(data,width,height,ink) {
  const seen=new Uint8Array(width*height), sizes=[]
  for(let p=0;p<seen.length;p++) {
    if(seen[p] || !ink(data,p*4)) continue
    const stack=[p];seen[p]=1;let size=0,touchesTop=false,touchesBottom=false
    while(stack.length) {
      const q=stack.pop();size++
      const x=q%width,y=Math.floor(q/width); touchesTop ||= y===0; touchesBottom ||= y===height-1
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx=x+dx,ny=y+dy,n=ny*width+nx
        if(nx>=0 && nx<width && ny>=0 && ny<height && !seen[n] && ink(data,n*4)){seen[n]=1;stack.push(n)}
      }
    }
    sizes.push({size,touchesTop,touchesBottom})
  }
  return sizes
}
assert.deepEqual(blobs(Buffer.from([255,255,255,255,0,0,0,255,255,255,255,255]),3,1,(d,i)=>d[i]>128),[{size:1,touchesTop:true,touchesBottom:true},{size:1,touchesTop:true,touchesBottom:true}])
assert.deepEqual(blobs(Buffer.from(Array.from({length:36},(_,i)=>i===16?255:0)),3,3,(d,i)=>d[i]>128),[{size:1,touchesTop:false,touchesBottom:false}])
async function silkCheck(page,theme,name,frame) {
  const group=await page.locator('.notes-summary-name [data-group="header-b"]').boundingBox()
  const glyph=await page.locator('.notes-summary-name [data-silk-glyph="熊"]').boundingBox()
  const region={left:Math.floor(group.x),top:Math.floor(group.y),width:Math.ceil(group.x+group.width)-Math.floor(group.x),height:Math.ceil(group.y+group.height)-Math.floor(group.y)}
  const file=`${name}-name.png`, buffer=await sharp(path.join(OUT,frame)).extract(region).png().toBuffer()
  fs.writeFileSync(path.join(OUT,file),buffer)
  if(page.viewportSize().width===1920) await sharp(buffer).resize(region.width*2,region.height*2,{kernel:'nearest'}).toFile(path.join(OUT,`${name}-name-2x.png`))
  const left=Math.round(glyph.x-region.left), top=Math.floor(glyph.y-region.top+glyph.height*2/3)
  const {data,info}=await sharp(buffer).extract({left,top,width:Math.round(glyph.width),height:Math.ceil(glyph.y-region.top+glyph.height)-top}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const token=expected[theme].letter.slice(1), rgb=[0,2,4].map(i=>parseInt(token.slice(i,i+2),16))
  const components=blobs(data,info.width,info.height,(d,i)=>rgb.every((v,k)=>Math.abs(d[i+k]-v)<35)).filter(blob=>blob.size>2)
  const separateDots=components.filter(b=>!b.touchesTop).length, visibleDots=components.filter(b=>!b.touchesTop && !b.touchesBottom).length
  const baselineFile=path.join(ROOT,'docs/redesign-v4/captures/d03-chrome-r2',frame)
  const baselineData=await sharp(baselineFile).extract({left:region.left+left,top:region.top+top,width:info.width,height:info.height}).ensureAlpha().raw().toBuffer()
  const baselineComponents=blobs(baselineData,info.width,info.height,(d,i)=>rgb.every((v,k)=>Math.abs(d[i+k]-v)<35)).filter(blob=>blob.size>2)
  const baselineVisibleDots=baselineComponents.filter(b=>!b.touchesTop && !b.touchesBottom).length
  result.silk??=[];result.silk.push({theme,viewport:page.viewportSize(),file,region:'literal bottom third of 熊, extracted from the unmodified composed header screenshot; English remains visible',components,separateDots,visibleDots,fourDotsVisible:visibleDots===4,baseline:{file:baselineFile,components:baselineComponents,visibleDots:baselineVisibleDots},pass:components.length===4,reason:'Strict four-blob result unchanged. Legacy separateDots includes English entering the bottom edge; visibleDots counts only complete interior marks, rejecting dots fused into English. The same check samples r2 with English visible.'})
}

async function coverCheck(page,theme) {
  const images=[], covers=[]
  for(let i=0;i<PROJECTS.length;i++) {
    const cover=page.locator('.notes-cover').nth(i), file=`cover-${theme}-${PROJECTS[i].slug}.png`
    const input=await cover.screenshot({path:path.join(OUT,file)})
    const size=await sharp(input).metadata(), box=await cover.boundingBox()
    assert(box.width > 0 && box.height > 0)
    // Fractional document positions can add one raster edge pixel; never rescale the evidence.
    assert(size.width >= Math.floor(box.width) && size.width <= Math.ceil(box.width) + 1)
    images.push({input,left:0,top:16})
    const detail=await cover.locator('canvas').evaluate(canvas=>{
      const {data}=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height)
      let horizontalDetailRows=0
      for(let y=0;y<canvas.height;y++) {
        const start=y*canvas.width*4
        if(Array.from({length:canvas.width},(_,x)=>start+x*4).some(p=>[0,1,2].some(k=>data[p+k]!==data[start+k]))) horizontalDetailRows++
      }
      return {width:canvas.width,height:canvas.height,horizontalDetailRows}
    })
    covers.push({slug:PROJECTS[i].slug,title:PROJECTS[i].title,kind:PROJECTS[i].cover.kind,file,raster:{width:size.width,height:size.height},...detail})
  }
  const file=`covers-${theme}-100pct.png`
  const pitch=Math.max(...covers.map(c=>c.raster.width))+16, height=Math.max(...covers.map(c=>c.raster.height))+32
  images.forEach((image,i)=>{image.left=16+i*pitch})
  await sharp({create:{width:16+PROJECTS.length*pitch,height,channels:3,background:expected[theme].bed}}).composite(images).png().toFile(path.join(OUT,file))
  result.coverSheets??=[];result.coverSheets.push({theme,file,covers})
  await page.evaluate(()=>scrollTo(0,0))
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
    const context = await browser.newContext({ deviceScaleFactor: 1, reducedMotion: 'reduce' })
    const page = await context.newPage()
    page.on('pageerror', error => result.errors.push(error.message))
    await page.goto(result.url, { waitUntil: 'networkidle' })
    result.renderer = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl'); if (!gl) return 'WebGL unavailable'; const debug = gl.getExtension('WEBGL_debug_renderer_info'); return debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) })
    const sizes = [[1920,1080], [3840,1080], [3440,1440], [1024,768], [390,844], [360,640]]
    for (const [width,height] of sizes) for (const theme of ['dark','light']) {
      await page.setViewportSize({ width, height })
      await page.evaluate(theme => { localStorage.setItem('nd-theme', theme); document.documentElement.dataset.theme = theme; window.scrollTo(0, 0) }, theme)
      await page.evaluate(async () => { await document.fonts.ready; await document.fonts.load('400 34px ' + getComputedStyle(document.documentElement).getPropertyValue('--font-nd-xiaowei').split(',')[0], '熊浩辰壹'); await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); await document.fonts.ready })
      const name = `summary-${width}x${height}-${theme}`
      const measurement = await measure(page)
      const file = `${name}-first.png`
      await page.screenshot({ path: path.join(OUT, file) })
      const frame = { file, measurement }; result.frames.push(frame); save()
      if (measurement.missing) continue
      if (width === 1920 && theme === 'dark') await cropGrid(page, `${name}-first`, measurement)
      if ([1920,3440,1024].includes(width)) await silkCheck(page, theme, name, file)
      if (width === 1920) await coverCheck(page, theme)
      if (width === 1920 || width === 3840) {
        for (const [state, selector] of [['records', '#records'], ['capabilities', '.notes-capabilities'], ['links', '.notes-summary-links']]) {
          await page.locator(selector).evaluate(el => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 80))
          const m = await measure(page), file = `${name}-${state}.png`
          await page.screenshot({ path: path.join(OUT, file) }); result.frames.push({ file, measurement: m })
          if (width === 1920 && theme === 'dark') await cropGrid(page, `${name}-${state}`, m)
        }
      }
    }
    await page.setViewportSize({ width: 1920, height: 1080 })
    for (const theme of ['dark','light']) {
      await page.evaluate(theme => { document.documentElement.dataset.theme = theme; window.scrollTo(0,0) }, theme)
      result.tests[`19-${theme}`] = await focusCheck(page)
      await page.locator('a[href="#contact"]').click()
      await page.waitForSelector('[aria-modal="true"]')
      const measurement = await measure(page), file = `insert-card-${theme}.png`
      await page.screenshot({ path: path.join(OUT,file) }); result.frames.push({ file, measurement })
      const focused = await page.evaluate(() => document.querySelector('#contact').contains(document.activeElement))
      await page.keyboard.press('Escape'); await page.waitForSelector('.notes:not([data-contact-open])')
      await page.locator('a[href="#contact"]').click(); await page.waitForSelector('[aria-modal="true"]')
      await page.goBack(); await page.waitForSelector('.notes:not([data-contact-open])')
      result.tests[`contact-${theme}`] = { focusInside: focused, escapeCloses: true, browserBackCloses: true }
    }
    await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; window.scrollTo(0,0) })
    await page.keyboard.press('t')
    const themeChanges = await page.getAttribute('html','data-theme') === 'light'
    await page.reload({ waitUntil: 'networkidle' })
    result.tests.theme = { keyT: themeChanges, persistence: await page.getAttribute('html','data-theme') === 'light', firstVisit: [] }
    for (const colorScheme of ['dark', 'light']) {
      const fresh = await browser.newContext({ colorScheme })
      const visit = await fresh.newPage(); await visit.goto(result.url, { waitUntil: 'networkidle' })
      result.tests.theme.firstVisit.push({ prefers: colorScheme, actual: await visit.getAttribute('html', 'data-theme'), pass: await visit.getAttribute('html', 'data-theme') === colorScheme })
      await fresh.close()
    }
    const plain = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
    const nojs = await plain.newPage(); await nojs.goto(`${result.url}#contact`, { waitUntil: 'networkidle' })
    result.tests.noScript = { contactSection: await nojs.locator('section#contact').isVisible(), facts: await nojs.locator('[data-fact]').count() }
    await plain.close()
    const measures = result.frames.map(f => f.measurement).filter(m => !m.missing)
    const flat = key => measures.flatMap(m => m[key] || [])
    const factDiff = execFileSync('git',['diff','main','--','lib/projects/catalog.ts','lib/portfolio/profile.ts'],{cwd:ROOT,encoding:'utf8'})
    const coverSource = fs.readFileSync(path.join(ROOT,'components/print/covers.ts'),'utf8')
    const baseMatch = coverSource.match(/const BASE = (\{[^\n]+\})/)
    const coverBase = baseMatch ? Object.fromEntries([...baseMatch[1].matchAll(/(\w+): '(#[0-9A-Fa-f]{6})'/g)].map(m=>[m[1],m[2].toUpperCase()])) : null
    const palettes = measures.map(m => ({theme:m.theme, mismatches:Object.keys(expected[m.theme]).filter(k => m.tokens[k] !== expected[m.theme][k].toUpperCase())}))
    const coverParity = ['dark','light'].map(theme => ({theme, mismatches:Object.keys(expected[theme]).filter(k => coverBase?.[k === 'topShade' ? 'shade' : k] !== expected[theme][k].toUpperCase())}))
    result.plateFiles = ['summary-dark','summary-light','summary-dark@2x','summary-light@2x','phone-dark','phone-light'].map(name=>({file:`public/v4/plate-${name}.png`, present:fs.existsSync(path.join(ROOT,`public/v4/plate-${name}.png`))}))
    const cropFails = result.crops.filter(c => !c.pass)
    result.tests['17'] = { pass: result.crops.length > 0 && cropFails.length === 0 && !flat('unmarkedChrome').length, crops: result.crops.length, fails: cropFails, unmarkedChrome: [...new Set(flat('unmarkedChrome'))], measurementChange: 'Unchanged 200px grid; count actual furniture text rects instead of empty wrapper boxes. Original container counts retained on every crop; true missing-part crops still fail.' }
    result.tests['18'] = { pass: !flat('styles').length && !flat('squareBrackets').length, styles: flat('styles'), squareBrackets: flat('squareBrackets') }
    result.tests['19'] = { pass: ['dark','light'].every(t => result.tests[`19-${t}`].every(c => c.pass)), detail: ['19-dark','19-light'] }
    result.tests['20'] = { pass: result.silk.every(s=>s.pass) && flat('glyphs').every(g=>g.realSelectable), geometry: flat('glyphs'), pixels: result.silk, masks: await maskCheck() }; result.tests['20'].pass &&= result.tests['20'].masks.pass
    result.tests['21'] = { pass: false, summaryDocumentRectsStable: measures.filter(m=>m.viewport.width>=768).every(m=>Math.abs(m.top.y + m.scroll)<.1), summaryRects: measures.map(m => ({ viewport:m.viewport, top:m.top, documentY:m.top.y+m.scroll })), reason: 'Other routes still use the previous chrome in rollout pass 1; cross-route equality not established.' }
    result.tests['34'] = { pass: flat('factNodes').every(f => f.equal && f.transform === 'none' && ['normal','0px'].includes(f.tracking)) && !flat('unknownLabels').length && !flat('stageUnknownLabels').length && !factDiff, libraryRegistryPass: !flat('unknownLabels').length, registry: 'components/notes/labels.ts', stageRegistryMissing: [...new Set(flat('stageUnknownLabels'))], reason: 'The library registry is complete; strict test 34 still requires these words in stage/labels.ts, outside this assignment.', factFailures: flat('factNodes').filter(f => !f.equal || f.transform !== 'none' || !['normal','0px'].includes(f.tracking)), unknownLabels: [...new Set(flat('unknownLabels'))], canonicalDiffEmpty: !factDiff }
    result.tests['44'] = { pass: measures.length > 0 && measures.every(m => m.families.length === 3 && m.fontRoles.every(f => f.check) && m.chineseFonts.length > 0 && m.chineseFonts.every(f=>f.isCustomFont && /XiaoWei/i.test(f.familyName))), fonts: measures.map(m => ({theme:m.theme,viewport:m.viewport,families:m.families,checks:m.fontRoles,loadedFaces:m.loadedFaces, renderedChinese:m.chineseFonts})), measurementChange: 'Check the actual XiaoWei family, not its unrendered local fallback alias. CDP additionally certifies the face supplying every sampled Chinese glyph.', scope: 'Summary and insert card only; other routes and scene canvas not certified.' }
    result.tests['45'] = { pass: palettes.every(p => !p.mismatches.length) && coverParity.every(p => !p.mismatches.length), cssVersusShader: palettes, coverPainter: coverParity, coverBase, summaryOverride: { allPainted: flat('covers').every(c=>c.painted), source: 'components/notes/record-cover.tsx: palette { sheet, ink, jade, top, shade:topShade } read from --nd-*', canvases: flat('covers'), reason: 'Summary explicitly supplies the five --nd tokens; the old BASE is not the summary palette. Global painter token-table parity remains a strict fail.' } }
    const targetFails = flat('targets').filter(t => t.width < 43.9 || t.height < 43.9)
    const marginFails = measures.filter(m => { const side = m.viewport.width < 768 ? 20 : 48*m.u; return Math.abs(m.top.x-side)>.6 || Math.abs(m.viewport.width-m.top.x-m.top.width-side)>.6 })
    result.tests['46'] = { pass: !targetFails.length && !flat('smallText').length && !marginFails.length, targets:targetFails, smallText:flat('smallText'), margins:marginFails.map(m=>({viewport:m.viewport,top:m.top})), foot: '40u desktop / 40px phone bottom padding measured by CSS; document footer is not pinned to viewport.' }
    result.tests.contrast = { pass: flat('readingContrasts').every(c=>c.ratio>=4.5), minimum: Math.min(...flat('readingContrasts').map(c=>c.ratio)), failures: flat('readingContrasts').filter(c=>c.ratio<4.5) }
    const plateManifestPath = path.join(ROOT,'docs/redesign-v4/captures/d03-scene-r1/plates.json')
    const plateManifest = fs.existsSync(plateManifestPath) ? JSON.parse(fs.readFileSync(plateManifestPath,'utf8')) : {}
    const plateBounds = measures.flatMap(m=>m.images.map(image=>{
      const file=path.basename(new URL(image.src).pathname), proof=plateManifest[file]
      if(!proof || !image.loaded) return {file,pass:false,reason:'Missing image or measured scene bounds'}
      const source=path.join(ROOT,'public/v4',file), evidence=path.join(path.dirname(plateManifestPath),file)
      const sameCapture=fs.existsSync(evidence) && fs.readFileSync(source).equals(fs.readFileSync(evidence))
      assert(proof.boundsCssPx.length===4 && proof.boundsCssPx.every(Number.isFinite) && proof.size.every(n=>n>0), 'Invalid measured plate bounds')
      const [w,h]=file.includes('phone') ? [1560,1170] : [3840,560]
      const scale=Math.max(image.width/w,image.height/h), [l,t,r,b]=proof.boundsCssPx
      const box={x:image.x+(image.width-w*scale)/2+l*scale,y:image.y+(image.height-h*scale)/2+t*scale,width:(r-l)*scale,height:(b-t)*scale}
      const contained=rectInside(box,image), nativeResolution=proof.size[1]>=image.height-.1
      const headerBelow=m.viewport.width<768 || m.header.y>=image.y+image.height-.1
      return {file,viewport:m.viewport,box,band:image,contained,headerBelow,nativeResolution,sameCapture,pass:contained && headerBelow && nativeResolution && sameCapture && proof.result==='pass' && m.construction}
    }))
    result.tests['47'] = {pass:plateBounds.length>0 && plateBounds.every(p=>p.pass),imagesAvailable:flat('images').length>0 && flat('images').every(i=>i.loaded),plates:flat('images'),bounds:plateBounds,source:'docs/redesign-v4/captures/d03-scene-r1/plates.json; exact PNG bytes matched to the scene evidence before projecting its measured bounds through object-fit.'}
    result.tests['48'] = { pass: measures.filter(m=>m.viewport.width<768).every(m=>m.scrollWidth<=m.viewport.width), phones:measures.filter(m=>m.viewport.width<768).map(m=>({viewport:m.viewport,scrollWidth:m.scrollWidth})), scope:'Summary; other routes not yet rebuilt.' }
    result.tests.recordRows = {pass:measures.every(m=>m.records.length===6 && m.records.every((r,i)=>r.tag==='A' && r.href===`/projects/${PROJECTS[i].slug}` && r.nestedControls===0)), density:result.frames.filter(f=>/1920x1080.*-records/.test(f.file)).map(f=>({file:f.file,fullyVisible:f.measurement.records.filter(r=>r.y>=0 && r.y+r.height<=1080).length,pitch:f.measurement.records[1].y-f.measurement.records[0].y}))}
    result.tests.composedName = {pass:result.silk.length===6 && result.silk.every(s=>s.fourDotsVisible && s.baseline.visibleDots!==4),scope:'Four complete dots with English present, both themes at 1920x1080, 3440x1440 and 1024x768; same detector must reject the r2 overprint. Test 20 remains separate and strict.'}
    result.tests.generatedCover = {pass:result.coverSheets.length===2 && result.coverSheets.every(sheet=>sheet.covers.filter(c=>c.kind==='generated').every(c=>c.horizontalDetailRows>0)),reason:'Generated typographic sleeves must not be horizontally uniform blocks after the wrapper paints them; actual row-size canvases, both themes.',detail:result.coverSheets}
    if (measures.length !== result.frames.length) result.errors.push('Some requested frames contain no summary component.')
    result.unverified.push('Visual judgment remains with the reviewer.', 'Cross-route tests 21, 44, 46, 48 are not certified in this first-page pass.', 'The name stays Alex Xiong, exactly as the canonical profile, rather than re-casing the fact to ALEX XIONG.')
    await page.setViewportSize({width:1600,height:1200})
    await page.setContent(`<html><body style="margin:0;background:#0A1310;display:grid;grid-template-columns:repeat(4,400px)">${result.crops.map(c=>`<img width="400" height="300" src="data:image/png;base64,${fs.readFileSync(path.join(OUT,c.file)).toString('base64')}">`).join('')}</body></html>`)
    await page.screenshot({path:path.join(OUT,'crop-grid.png'),fullPage:true})
  } catch (error) { result.errors.push(error.stack || String(error)) }
  finally { save(); await browser.close() }
  console.log(JSON.stringify({out:OUT,renderer:result.renderer,frames:result.frames.length,crops:result.crops.length,tests:Object.fromEntries(Object.entries(result.tests).filter(([,v])=>typeof v.pass==='boolean').map(([k,v])=>[k,v.pass])),errors:result.errors},null,2))
  if (result.errors.length) process.exitCode=1
}
async function amendmentMeasure(page) {
  const legacy = await measure(page)
  const detail = await page.evaluate(() => {
    const box = el => { const r = el.getBoundingClientRect(); return { x:r.x,y:r.y,width:r.width,height:r.height } }
    const shown = el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && !el.closest('.notes-visually-hidden')
    const all = [...document.querySelectorAll('.notes *')].filter(shown)
    const u = Math.min(innerHeight/1080,innerWidth/1500)
    const rects = selector => [...document.querySelectorAll(selector)].filter(shown).map(el => ({...box(el),text:el.textContent,cls:el.className}))
    const fusedMetrics=[...document.querySelectorAll('.notes-side')].map(el=>{const word=el.querySelector('.notes-fused-word'),han=el.querySelector('.notes-fused-han'),ctx=document.createElement('canvas').getContext('2d');ctx.font=getComputedStyle(word).font;const w=ctx.measureText(word.textContent);ctx.font=getComputedStyle(han).font;const h=ctx.measureText(han.textContent);return {word:word.textContent,cap:parseFloat(getComputedStyle(word).fontSize)*.69,wordInkRight:box(word).x+w.actualBoundingBoxRight,hanInkRight:box(han).x+h.actualBoundingBoxRight,overhang:box(han).x+h.actualBoundingBoxRight-box(word).x-w.actualBoundingBoxRight}})
    const pairs = [...document.querySelectorAll('.notes-band-name')].filter(shown).map(el => {
      const n=el.querySelector('.notes-numeral'),w=el.querySelector('.notes-band-word'),a=box(n),b=box(w)
      const cap=parseFloat(getComputedStyle(w).fontSize)*.69
      return {text:w.textContent,numeral:a,word:b,cap,gap:b.x-a.x-a.width,intersection:Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)),pitch:box(el).height}
    })
    const colors = {}
    for(const token of ['letter','jade','jadeDeep','rule','bed']) { const p=document.createElement('i');p.style.color=`var(--nd-${token})`;document.body.append(p);colors[token]=getComputedStyle(p).color;p.remove() }
    const glyphs=[]
    const walker=document.createTreeWalker(document.querySelector('.notes'),NodeFilter.SHOW_TEXT)
    while(walker.nextNode()) {
      const node=walker.currentNode,el=node.parentElement
      if(!node.textContent.trim() || !shown(el)) continue
      const color=getComputedStyle(el).color
      if(![colors.jade,colors.jadeDeep,colors.letter].includes(color)) continue
      const range=document.createRange();range.selectNodeContents(node)
      for(const r of range.getClientRects()) glyphs.push({text:node.textContent,color,x:r.x,y:r.y,width:r.width,height:r.height})
    }
    const covers=[...document.querySelectorAll('.notes-cover canvas')].map(canvas=>({art:box(canvas),tab:box(canvas.previousElementSibling),painted:canvas.dataset.painted==='true',edge:getComputedStyle(canvas).borderTopWidth,edgeColor:getComputedStyle(canvas).borderTopColor}))
    const artIntersections=[]
    const overlap=(a,b)=>a.x<b.x+b.width-.1&&a.x+a.width>b.x+.1&&a.y<b.y+b.height-.1&&a.y+a.height>b.y+.1
    for(const canvas of document.querySelectorAll('.notes-cover canvas')) for(const el of all) {
      // A parent contains the art by construction; test all independently drawn DOM rects, including siblings, not its containing boxes.
      if(el===canvas||el.contains(canvas)||el.matches('source,picture,script,style')||el.closest('.notes-contact')&&!document.querySelector('[data-contact-open]')) continue
      if(overlap(box(canvas),box(el))) artIntersections.push({art:box(canvas),node:el.className||el.tagName,part:el.dataset.part,rect:box(el)})
    }
    const credits=[...document.querySelectorAll('.notes-credit')].map(el=>({label:el.querySelector('.notes-visually-hidden')?.textContent,hidden:getComputedStyle(el.querySelector('.notes-visually-hidden')).clipPath,value:el.querySelector('[data-fact]')?.textContent}))
    const deleted=all.filter(el=>!el.children.length&&['ROLE','DATE','CATEGORY','STATUS','EMAIL'].includes(el.textContent.trim())).map(el=>el.textContent)
    const lines=all.filter(el=>{const r=box(el),c=getComputedStyle(el);return r.width>24*u&&r.height<=4*u+.1&&r.height>0&&c.backgroundColor!=='rgba(0, 0, 0, 0)'&&!el.matches('.notes-title-rule,.notes-scroll')}).map(el=>({cls:el.className,...box(el)}))
    const overflow=[...document.querySelectorAll('.notes-record-row')].map(el=>{const title=el.querySelector('h3'),copy=el.querySelector('.notes-record-copy');return {title:title.textContent,unit:box(el),copy:box(copy),titleLines:box(title).height/parseFloat(getComputedStyle(title).lineHeight),scrollWidth:el.scrollWidth,clientWidth:el.clientWidth}})
    return {fusedMetrics,pairs,colors,glyphs,covers,artIntersections,credits,deleted,lines,overflow,side:rects('.notes-sides'),sideGroups:rects('.notes-side'),heads:rects('.notes-section-head'),wayBack:rects('.notes-way-back'),summary:rects('.notes-summary-copy'),capabilities:rects('.notes-capabilities .notes-band'),name:rects('.notes-summary-name .notes-header-b'),sleeves:rects('.notes-sleeves'),links:rects('.notes-summary-links'),forbiddenParts:document.querySelectorAll('[data-part="head"],[data-part="groove"]').length}
  })
  return {...legacy,...detail}
}

function strictGrid(measurement, file) {
  const crops=[]
  for(let y=0;y+300<=measurement.viewport.height;y+=200) for(let x=0;x+400<=measurement.viewport.width;x+=200) {
    const crop={x,y,width:400,height:300}
    const devices=measurement.devices.filter(d=>intersects(d,crop))
    const parts=measurement.parts.filter(p=>['fused','numeral','mark','tab','seal','weather','name','plate'].includes(p.type)&&rectInside(p,crop))
    crops.push({file,...crop,devices:devices.length,wholeParts:parts.map(p=>p.type),pass:!devices.length||parts.length>0})
  }
  return crops
}
assert.equal(strictGrid({viewport:{width:400,height:300},devices:[{x:0,y:0,width:400,height:300}],parts:[]},'self-test')[0].pass,false)
assert.equal(strictGrid({viewport:{width:400,height:300},devices:[{x:0,y:0,width:400,height:300}],parts:[{type:'mark',x:20,y:20,width:24,height:24}]},'self-test')[0].pass,true)

async function amendmentReady(page) {
  await page.evaluate(async()=>{await document.fonts.ready;await document.fonts.load('400 34px '+getComputedStyle(document.documentElement).getPropertyValue('--font-nd-xiaowei').split(',')[0],'熊浩辰壹');await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
  await page.waitForFunction(()=>[...document.querySelectorAll('.notes-cover canvas')].every(c=>c.dataset.painted==='true'))
}

async function amendmentDots(page,file,theme) {
  const selector=page.viewportSize().width<768?'.notes-phone-name':'.notes-summary-name'
  const glyph=await page.locator(`${selector} [data-silk-glyph="熊"]`).boundingBox()
  const {data,info}=await sharp(path.join(OUT,file)).extract({left:Math.floor(glyph.x),top:Math.floor(glyph.y+glyph.height*2/3),width:Math.floor(glyph.width),height:Math.ceil(glyph.height/3)}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const rgb=expected[theme].letter.slice(1).match(/../g).map(v=>parseInt(v,16))
  const components=blobs(data,info.width,info.height,(d,i)=>rgb.every((v,k)=>Math.abs(d[i+k]-v)<35)).filter(b=>b.size>2)
  return {file,components,visibleDots:components.filter(b=>!b.touchesTop&&!b.touchesBottom).length,pass:components.filter(b=>!b.touchesTop&&!b.touchesBottom).length===4}
}

async function amendmentMarks(page,cropOut) {
  const panels=[],detail=[]
  for(const theme of ['dark','light']) {
    await page.evaluate(theme=>{
      document.documentElement.dataset.theme=theme
      const standard=document.querySelector('.notes-way-back .notes-mark').outerHTML,compact=document.querySelector('.notes-side .notes-mark').outerHTML
      const pane=document.createElement('div');pane.className='notes';pane.id='mark-specimen';pane.style.cssText='position:fixed;inset:0;z-index:100;padding:30px;width:800px;height:400px;min-height:0;'
      pane.innerHTML=`<p>${theme} · 24u / 16u · 100%</p>`+['standard','compact'].map(size=>`<div style="display:flex;gap:24px;margin-top:30px">${['rest','hover','focus','present','unpressed'].map(state=>`<div style="width:120px"><button class="notes-control" data-sample="${size}-${state}" style="${state==='focus'?'outline:1.5px solid var(--nd-jade);outline-offset:4px;':''}">${(size==='standard'?standard:compact).replace(/data-state="[^"]+"/,`data-state="${state}"`)}</button><p class="notes-mono">${state}</p></div>`).join('')}</div>`).join('')
      document.body.append(pane)
    },theme)
    detail.push(...await page.locator('#mark-specimen [data-sample]').evaluateAll(es=>es.map(el=>{const m=el.querySelector('.notes-mark'),r=m.getBoundingClientRect(),b=el.getBoundingClientRect();return {theme:document.documentElement.dataset.theme,sample:el.dataset.sample,size:r.width,height:r.height,target:[b.width,b.height],state:m.dataset.state,pass:r.width>=(m.dataset.size==='compact'?16:22)&&b.width>=44&&b.height>=44}})))
    const input=await page.locator('#mark-specimen').screenshot();panels.push({input,left:theme==='dark'?0:800,top:0})
    await page.locator('#mark-specimen').evaluate(el=>el.remove())
  }
  await sharp({create:{width:1600,height:400,channels:3,background:'#0A1310'}}).composite(panels).png().toFile(path.join(cropOut,'d03a-marks.png'))
  return detail
}

async function amendmentMain() {
  fs.mkdirSync(OUT,{recursive:true})
  const cropOut=path.join(ROOT,'docs/redesign-v4/captures/d03a-crops');fs.mkdirSync(cropOut,{recursive:true})
  const browser=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
  try {
    const context=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1,reducedMotion:'reduce'})
    const page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message))
    await page.goto(result.url,{waitUntil:'networkidle'})
    result.renderer=await page.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl');if(!gl)return 'WebGL unavailable';const ext=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)})
    result.grid=[];result.silk=[]
    for(const [width,height] of [[1920,1080],[3440,1440],[3840,1080],[1024,768],[390,844]]) for(const theme of ['dark','light']) {
      await page.setViewportSize({width,height});await page.evaluate(t=>{document.documentElement.dataset.theme=t;scrollTo(0,0)},theme);await amendmentReady(page)
      for(const state of ['first','second']) {
        await page.evaluate(y=>scrollTo(0,y),state==='first'?0:height)
        const file=`summary-${width}x${height}-${theme}-${state}.png`,measurement=await amendmentMeasure(page)
        await page.screenshot({path:path.join(OUT,file)});result.frames.push({file,measurement});result.grid.push(...strictGrid(measurement,file))
        if(state==='first')result.silk.push(await amendmentDots(page,file,theme))
      }
      if(width===1024) {
        await page.locator('.notes-sleeves').evaluate(el=>scrollTo(0,el.getBoundingClientRect().top+scrollY-24))
        const file=`summary-${width}x${height}-${theme}-six-cells.png`,measurement=await amendmentMeasure(page)
        await page.screenshot({path:path.join(OUT,file)});result.frames.push({file,measurement})
      }
      save()
    }
    await page.setViewportSize({width:1920,height:1080})
    for(const theme of ['dark','light']) {
      await page.evaluate(t=>{document.documentElement.dataset.theme=t;scrollTo(0,0)},theme);await amendmentReady(page)
      const subjects=[['projects-about','.notes-side:nth-child(-n+2)'],['way-back','.notes-way-back'],['capabilities','.notes-capabilities'],['sleeve-credits','.notes-record-row:first-child'],['links','.notes-summary-links'],['theme','.notes-theme']]
      const tiles=[]
      for(const [subject,selector] of subjects) {
        const boxes=await page.locator(selector).evaluateAll(es=>es.map(el=>{const r=el.getBoundingClientRect();return{x:r.x,y:r.y+scrollY,width:r.width,height:r.height}}))
        const region={x:Math.min(...boxes.map(b=>b.x)),y:Math.min(...boxes.map(b=>b.y)),right:Math.max(...boxes.map(b=>b.x+b.width)),bottom:Math.max(...boxes.map(b=>b.y+b.height))}
        const center={x:(region.x+region.right)/2,y:(region.y+region.bottom)/2}
        // Pad only outside the document at the top/right; do not shift a crop off its specified centre.
        const x=Math.round(center.x-200),y=Math.round(center.y-150)
        await page.evaluate(()=>scrollTo(0,0))
        const full=await page.screenshot({fullPage:true}),meta=await sharp(full).metadata()
        const l=Math.max(0,x),t=Math.max(0,y),r=Math.min(meta.width,x+400),b=Math.min(meta.height,y+300)
        const input=await sharp({create:{width:400,height:300,channels:3,background:expected[theme].bed}}).composite([{input:await sharp(full).extract({left:l,top:t,width:r-l,height:b-t}).toBuffer(),left:l-x,top:t-y}]).png().toBuffer()
        const file=`${subject}-${theme}.png`;fs.writeFileSync(path.join(cropOut,file),input)
        result.crops.push({file,subject,theme,width:400,height:300,scale:1,center,region,padded:x<0||y<0||x+400>meta.width||y+300>meta.height})
        tiles.push({input,left:(tiles.length%3)*400,top:Math.floor(tiles.length/3)*300})
      }
      await sharp({create:{width:1200,height:600,channels:3,background:expected[theme].bed}}).composite(tiles).png().toFile(path.join(cropOut,`contact-sheet-${theme}.png`))
      await page.evaluate(()=>scrollTo(0,0));await page.locator('.notes-side[href="#contact"]').click();await page.waitForSelector('[aria-modal="true"]')
      const file=`insert-card-${theme}.png`,measurement=await amendmentMeasure(page);await page.screenshot({path:path.join(OUT,file)});result.frames.push({file,measurement})
      const inside=await page.locator('#contact').evaluate(el=>el.contains(document.activeElement));await page.keyboard.press('Escape');await page.waitForSelector('.notes:not([data-contact-open])')
      await page.locator('.notes-side[href="#contact"]').click();await page.waitForSelector('[aria-modal="true"]');await page.goBack();await page.waitForSelector('.notes:not([data-contact-open])')
      result.tests[`contact-${theme}`]={pass:inside,focusInside:inside,escapeCloses:true,browserBackCloses:true}
    }
    result.marks=await amendmentMarks(page,cropOut)
    await page.evaluate(()=>{document.documentElement.dataset.theme='light';scrollTo(0,0)})
    await page.locator('.notes-capabilities .notes-band').first().hover();await page.screenshot({path:path.join(OUT,'light-tone-samples.png')})
    const {data,info}=await sharp(path.join(OUT,'light-tone-samples.png')).removeAlpha().raw().toBuffer({resolveWithObject:true})
    const samples={}
    for(const key of ['letter','bed','jadeDeep','rule']) {
      const rgb=expected.light[key].slice(1).match(/../g).map(x=>parseInt(x,16));let count=0,first=null
      for(let i=0;i<data.length;i+=info.channels) if(rgb.every((v,k)=>data[i+k]===v)){count++;first??=[(i/info.channels)%info.width,Math.floor(i/info.channels/info.width)]}
      samples[key]={rgb,count,first}
    }
    const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)
    const ratio=(a,b)=>{const x=lum(samples[a].rgb),y=lum(samples[b].rgb);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
    result.tests['B-3']={pass:false,samples,ratios:[['letter','bed',12.6],['jadeDeep','bed',5.2],['rule','bed',1.7],['letter','rule',7.3]].map(([a,b,want])=>({a,b,want,actual:ratio(a,b),pass:samples[a].count>0&&samples[b].count>0&&Math.abs(ratio(a,b)-want)<=.3}))};result.tests['B-3'].pass=result.tests['B-3'].ratios.every(x=>x.pass)
    const ms=result.frames.map(f=>f.measurement),flat=key=>ms.flatMap(m=>m[key]||[]),wide=result.frames.filter(f=>f.measurement.viewport.width>=1920),first=wide.filter(f=>f.file.endsWith('-first.png')),second=wide.filter(f=>f.file.endsWith('-second.png'))
    const targetFails=flat('targets').filter(t=>t.width<43.9||t.height<43.9)
    const chromeHeadIntersections=second.flatMap(f=>[...f.measurement.sideGroups,...f.measurement.wayBack].flatMap(c=>f.measurement.heads.filter(h=>intersects(c,h)).map(h=>({file:f.file,chrome:c,head:h}))))
    result.tests.pinnedChrome={pass:wide.every(f=>Math.abs(f.measurement.top.y)<.1),headIntersections:chromeHeadIntersections,reason:'Literal viewport pinning collides with the screen-two head specified at y60u; neither has been silently moved.'}
    const badStyles=flat('styles').filter(s=>!(s.bad.length===1&&s.bad[0]==='radius'&&/notes-mark(?:$|-)/.test(s.node)))
    const jadeIntersections=ms.flatMap(m=>m.glyphs.filter(g=>[m.colors.jade,m.colors.jadeDeep].includes(g.color)).flatMap(g=>m.glyphs.filter(l=>l.color===m.colors.letter&&intersects(g,l)).map(l=>({theme:m.theme,viewport:m.viewport,jade:g,letter:l}))))
    const bandPairs=flat('pairs').map(p=>({...p,pass:p.intersection===0&&p.gap>=.3*p.cap-.1&&p.gap<=.7*p.cap+.1}))
    result.tests['A-1']={pass:false,crops:12,reason:'Fresh reviewer required; no builder score. Each crop is centred on the entire named subject, even where a 400×300 window cannot contain that subject.'}
    result.tests['A-2']={pass:result.grid.every(c=>c.pass),count:result.grid.length,fails:result.grid.filter(c=>!c.pass),method:'Literal data-device boxes, including containers, on a 200px grid; no text-only narrowing.'}
    result.tests['A-3']={pass:false,summary:{pass:!flat('deleted').length&&!flat('lines').length&&ms.every(m=>!m.forbiddenParts)&&flat('credits').every(c=>c.label&&c.hidden==='inset(50%)'),deleted:flat('deleted'),lines:flat('lines'),credits:flat('credits')},reason:'Every-route scope includes unconverted chrome outside this assignment; route audit below.'}
    result.tests['A-4']={pass:result.marks.length===20&&result.marks.every(m=>m.pass)&&flat('contrasts').every(c=>c.ratio>=4.5),marks:result.marks,smallWordMinimum:Math.min(...flat('contrasts').map(c=>c.ratio))}
    result.tests['B-1']={pass:false,summaryPass:bandPairs.every(p=>p.pass),pairs:bandPairs,reason:'E9 measured; E5c bands and E6 heads remain outside this summary-only rollout.'}
    result.tests['B-2']={pass:!jadeIntersections.length,intersections:jadeIntersections}
    result.tests['C-1']={pass:second.every(f=>f.measurement.records.length===6&&f.measurement.records.every(r=>rectInside(r,{x:0,y:0,...f.measurement.viewport}))),screens:second.map(f=>({file:f.file,units:f.measurement.overflow}))}
    const manifestPath=path.join(ROOT,'docs/redesign-v4/captures/d03-scene-r1/plates.json')
    const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'))
    const deskGaps=first.map(f=>{
      const m=f.measurement,image=m.images[0],file=path.basename(new URL(image.src).pathname),proof=manifest[file],source=path.join(ROOT,'public/v4',file),evidence=path.join(path.dirname(manifestPath),file)
      const matched=fs.existsSync(evidence)&&fs.readFileSync(source).equals(fs.readFileSync(evidence))
      if(!matched||!proof)return {file:f.file,pass:false,matched:false,reason:'No byte-matched geometry manifest for the current plate.'}
      const left=image.x+proof.boundsCssPx[0]*m.u,gap=(left-m.name[0].x-m.name[0].width)/m.u
      return {file:f.file,matched:true,deskLeft:left,name:m.name[0],gapU:gap,range:[80,320],headerBottomU:(m.name[0].y+m.name[0].height)/m.u,pass:gap>=80&&gap<=320}
    })
    result.tests['C-2']={pass:deskGaps.every(g=>g.pass),screens:deskGaps,manifest:manifestPath,reason:'Old plate geometry is used only when exact PNG bytes match its evidence; never used to tune layout. New plates need their own manifest.'}
    result.tests['C-3']={pass:first.filter(f=>f.measurement.viewport.width===1920).every(f=>f.measurement.summary[0].y+f.measurement.summary[0].height<1040&&f.measurement.capabilities[3].y+f.measurement.capabilities[3].height<1040)&&[...first,...second].every(f=>f.measurement.devices.some(d=>d.x>f.measurement.viewport.width/2&&d.y>=0&&d.y+d.height<=f.measurement.viewport.height)),screens:first.map(f=>({file:f.file,summary:f.measurement.summary,capabilities:f.measurement.capabilities}))}
    const narrow=result.frames.filter(f=>f.file.endsWith('six-cells.png'))
    result.tests['C-4']={pass:narrow.every(f=>f.measurement.overflow.every(r=>rectInside(r.unit,{x:0,y:0,...f.measurement.viewport})&&r.scrollWidth<=r.clientWidth+.1&&r.copy.y+r.copy.height<=r.unit.y+r.unit.height+.1&&r.unit.height<=290*f.measurement.u+.1))&&!targetFails.length,screens:narrow.map(f=>({file:f.file,units:f.measurement.overflow})),targetFails}
    result.tests['D-2']={pass:!flat('artIntersections').length,intersections:flat('artIntersections'),method:'All independently drawn DOM element rects against canvas art rects; excludes art and its containing ancestors only.'}
    result.tests.styles={pass:!badStyles.length,failures:badStyles,exception:'Only record discs/rings/labels/spindle holes may be round.'}
    result.tests.fonts={pass:ms.every(m=>m.families.length===3&&m.fontRoles.every(f=>f.check)&&m.chineseFonts.length&&m.chineseFonts.every(f=>f.isCustomFont&&/XiaoWei/i.test(f.familyName))),detail:ms.map(m=>({theme:m.theme,viewport:m.viewport,families:m.families,roles:m.fontRoles,chinese:m.chineseFonts}))}
    result.tests.contrast={pass:flat('readingContrasts').every(c=>c.ratio>=4.5),minimum:Math.min(...flat('readingContrasts').map(c=>c.ratio)),failures:flat('readingContrasts').filter(c=>c.ratio<4.5)}
    const diff=execFileSync('git',['diff','main','--','lib/projects/catalog.ts','lib/portfolio/profile.ts'],{cwd:ROOT,encoding:'utf8'})
    result.tests.facts={pass:!diff&&flat('factNodes').every(f=>f.equal&&f.transform==='none'&&['normal','0px'].includes(f.tracking)),failures:flat('factNodes').filter(f=>!f.equal||f.transform!=='none'||!['normal','0px'].includes(f.tracking)),canonicalDiffEmpty:!diff}
    result.tests.targets={pass:!targetFails.length,failures:targetFails}
    result.tests.composedName={pass:result.silk.every(s=>s.pass),detail:result.silk}
    result.tests.phoneScroll={pass:ms.filter(m=>m.viewport.width<768).every(m=>m.scrollWidth<=m.viewport.width),phones:ms.filter(m=>m.viewport.width<768).map(m=>({viewport:m.viewport,scrollWidth:m.scrollWidth}))}
    result.tests.measures={pass:false,topLine:first.map(f=>({file:f.file,end:Math.max(f.measurement.side[0].x+f.measurement.side[0].width,...f.measurement.fusedMetrics.map(m=>m.hanInkRight))/f.measurement.u,limit:720,fused:f.measurement.fusedMetrics})),unitRange:second.map(f=>({file:f.file,units:f.measurement.overflow.map(r=>({title:r.title,bottom:(r.unit.y+r.unit.height)/f.measurement.u,limit:680,titleLines:r.titleLines}))})),narrowCells:narrow.map(f=>({file:f.file,budgetHeight:290*f.measurement.u,heights:f.measurement.records.map(r=>r.height)})),headCollisions:chromeHeadIntersections,reason:'Strict 490u sleeve and 310u header budgets; 290u narrow cells; 48u ABOUT overhang; literal viewport pinning. All failures and overflowing facts stay visible.'}
    result.routeAudit=[]
    for(const theme of ['dark','light']) for(const route of ['/','/?view=crate','/?record=songofmaka','/projects',...PROJECTS.map(p=>`/projects/${p.slug}`),'/about','/?ask=1','/summary']) {
      await page.goto('http://localhost:3000'+route,{waitUntil:'networkidle'});await page.evaluate(t=>{document.documentElement.dataset.theme=t;return document.fonts.ready},theme)
      result.routeAudit.push(await page.evaluate(route=>{const shown=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('.notes-visually-hidden');return {route,theme:document.documentElement.dataset.theme,notesLibrary:!!document.querySelector('.notes'),forbiddenParts:[...document.querySelectorAll('[data-part="head"],[data-part="groove"]')].filter(shown).length,deleted:[...document.querySelectorAll('body *')].filter(e=>shown(e)&&!e.children.length&&['ROLE','DATE','CATEGORY','STATUS','EMAIL'].includes(e.textContent.trim())).map(e=>e.textContent)}},route))
    }
    result.tests['A-3'].routes=result.routeAudit
    result.tests['A-3'].pass=result.tests['A-3'].summary.pass&&result.routeAudit.every(r=>r.notesLibrary&&!r.forbiddenParts&&!r.deleted.length)
    result.unverified.push('A-1 needs fresh reviewer attribution; no visual score assigned.','B-1 E5c/E6 and full cross-route chrome rollout are outside this prototype.','D-1/D-3 and painter tone floors/island removal are deferred; existing legacy painter remains.','C-2 measures byte-matched old plates only; recapture when the new plate manifest is delivered.','No production build requested or run.')
  } catch(e) {result.errors.push(e.stack||String(e))}
  finally {save();await browser.close()}
  console.log(JSON.stringify({out:OUT,renderer:result.renderer,frames:result.frames.length,crops:result.crops.length,tests:Object.fromEntries(Object.entries(result.tests).map(([k,v])=>[k,v.pass])),errors:result.errors},null,2))
  if(result.errors.length)process.exitCode=1
}
if (!AMENDMENT) main()
else amendmentMain()

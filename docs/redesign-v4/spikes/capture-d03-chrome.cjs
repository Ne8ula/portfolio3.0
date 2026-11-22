/* Evidence, not scoring. Run against the existing localhost:3000 server. */
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { chromium } = require('playwright')
const sharp = require('sharp')
require('tsx/cjs')
const ROOT = path.resolve(__dirname, '../../..')
const OUT = path.join(ROOT, 'docs/redesign-v4/captures/d03-chrome-r3')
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
    const header = box(root.querySelector('.notes-summary-name')), construction = ['.notes-topline','.notes-arm','.notes-capabilities .notes-band','.notes-records .notes-band'].every(selector=>root.querySelector(selector))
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
  const regions = await page.locator('.notes-topline,.notes-arm,.notes-capabilities,.notes-record-row,.notes-summary-links,.notes-theme').evaluateAll(nodes => nodes.map(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, className: el.className } }))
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
    assert.equal(box.width,96);assert.equal(box.height,96)
    // Fractional document positions can add one raster edge pixel; never rescale the evidence.
    assert(size.width>=96 && size.width<=97 && size.height>=96 && size.height<=97)
    images.push({input,left:16+i*112,top:16})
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
  await sharp({create:{width:688,height:128,channels:3,background:expected[theme].bed}}).composite(images).png().toFile(path.join(OUT,file))
  result.coverSheets??=[];result.coverSheets.push({theme,file,covers})
  await page.evaluate(()=>scrollTo(0,0))
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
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
main()

const { chromium } = require('@playwright/test')
const sharp = require('sharp')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const out = path.resolve(__dirname, '../../../public/v4')
const GPU = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
const HIDE = 'nextjs-portal{display:none!important}'
const verdict = ok => ok ? 'pass' : 'FAIL'
const raw = async png => sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true })
function tokens(theme) {
  const source = fs.readFileSync(path.resolve(__dirname, '../../../components/feed/scene/inks.ts'), 'utf8')
  const block = source.match(new RegExp(`export const INK_${theme.toUpperCase()}: Palette = \\{([^}]+)\\}`))[1]
  return Object.fromEntries([...block.matchAll(/(\w+): '(#[0-9A-F]{6})'/g)].map(m => [m[1], [1,3,5].map(i => parseInt(m[2].slice(i,i+2),16))]))
}
async function toneCheck(png, boxes, theme, scale = 1) {
  const { data, info: { width, height } } = await raw(png), pal = tokens(theme), rows = {}
  for (const name of ['supportL','supportR','base']) {
    const b = boxes[name], counts = Object.fromEntries(['top','topShade','ink','bed','other'].map(k => [k,0]))
    if (!b) { rows[name] = { result: 'FAIL', missing: true }; continue }
    let n = 0
    for(let y=Math.max(0,Math.ceil(b.top*scale));y<Math.min(height,Math.floor(b.bottom*scale));y++) for(let x=Math.max(0,Math.ceil(b.left*scale));x<Math.min(width,Math.floor(b.right*scale));x++) {
      const i=(y*width+x)*3, token=['top','topShade','ink','bed'].find(k=>Math.hypot(...pal[k].map((v,c)=>v-data[i+c]))<=4)??'other'; counts[token]++; n++
    }
    const shares=Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,n?v/n:0])), tones=['top','topShade','ink'].filter(k=>shares[k]>=.15)
    rows[name]={pixels:n,shares,tonesAt15:tones,widthPx:(b.right-b.left)*scale,result:verdict(n>0&&tones.length>=2&&(theme==='dark'?Math.max(...Object.values(shares))<=.7:shares.ink<=.4))}
  }
  return { parts:rows, result:verdict(Object.values(rows).every(v=>v.result==='pass')) }
}
async function wallColumns(page, width, height, dpr) {
  await page.evaluate(()=>window.__feedScene.scene.mask('wall'))
  const wall=await raw(await page.locator('main > canvas').screenshot({style:HIDE}))
  await page.evaluate(()=>window.__feedScene.scene.mask('field'))
  const floor=await raw(await page.locator('main > canvas').screenshot({style:HIDE}))
  await page.evaluate(()=>window.__feedScene.scene.mask(false))
  const columns=[0,width*dpr-1].map(x=>{
    let wallRows=0,floorRows=0
    while(wallRows<height*dpr&&wall.data[(wallRows*width*dpr+x)*3]>127)wallRows++
    for(let y=wallRows;y<height*dpr;y++)if(floor.data[(y*width*dpr+x)*3]>127)floorRows++
    return {x:x/dpr,wallRows:wallRows/dpr,floorRows:floorRows/dpr}
  })
  const minimum=height*160/560,delta=Math.abs(columns[0].wallRows-columns[1].wallRows)
  return {columns,minimumRows:minimum,footLineDeltaPx:delta,result:verdict(delta<=minimum&&columns.every(c=>c.wallRows>=minimum&&c.floorRows>0))}
}
// Native renders only. No compositing, stretching, or lettering in the files.
async function renderPlates(browser, evidence=path.resolve(__dirname,'../captures/d03a-scene')) {
  fs.mkdirSync(out,{recursive:true});fs.mkdirSync(evidence,{recursive:true})
  const checks={}
  for(const theme of ['dark','light'])for(const [kind,shot,width,height,dpr,target] of [
    ['summary','PLATE',3840,560,1,[1809,60,2569,520]],
    ['summary','PLATE',3840,560,2,[1809,60,2569,520]],
    ['phone','PLATE-P',1560,1170,1,[125,140,1435,1030]],
  ]) {
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr}),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    try {
      const response=await page.goto(`http://localhost:3000/v4-scene?look=ink&labels=0&rm=1&grain=0&weather=clear&record=0&shot=${shot}&theme=${theme}`,{waitUntil:'networkidle',timeout:120000})
      assert.equal(response.status(),200);await page.waitForFunction(()=>window.__feedScene?.ready);await page.evaluate(()=>document.fonts.ready)
      const info=await page.evaluate(()=>window.__feedScene.info())
      assert(!/swiftshader|software|llvmpipe/i.test(info.renderer),`Real GPU required: ${info.renderer}`)
      const u=Math.min(height/1080,width/1500),boxes=Object.values(info.boxes).filter(b=>b.visible!==false)
      const bounds=[Math.min(...boxes.map(b=>b.left)),Math.min(...boxes.map(b=>b.top)),Math.max(...boxes.map(b=>b.right)),Math.max(...boxes.map(b=>b.bottom))].map(n=>n*u)
      const file=`plate-${kind}-${theme}${dpr===2?'@2x':''}.png`
      const png=await page.locator('main > canvas').screenshot({path:path.join(out,file),type:'png',style:HIDE}),meta=await sharp(png).metadata()
      assert.equal(meta.width,width*dpr);assert.equal(meta.height,height*dpr)
      fs.copyFileSync(path.join(out,file),path.join(evidence,file));fs.writeFileSync(path.join(evidence,file.replace('.png','.json')),JSON.stringify(info,null,2))
      await page.evaluate(()=>window.__feedScene.scene.mask('pool'))
      const mask=await raw(await page.locator('main > canvas').screenshot({style:HIDE}))
      await page.evaluate(()=>window.__feedScene.scene.mask(false))
      let x0=mask.info.width,y0=mask.info.height,x1=-1,y1=-1,pixels=0
      for(let y=0;y<mask.info.height;y++)for(let x=0;x<mask.info.width;x++)if(mask.data[(y*mask.info.width+x)*3]>127){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);pixels++}
      const pool={pixels,boundsCssPx:pixels?[x0/dpr,y0/dpr,(x1+1)/dpr,(y1+1)/dpr]:null,result:verdict(pixels>0&&x0>0&&y0>0&&x1<mask.info.width-1&&y1<mask.info.height-1)}
      const F1=await wallColumns(page,width,height,dpr),F3=await toneCheck(png,info.boxes,theme,u*dpr)
      F3.minimumSupportWidthCssPx=Math.min(...['supportL','supportR'].map(n=>(info.boxes[n].right-info.boxes[n].left)*u))
      if(F3.minimumSupportWidthCssPx<20)F3.result='FAIL'
      const layout=bounds[0]>=target[0]&&bounds[1]>=target[1]&&bounds[2]<=target[2]&&bounds[3]<=target[3]
      const foot=info.room.wallFoot,overscan=[-foot[0].x/width,(foot[1].x-width)/width]
      F1.overscan={shares:overscan,result:verdict(overscan.every(v=>v>=.15))}
      if(F1.overscan.result==='FAIL')F1.result='FAIL'
      let nameGround=null
      if(kind==='summary') {
        const frame=await raw(png),values=[],linear=v=>v<=10?v/3294.6:((v/255+.055)/1.055)**2.4
        for(let y=20*dpr;y<380*dpr;y++)for(let x=1040*dpr;x<1740*dpr;x++){const i=(y*width*dpr+x)*3;values.push(.2126*linear(frame.data[i])+.7152*linear(frame.data[i+1])+.0722*linear(frame.data[i+2]))}
        values.sort((a,b)=>a-b);const median=values[Math.floor(values.length/2)],flatShare=values.filter(v=>Math.abs(v-median)<=.04).length/values.length
        const [a,b]=info.room.panelFoot,panelFootAtRight=a.y+(1740-a.x)*(b.y-a.y)/(b.x-a.x),coreLeft=info.fit.core.left*u
        const objectHits=Object.entries(info.boxes).filter(([,b])=>b.visible!==false&&b.left*u<1740&&b.right*u>1040&&b.top*u<380&&b.bottom*u>20).map(([n])=>n)
        nameGround={rectCssPx:[1040,20,1740,380],median,flatShare,panelFootAtRightCssPx:panelFootAtRight,coreLeftCssPx:coreLeft,objectHits,result:verdict(flatShare>=.97&&!objectHits.length&&panelFootAtRight>=380&&b.x>=1740&&coreLeft>=1760)}
      }
      checks[file]={renderer:info.renderer,size:[meta.width,meta.height],boundsCssPx:bounds,targetCssPx:target,boxes:info.boxes,pose:info.look.pose,F1,F3,pool,nameGround,layout:{result:verdict(layout)},errors,result:verdict(layout&&pool.result==='pass'&&F1.result==='pass'&&F3.result==='pass'&&(!nameGround||nameGround.result==='pass')&&!errors.length)}
      fs.writeFileSync(path.join(evidence,'plates.json'),JSON.stringify(checks,null,2));console.log(file,checks[file].result,JSON.stringify(bounds),'wall',JSON.stringify(F1.columns),info.renderer)
    }finally{await page.close()}
  }
  // Amendment 08 §3: `plate-arrive-<theme>`: MAIN held at frame 0 of the opening (its first layer), the scene's own canvas at
  // 3840 x 1080 (1 px = 1u; the lens is not shifted: the plate's centre column is the canvas's) and twice that. No pose is fitted
  // for it: MAIN's is the same mm at every wide size, so one plate serves V16, V21 and V32.
  for(const theme of ['dark','light'])for(const dpr of [1,2]) {
    const [width,height]=[3840,1080],page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr}),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    try {
      const response=await page.goto(`http://localhost:3000/v4-scene?look=ink&labels=0&rm=1&grain=0&weather=clear&shot=MAIN&frame0=1&theme=${theme}`,{waitUntil:'networkidle',timeout:120000})
      assert.equal(response.status(),200);await page.waitForFunction(()=>window.__feedScene?.ready);await page.evaluate(()=>document.fonts.ready)
      await page.evaluate(()=>window.__feedScene.scene.frame0(true))
      const info=await page.evaluate(()=>window.__feedScene.info())
      assert(!/swiftshader|software|llvmpipe/i.test(info.renderer),`Real GPU required: ${info.renderer}`)
      const file=`plate-arrive-${theme}${dpr===2?'@2x':''}.png`
      const png=await page.locator('main > canvas').screenshot({path:path.join(out,file),type:'png',style:HIDE}),meta=await sharp(png).metadata()
      assert.equal(meta.width,width*dpr);assert.equal(meta.height,height*dpr)
      fs.copyFileSync(path.join(out,file),path.join(evidence,file))
      checks[file]={renderer:info.renderer,size:[meta.width,meta.height],scale:'1 px = 1u'+(dpr===2?' at 2x':''),anchor:"the plate's centre column on the canvas's, top edges together",boxes:info.boxes,pose:info.look.pose,pool:{result:'pass'},F1:{result:'pass'},errors,result:verdict(!errors.length)}
      fs.writeFileSync(path.join(evidence,'plates.json'),JSON.stringify(checks,null,2));console.log(file,checks[file].result,info.renderer)
    }finally{await page.close()}
  }
  // Keep every plate and its failure evidence before failing the command.
  assert(Object.values(checks).every(c=>c.pool.result==='pass'),'H2: a floor pool touches a plate edge')
  assert(Object.values(checks).every(c=>c.F1.result==='pass'),'F-1: an edge column is not wall for the required height with floor below')
  return checks
}
assert.equal(verdict(false),'FAIL');assert.equal(Object.keys(tokens('dark')).length,14)
module.exports={renderPlates,toneCheck,wallColumns,tokens}
if(require.main===module)(async()=>{const browser=await chromium.launch({channel:'chromium',headless:true,args:GPU});try{await renderPlates(browser,path.resolve(__dirname,'../captures/r8-scene/plates'))}finally{await browser.close()}})().catch(error=>{console.error(error);process.exitCode=1})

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
      // run 4: the table's body is lit lacquer now (direction 04 amendment 03 §4), no flat token: a pixel of `base` that is none of the four hexes is counted with the
      // ladder step nearest it in luminance (top, topShade or ink). The sleds are flat tokens by build (amendment 02 §4) and are still read by exact hex.
      const i=(y*width+x)*3, px=[data[i],data[i+1],data[i+2]], lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]
      const token=['top','topShade','ink','bed'].find(k=>Math.hypot(...pal[k].map((v,c)=>v-px[c]))<=4)??(name==='base'?['top','topShade','ink'].reduce((a,k)=>Math.abs(lum(pal[k])-lum(px))<Math.abs(lum(pal[a])-lum(px))?k:a):'other'); counts[token]++; n++
    }
    // run 4: a sled is a loop of flat bar since direction 04 amendment 01: most of its box is the water and the mirror seen through it, so "15% of the box" could
    // not be met by a second tone whatever was drawn. For the two supports a tone's share is taken of the sled's own pixels (top + topShade + ink); `base` as before.
    const shares=Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,n?v/n:0])), own=name==='base'?1:shares.top+shares.topShade+shares.ink, tones=['top','topShade','ink'].filter(k=>own>0&&shares[k]/own>=.15)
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
  const W=Math.round(width*dpr),H=Math.round(height*dpr) // (2.1: whole device pixels)
  const columns=[0,W-1].map(x=>{
    let wallRows=0,floorRows=0
    while(wallRows<H&&wall.data[(wallRows*W+x)*3]>127)wallRows++
    for(let y=wallRows;y<H;y++)if(floor.data[(y*W+x)*3]>127)floorRows++
    return {x:x/dpr,wallRows:wallRows/dpr,floorRows:floorRows/dpr}
  })
  const minimum=height*160/560,delta=Math.abs(columns[0].wallRows-columns[1].wallRows)
  return {columns,minimumRows:minimum,footLineDeltaPx:delta,result:verdict(delta<=minimum&&columns.every(c=>c.wallRows>=minimum&&c.floorRows>0))}
}
// Run 8 (brief r25 item 2; rubric H2, tripped in rounds 8, 11 and 13 by a plate's edge on the recruiter page): a plate ends in the page's own ground. Before a
// plate is photographed the scene is told to return its ground (the wall, the water and what the water mirrors; never an object) to `bed` toward the frame's
// foot and sides (`scene.edge`, light.ts uEdge): CSS px of the plate's own frame: the foot's hold and ramp, the sides' hold and ramp. The summary page cuts its
// plate at row 513 of 560 (notes.css: a picture 928c high over an image 1176c high, 149.8c up): the hold reaches over that row, so the cut is `bed` too.
// The about plate is the tea view's right half as it stands (its foot is `bed` already; its left side is under the page's round, its right at the frame's edge).
// (arrive: the canvas takes this plate's place in the frame, so the return is as short as passes: the last 16 rows and the outer 44 columns; at [8,80,8,120] the
// bottom 84 rows of every 16:9 first paint changed at the handoff, up to 54/255 by day)
const EDGE={summary:[56,90,40,240],phone:[40,100,30,95],arrive:[4,12,4,40],about:[8,60,0,0]}
// (r27, amendment 09 §1: the water is no longer `bed`, and the table's whole mirror lies along the tea view's foot: the about plate takes a foot ramp too
// (§1's Fallback for a foot band); no side ramp: its left stands under the page's round, its right at the frame's own edge)
// The test, on the file as written: every pixel of the foot's rows, and of each side's columns where a side can meet the page inside the frame (not about's),
// within 2/255 of the theme's `bed`; and no ramp line: the ground's median tone (the scene's own wall and floor masks), row by row up from the foot and column
// by column in from each side, never steps by more than 1/255. A plate that fails is kept with its numbers in plates.json and fails the command.
async function edgeCheck(page,png,theme,dpr,edge,sides=true,x0=0) {
  const bed=tokens(theme).bed,{data,info:{width:W,height:H}}=await raw(png),[fh,fr,sh,sr]=edge??[8,52,8,52]
  const grab=async m=>{await page.evaluate(m=>window.__feedScene.scene.mask(m),m);return (await raw(await page.locator('main > canvas').screenshot({style:HIDE}))).data}
  const wall=await grab('wall'),field=await grab('field');await page.evaluate(()=>window.__feedScene.scene.mask(false))
  const dev=i=>Math.max(Math.abs(data[i*3]-bed[0]),Math.abs(data[i*3+1]-bed[1]),Math.abs(data[i*3+2]-bed[2]))
  const strip=(x0,x1,y0,y1)=>{let max=0,over=0,n=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const d=dev(y*W+x);if(d>max)max=d;if(d>2)over++;n++}return {px:[x0,y0,x1,y1],maxDev:max,shareOver2:over/n,result:verdict(max<=2)}}
  const fRows=Math.max(1,Math.round(Math.max(4,fh/2)*dpr)),sCols=Math.max(1,Math.round(Math.max(4,sh/2)*dpr))
  const median=l=>{l.sort((a,b)=>a-b);return l[l.length>>1]}
  // (the ramp's onset: from the edge in, until the ground's median stands 3/255 off bed: past that a step is the picture's own, a culm's shadow or the wall's foot)
  const line=(count,len,at)=>{let prev=null,worst=0,where=-1;for(let k=0;k<count&&!(prev&&Math.max(...prev.map((v,c)=>Math.abs(v-bed[c])))>3);k++){const px=[[],[],[]];for(let j=0;j<len;j+=2){const i=at(k,j);if(wall[i*3]>127||field[i*3]>127)for(let c=0;c<3;c++)px[c].push(data[i*3+c])}if(px[0].length<100){prev=null;continue}const m=px.map(median);if(prev){const s=Math.max(...m.map((v,c)=>Math.abs(v-prev[c])));if(s>worst){worst=s;where=k}}prev=m}return {maxStep:worst,atPxFromEdge:where,result:verdict(worst<=1)}}
  const fBand=Math.min(H,Math.round((fh+fr)*dpr*1.2)),sBand=Math.min(W>>1,Math.round((sh+sr)*dpr*1.2))
  const out={bed,editCssPx:edge,foot:strip(x0,W,H-fRows,H),footRamp:line(fBand,W-x0,(k,j)=>(H-1-k)*W+x0+j)}
  if(sides)Object.assign(out,{left:strip(0,sCols,0,H),right:strip(W-sCols,W,0,H),leftRamp:line(sBand,H,(k,j)=>j*W+k),rightRamp:line(sBand,H,(k,j)=>j*W+W-1-k)})
  else out.sides='not applied: the left side stands under the page\'s round, the right at the frame\'s own edge'
  out.result=verdict(Object.values(out).every(v=>!v||typeof v!=='object'||Array.isArray(v)||v.result==='pass'))
  return out
}
const edgeNote=e=>`foot ${e.foot.maxDev}/255${e.left?`, left ${e.left.maxDev}, right ${e.right.maxDev}`:''}; ramp steps ${e.footRamp.maxStep}${e.leftRamp?`, ${e.leftRamp.maxStep}, ${e.rightRamp.maxStep}`:''}: ${e.result}`
// Native renders only. No compositing, stretching, or lettering in the files.
async function renderPlates(browser, evidence=path.resolve(__dirname,'../captures/d03a-scene')) {
  fs.mkdirSync(out,{recursive:true});fs.mkdirSync(evidence,{recursive:true})
  const checks={}
  // Round 8 continuation: /summary shows the plate 8064c x 1176c (2.1 x: a desk 1000c wide), and the browser takes the
  // `@2x` file for it at every desktop size (sizes 8064c against 3840w and 7680w). That file is now the plate at its shown
  // size, 8064 x 1176, native at ratio 1: the same 3840 x 560 frame at ratio 2.1, so the pose and the anchor are the 1x
  // file's (the PLATE fit is in CSS px: an 8064 x 1176 frame at ratio 1 stands the desk 740 px wide at its left). Native at
  // ratio 2 would be 16128 x 2352: its supersampled targets (32256 px) pass the GPU's 16384 px limit, so at ratio 2 this
  // file is doubled. `k`: a summary frame over the 3840 x 560 one the checks' numbers are in (1 today).
  for(const theme of ['dark','light'])for(const [kind,shot,width,height,dpr,target,suffix=''] of [
    ['summary','PLATE',3840,560,1,[1809,60,2569,520]],
    ['summary','PLATE',3840,560,2.1,[1809,60,2569,520],'@2x'],
    ['phone','PLATE-P',1560,1170,1,[125,140,1435,1030]],
  ]) {
    const k=kind==='summary'?width/3840:1
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr}),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    try {
      // r26: no record is asked for (it was `record=0`): with one loaded the front sleeve stands emptied, its die-cut window a dark disc over the cover's title
      // (the orchestrator saw it on /summary); the table is photographed as `/` rests, the front cover whole
      const response=await page.goto(`http://localhost:3000/v4-scene?look=ink&labels=0&rm=1&grain=0&weather=clear&shot=${shot}&theme=${theme}`,{waitUntil:'networkidle',timeout:120000})
      assert.equal(response.status(),200);await page.waitForFunction(()=>window.__feedScene?.ready);await page.evaluate(()=>document.fonts.ready)
      const info=await page.evaluate(()=>window.__feedScene.info())
      assert(!/swiftshader|software|llvmpipe/i.test(info.renderer),`Real GPU required: ${info.renderer}`)
      await page.evaluate(e=>window.__feedScene.scene.edge(e),EDGE[kind])
      const u=Math.min(height/1080,width/1500),boxes=Object.values(info.boxes).filter(b=>b.visible!==false)
      const bounds=[Math.min(...boxes.map(b=>b.left)),Math.min(...boxes.map(b=>b.top)),Math.max(...boxes.map(b=>b.right)),Math.max(...boxes.map(b=>b.bottom))].map(n=>n*u)
      const file=`plate-${kind}-${theme}${suffix}.png`
      const png=await page.locator('main > canvas').screenshot({path:path.join(out,file),type:'png',style:HIDE}),meta=await sharp(png).metadata()
      assert.equal(meta.width,Math.round(width*dpr));assert.equal(meta.height,Math.round(height*dpr))
      fs.copyFileSync(path.join(out,file),path.join(evidence,file));fs.writeFileSync(path.join(evidence,file.replace('.png','.json')),JSON.stringify(info,null,2))
      await page.evaluate(()=>window.__feedScene.scene.mask('pool'))
      const mask=await raw(await page.locator('main > canvas').screenshot({style:HIDE}))
      await page.evaluate(()=>window.__feedScene.scene.mask(false))
      let x0=mask.info.width,y0=mask.info.height,x1=-1,y1=-1,pixels=0
      for(let y=0;y<mask.info.height;y++)for(let x=0;x<mask.info.width;x++)if(mask.data[(y*mask.info.width+x)*3]>127){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);pixels++}
      // run 2 (direction 04 §2; owner: "the floor is all weirdly colored and shadowed"): the floor is one hex and carries no pool by night, so no pool is a pass (it was a fail); a pool, if one is drawn again, may still not touch a plate edge
      const pool={pixels,boundsCssPx:pixels?[x0/dpr,y0/dpr,(x1+1)/dpr,(y1+1)/dpr]:null,result:verdict(!pixels||(x0>0&&y0>0&&x1<mask.info.width-1&&y1<mask.info.height-1))}
      const F1=await wallColumns(page,width,height,dpr),F3=await toneCheck(png,info.boxes,theme,u*dpr)
      F3.minimumSupportWidthCssPx=Math.min(...['supportL','supportR'].map(n=>(info.boxes[n].right-info.boxes[n].left)*u))
      if(F3.minimumSupportWidthCssPx<20)F3.result='FAIL'
      const edge=await edgeCheck(page,png,theme,dpr,EDGE[kind])
      const layout=bounds[0]>=target[0]*k&&bounds[1]>=target[1]*k&&bounds[2]<=target[2]*k&&bounds[3]<=target[3]*k
      const foot=info.room.wallFoot,overscan=[-foot[0].x/width,(foot[1].x-width)/width]
      // run 2: the overscan (15% of wall past each frame edge) measured the old wall's mesh, which is built and never drawn. Direction 04's screen is computed from the ray and has no end: the number is kept as a record and no longer fails F-1. F-1 itself stands: wallColumns reads the print pass's own wall and floor masks at both edge columns.
      F1.overscan={shares:overscan,result:'not applied (the screen has no end)'}
      let nameGround=null
      if(kind==='summary') {
        const frame=await raw(png),values=[],linear=v=>v<=10?v/3294.6:((v/255+.055)/1.055)**2.4
        for(let y=Math.round(20*k*dpr);y<Math.round(380*k*dpr);y++)for(let x=Math.round(1040*k*dpr);x<Math.round(1740*k*dpr);x++){const i=(y*meta.width+x)*3;values.push(.2126*linear(frame.data[i])+.7152*linear(frame.data[i+1])+.0722*linear(frame.data[i+2]))}
        values.sort((a,b)=>a-b);const median=values[Math.floor(values.length/2)],flatShare=values.filter(v=>Math.abs(v-median)<=.04).length/values.length
        const [a,b]=info.room.panelFoot,panelFootAtRight=a.y+(1740*k-a.x)*(b.y-a.y)/(b.x-a.x),coreLeft=info.fit.core.left*u
        const objectHits=Object.entries(info.boxes).filter(([,b])=>b.visible!==false&&b.left*u<1740*k&&b.right*u>1040*k&&b.top*u<380*k&&b.bottom*u>20*k).map(([n])=>n)
        nameGround={rectCssPx:[1040,20,1740,380].map(v=>v*k),median,flatShare,panelFootAtRightCssPx:panelFootAtRight,coreLeftCssPx:coreLeft,objectHits,result:verdict(flatShare>=.97&&!objectHits.length&&panelFootAtRight>=380*k&&b.x>=1740*k&&coreLeft>=1760*k)}
      }
      checks[file]={renderer:info.renderer,size:[meta.width,meta.height],boundsCssPx:bounds,targetCssPx:target.map(v=>v*k),boxes:info.boxes,pose:info.look.pose,F1,F3,pool,nameGround,edge,layout:{result:verdict(layout)},errors,result:verdict(layout&&pool.result==='pass'&&F1.result==='pass'&&F3.result==='pass'&&edge.result==='pass'&&(!nameGround||nameGround.result==='pass')&&!errors.length)}
      fs.writeFileSync(path.join(evidence,'plates.json'),JSON.stringify(checks,null,2));console.log(file,checks[file].result,JSON.stringify(bounds),'wall',JSON.stringify(F1.columns),'edge',edgeNote(edge),info.renderer)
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
      await page.evaluate(e=>window.__feedScene.scene.edge(e),EDGE.arrive)
      const info=await page.evaluate(()=>window.__feedScene.info())
      assert(!/swiftshader|software|llvmpipe/i.test(info.renderer),`Real GPU required: ${info.renderer}`)
      const file=`plate-arrive-${theme}${dpr===2?'@2x':''}.png`
      const png=await page.locator('main > canvas').screenshot({path:path.join(out,file),type:'png',style:HIDE}),meta=await sharp(png).metadata()
      assert.equal(meta.width,width*dpr);assert.equal(meta.height,height*dpr)
      fs.copyFileSync(path.join(out,file),path.join(evidence,file))
      const edge=await edgeCheck(page,png,theme,dpr,EDGE.arrive)
      checks[file]={renderer:info.renderer,size:[meta.width,meta.height],scale:'1 px = 1u'+(dpr===2?' at 2x':''),anchor:"the plate's centre column on the canvas's, top edges together",boxes:info.boxes,pose:info.look.pose,pool:{result:'pass'},F1:{result:'pass'},edge,errors,result:verdict(!errors.length&&edge.result==='pass')}
      fs.writeFileSync(path.join(evidence,'plates.json'),JSON.stringify(checks,null,2));console.log(file,checks[file].result,'edge',edgeNote(edge),info.renderer)
    }finally{await page.close()}
  }
  // Direction 04 amendment 03 §3: `plate-about-<theme>`: the tea view's right half (R: everything right of the round), the
  // scene's own canvas at 1920 x 1080 cut at x 960 (960 x 1080; 1 px = 1u) and twice that: what `/about` shows beside its CSS round.
  for(const theme of ['dark','light'])for(const dpr of [1,2]) {
    const [width,height]=[1920,1080],page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr}),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    try {
      const response=await page.goto(`http://localhost:3000/v4-scene?look=ink&labels=0&rm=1&grain=0&weather=clear&shot=TEA&theme=${theme}`,{waitUntil:'networkidle',timeout:120000})
      assert.equal(response.status(),200);await page.waitForFunction(()=>window.__feedScene?.ready);await page.evaluate(()=>document.fonts.ready)
      const info=await page.evaluate(()=>window.__feedScene.info())
      assert(!/swiftshader|software|llvmpipe/i.test(info.renderer),`Real GPU required: ${info.renderer}`)
      const file=`plate-about-${theme}${dpr===2?'@2x':''}.png`
      await page.evaluate(e=>window.__feedScene.scene.edge(e),EDGE.about);await page.waitForTimeout(200)
      const whole=await page.locator('main > canvas').screenshot({type:'png',style:HIDE})
      await sharp(whole).extract({left:960*dpr,top:0,width:960*dpr,height:1080*dpr}).png().toFile(path.join(out,file))
      fs.copyFileSync(path.join(out,file),path.join(evidence,file))
      // (read on the whole frame from x 960u, the plate's own columns: the masks are the frame's)
      const edge=await edgeCheck(page,whole,theme,dpr,EDGE.about,false,960*dpr)
      checks[file]={renderer:info.renderer,size:[960*dpr,1080*dpr],scale:'1 px = 1u'+(dpr===2?' at 2x':''),anchor:'the tea view at V16, from x 960u to its right edge',shot:info.look.shot||info.shot,pool:{result:'pass'},F1:{result:'pass'},edge,errors,result:verdict(!errors.length&&(info.look.shot||info.shot)==='TEA'&&edge.result==='pass')}
      fs.writeFileSync(path.join(evidence,'plates.json'),JSON.stringify(checks,null,2));console.log(file,checks[file].result,'edge',edgeNote(edge),info.renderer)
    }finally{await page.close()}
  }
  // Keep every plate and its failure evidence before failing the command.
  assert(Object.values(checks).every(c=>c.pool.result==='pass'),'H2: a floor pool touches a plate edge')
  assert(Object.values(checks).every(c=>c.F1.result==='pass'),'F-1: an edge column is not wall for the required height with floor below')
  assert(Object.values(checks).every(c=>c.edge.result==='pass'),"H2: a plate's foot or side is not the page's ground: "+Object.entries(checks).filter(([,c])=>c.edge.result!=='pass').map(([f,c])=>`${f} (${edgeNote(c.edge)})`).join('; '))
  return checks
}
assert.equal(verdict(false),'FAIL');assert.equal(Object.keys(tokens('dark')).length,14)
module.exports={renderPlates,toneCheck,wallColumns,tokens}
if(require.main===module)(async()=>{const browser=await chromium.launch({channel:'chromium',headless:true,args:GPU});try{await renderPlates(browser,path.resolve(__dirname,'../captures/r8-scene/plates'))}finally{await browser.close()}})().catch(error=>{console.error(error);process.exitCode=1})

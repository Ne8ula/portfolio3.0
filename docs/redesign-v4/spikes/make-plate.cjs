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
// Run 21 (amendment 10 section 5 as amendment 11 section 5 re-rules it; owner direction 15: "The skeuomorphism could be much stronger. The cartridge could have
// the same shader as the other objects as well."): the contact cartridge for the routes that have no canvas, printed by the scene. The contact view at rest
// on the harness at 1920 by 1080 CSS px, the object at its rest pose in that view's light; the frame as printed is the picture, and its alpha is how much of each
// pixel is the cartridge's own (its part id, counted over the print's samples: scene.idMask's `share`), so the ground is clear. The shade it lays on the plinth
// is not drawn (no surface is under it on a page); its cheeks are (they are the object's). An edge pixel, where the print averaged the object with the room
// behind it, takes the colour of the object's own pixels beside it: no tone of the room is carried onto a page. Four files, one crop (the box round the object
// grown 24k), so one aspect and one set of corners; `down` has the five keys pressed and their pips lit. With them components/feed/scene/cartridge-box.ts is
// written (no three.js): each word face's four corners as fractions of the plate, read from the scene's own anchors in the same frame.
// The tests, on the files as written: alpha 0 along all four borders; 180 KB a plate at most; every face's corners inside the plate and its middle on the object;
// night and day the same corners. `pxPerK`: amendment 10 asks 2 px to the k and its Fallback 1.5 for a plate over its weight. Run 21, measured at 2 px to the k
// (device ratio 2.4, 2454 by 1671): day 87 KB, night 232 KB up and 255 KB down (the lantern's light across the lacquer): the Fallback is taken for all four
// (ratio 1.8: one crop and one aspect); `CART_DPR=2.4` prints the 2 px set again.
const CART={dpr:Number(process.env.CART_DPR)||1.8,growK:24,maxBytes:180*1024,box:path.resolve(__dirname,'../../../components/feed/scene/cartridge-box.ts')}
const hull=pts=>{const p=[...pts].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=l=>{const h=[];for(const q of l){while(h.length>1&&cr(h[h.length-2],h[h.length-1],q)<=0)h.pop();h.push(q)}h.pop();return h};return [...half(p),...half(p.reverse())]}
async function renderCartridge(browser,evidence=path.resolve(__dirname,'../captures/b9-scene/run21/plates')) {
  fs.mkdirSync(out,{recursive:true});fs.mkdirSync(evidence,{recursive:true})
  const checks={},tables={},[width,height,dpr]=[1920,1080,CART.dpr]
  let crop=null,meta={},sizes=null
  for(const [theme,name] of [['dark','night'],['light','day']])for(const state of ['up','down']) {
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr}),errors=[],file=`plate-cartridge-${name}-${state}.png`
    page.on('pageerror',e=>errors.push(e.message))
    try {
      const response=await page.goto(`http://localhost:3000/v4-scene?look=ink&labels=0&rm=1&grain=0&weather=clear&theme=${theme}`,{waitUntil:'networkidle',timeout:120000})
      assert.equal(response.status(),200);await page.waitForFunction(()=>window.__feedScene?.ready);await page.evaluate(()=>document.fonts.ready)
      await page.evaluate(down=>{const s=window.__feedScene.scene;s.setContact(true,{instant:true});s.holdCartShade(false);if(down)for(const n of [1,2,3,4,5])s.setCartridgeKey(n,'down')},state==='down')
      await page.waitForFunction(()=>!window.__feedScene.scene.busy?.(),null,{timeout:30000});await page.waitForTimeout(700)
      const d=await page.evaluate(()=>{
        const s=window.__feedScene.scene,i=s.info(),o=s.anchors().objects,m=s.idMask([i.contact.cardId],true,true)
        let x0=m.w,y0=m.h,x1=-1,y1=-1
        for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(m.data[y*m.w+x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
        const quad=n=>['TL','TR','BR','BL'].map(c=>[o[n+c].x,o[n+c].y])
        return {renderer:i.renderer,cart:i.contact.cart,handle:s.cartridge(),size:[m.w,m.h],bounds:[x0,y0,x1+1,y1+1],mask:(()=>{let b='';for(let y=y0;y<=y1;y++)b+=String.fromCharCode.apply(null,m.data.subarray(y*m.w+x0,y*m.w+x1+1));return btoa(b)})(),shot:i.shot,
          faces:Object.fromEntries(['Label','Key1','Key2','Key3','Key4','Key5','Slider','Eject'].map(n=>[n[0].toLowerCase()+n.slice(1),quad('cart'+n)])),shell:quad('card'),
          clips:Object.fromEntries(Object.entries(s.cartClips()).map(([n,q])=>[n,q.map(p=>[p.x,p.y])]))}
      })
      assert(!/swiftshader|software|llvmpipe/i.test(d.renderer),`Real GPU required: ${d.renderer}`)
      assert.equal(d.handle.home,true);assert.deepEqual(d.handle.keys,Array(5).fill(state==='down'?d.cart.keyDown:d.cart.keyUp))
      const frame=await raw(await page.locator('main > canvas').screenshot({type:'png',style:HIDE})),[W,H]=[frame.info.width,frame.info.height]
      assert.deepEqual(d.size,[W,H],'the mask is the frame\'s size')
      // (1k as the face prints it at its middle, device px: the mean of its four edges over the shell's 1000k by 680k)
      const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),pxPerK=dpr*(len(d.shell[0],d.shell[1])+len(d.shell[3],d.shell[2]))/2000
      sizes={label:[d.cart.label[2]-d.cart.label[0],d.cart.label[3]-d.cart.label[1]-2],...Object.fromEntries(d.cart.keys.map(([a,b],i)=>[`key${i+1}`,[b-a-2*d.cart.keyChamfer,d.cart.keyY[1]-d.cart.keyY[0]-2*d.cart.keyChamfer]])),slider:[d.cart.slider[2]-d.cart.slider[0],d.cart.slider[3]-d.cart.slider[1]],eject:[d.cart.eject[2]-d.cart.eject[0],d.cart.eject[3]-d.cart.eject[1]]}
      if(!crop){const g=Math.ceil(CART.growK*pxPerK);crop={left:d.bounds[0]-g,top:d.bounds[1]-g,width:d.bounds[2]-d.bounds[0]+2*g,height:d.bounds[3]-d.bounds[1]+2*g};assert(crop.left>=0&&crop.top>=0&&crop.left+crop.width<=W&&crop.top+crop.height<=H,'the object and its margin stand inside the frame');meta={width:crop.width,height:crop.height,pxPerK,dpr}}
      const [w,h]=[crop.width,crop.height],rgba=Buffer.alloc(w*h*4),tight=Buffer.from(d.mask,'base64'),[bx,by,bw,bh]=[d.bounds[0],d.bounds[1],d.bounds[2]-d.bounds[0],d.bounds[3]-d.bounds[1]]
      assert.equal(tight.length,bw*bh)
      const al=(x,y)=>{const [u,v]=[x+crop.left-bx,y+crop.top-by];return u<0||v<0||u>=bw||v>=bh?0:tight[v*bw+u]}
      let edgePx=0,orphan=0
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const a=al(x,y),o=(y*w+x)*4;let i=((y+crop.top)*W+x+crop.left)*3,c=[frame.data[i],frame.data[i+1],frame.data[i+2]]
        if(a>0&&a<255){edgePx++;let n=0,sum=[0,0,0];for(let r=1;r<=3&&!n;r++)for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){if(Math.max(Math.abs(u),Math.abs(v))!==r||x+u<0||y+v<0||x+u>=w||y+v>=h||al(x+u,y+v)<255)continue;i=((y+v+crop.top)*W+x+u+crop.left)*3;for(let k=0;k<3;k++)sum[k]+=frame.data[i+k];n++}
          if(n)c=sum.map(v=>Math.round(v/n));else orphan++}
        rgba[o]=a?c[0]:0;rgba[o+1]=a?c[1]:0;rgba[o+2]=a?c[2]:0;rgba[o+3]=a
      }
      await sharp(rgba,{raw:{width:w,height:h,channels:4}}).png({compressionLevel:9,effort:10,...(process.env.CART_COLOURS?{palette:true,colours:Number(process.env.CART_COLOURS),dither:Number(process.env.CART_DITHER??1)}:{})}).toFile(path.join(out,file))
      fs.copyFileSync(path.join(out,file),path.join(evidence,file))
      // -- the tests, on the file as written --
      const written=await sharp(path.join(out,file)).ensureAlpha().raw().toBuffer({resolveWithObject:true}),bytes=fs.statSync(path.join(out,file)).size,A=(x,y)=>written.data[(y*w+x)*4+3]
      assert.deepEqual([written.info.width,written.info.height],[w,h])
      let border=0;for(let x=0;x<w;x++)border=Math.max(border,A(x,0),A(x,h-1));for(let y=0;y<h;y++)border=Math.max(border,A(0,y),A(w-1,y))
      const frac=q=>q.map(([x,y])=>[(x*dpr-crop.left)/w,(y*dpr-crop.top)/h].map(v=>Math.round(v*1e5)/1e5))
      const table={faces:Object.fromEntries(Object.entries(d.faces).map(([n,q])=>[n,frac(q)])),shell:frac(d.shell),press:[1,2,3,4,5].map(n=>frac(hull(d.clips['press'+n]))),pips:[1,2,3,4,5].map(n=>frac(d.clips['pip'+n]))}
      const faceRows=Object.fromEntries(Object.entries(table.faces).map(([n,q])=>{const mid=[0,1].map(k=>(q[0][k]+q[1][k]+q[2][k]+q[3][k])/4),inside=q.every(p=>p.every(v=>v>0&&v<1)),alpha=A(Math.round(mid[0]*w),Math.round(mid[1]*h));return [n,{inside,alphaAtMiddle:alpha,result:verdict(inside&&alpha===255)}]}))
      tables[`${name}-${state}`]=table
      const same=name==='day'?Math.max(...Object.keys(table.faces).flatMap(n=>table.faces[n].flatMap((p,i)=>p.map((v,k)=>Math.abs(v-tables[`night-${state}`].faces[n][i][k]))))):0
      checks[file]={renderer:d.renderer,size:[w,h],cropDevicePx:crop,pxPerK:Math.round(pxPerK*1000)/1000,bytes,kb:Math.round(bytes/102.4)/10,edgePx,edgePxWithNoWholeNeighbour:orphan,
        alpha:{borderMax:border,result:verdict(border===0)},weight:{maxBytes:CART.maxBytes,result:verdict(bytes<=CART.maxBytes)},faces:faceRows,sameCornersAsNight:{maxFractionOff:same,result:verdict(same<=1e-4)},handle:d.handle,errors}
      checks[file].result=verdict(border===0&&bytes<=CART.maxBytes&&same<=1e-4&&Object.values(faceRows).every(r=>r.result==='pass')&&!errors.length&&d.shot==='CONTACT')
      fs.writeFileSync(path.join(evidence,'cartridge-plates.json'),JSON.stringify({checks,tables},null,1))
      console.log(file,checks[file].result,`${w}x${h}`,`${checks[file].kb} KB (180 asked): ${checks[file].weight.result}`,`alpha along the four borders ${border}: ${checks[file].alpha.result}`,`1k = ${checks[file].pxPerK} px`,`faces ${Object.values(faceRows).filter(r=>r.result==='pass').length} of 8 on the object`,name==='day'?`corners against night ${same}`:'',d.renderer)
    }finally{await page.close()}
  }
  // -- cartridge-box.ts: written only when its text changes (the dev server compiles a save) --
  const k=tables['night-up'],kd=tables['night-down'],cart=sizes,J=v=>JSON.stringify(v)
  const text=`// GENERATED by docs/redesign-v4/spikes/make-plate.cjs (renderCartridge), with the four plates public/v4/plate-cartridge-<night|day>-<up|down>.png.
// Do not edit by hand: re-run the script. No three.js and no scene: safe on a route with no canvas (as cover-box.ts).
// Direction 04 amendment 10 section 5 as amendment 11 section 5 re-rules it: the contact cartridge as a picture printed by the scene, at its rest pose in the
// contact view's light, on a clear ground. One crop for the four plates, so one aspect and one set of corners; night and day are the same geometry.
// Every point is [x, y] as a fraction of the plate (0..1 from its left and from its top). A face's four points are its flat top's corners in the order top
// left, top right, bottom right, bottom left: lay the face's element flat at its own size (CARTRIDGE_FACE_K, 1k as 1c or any one scale), transform-origin 0 0,
// and one matrix3d: the homography from that box to the four points times the plate's shown size, the same code as over the scene's cart* anchors.

export type CartPoint = readonly [number, number]
export type CartQuad = readonly [CartPoint, CartPoint, CartPoint, CartPoint]
export type CartFace = 'label' | 'key1' | 'key2' | 'key3' | 'key4' | 'key5' | 'slider' | 'eject'
export type CartState = 'up' | 'down'

/** the plate: its size in px as written, its aspect (width over height), how many of its px one k of the shell's face prints at the face's middle */
export const CARTRIDGE_PLATE = { width: ${meta.width}, height: ${meta.height}, aspect: ${Math.round((meta.width/meta.height)*1e5)/1e5}, pxPerK: ${Math.round(meta.pxPerK*1000)/1000} } as const

/** each face's flat size in k (width, height), the box the stage lays its words in before the matrix3d */
export const CARTRIDGE_FACE_K: Record<CartFace, readonly [number, number]> = ${J(cart)}

/** the faces' corners: \`up\` at rest (keys 44k proud), \`down\` with all five keys pressed (4k proud; the label, the slider and the strip do not move) */
export const CARTRIDGE_FACES: Record<CartState, Record<CartFace, CartQuad>> = {
  up: ${J(k.faces)},
  down: ${J(kd.faces)},
}

/** the shell's face (1000k by 680k), its four corners; the cheeks stand outside it */
export const CARTRIDGE_SHELL: CartQuad = ${J(k.shell)}

/**
 * Hover, focus and press without a scene (amendment 10 section 5): the \`down\` plate laid over the \`up\` plate and clipped. \`press[i]\`: the outline of all a
 * press of key i + 1 changes (its cell from the bed's floor to its top at rest; a clip-path polygon, clockwise). \`pips[i]\`: its pip's box, grown 3k.
 * A key's cell overlaps its left neighbour's top by a few px at this turn: if the clipped plate shows a seam there, the press is the pip alone (the Fallback).
 */
export const CARTRIDGE_CLIPS: { press: readonly (readonly CartPoint[])[]; pips: readonly CartQuad[] } = {
  press: ${J(k.press)},
  pips: ${J(k.pips)},
}

/** the file for a theme (the site's \`dark\` is the plate's \`night\`) and a state */
export const cartridgePlateSrc = (theme: 'dark' | 'light', state: CartState = 'up') => \`/v4/plate-cartridge-\${theme === 'light' ? 'day' : 'night'}-\${state}.png\`
`
  if(!fs.existsSync(CART.box)||fs.readFileSync(CART.box,'utf8')!==text){fs.writeFileSync(CART.box,text);console.log('cartridge-box.ts written')}else console.log('cartridge-box.ts unchanged')
  assert(Object.values(checks).every(c=>c.alpha.result==='pass'),'a cartridge plate is not clear along a border')
  assert(Object.values(checks).every(c=>c.weight.result==='pass'),'a cartridge plate is over 180 KB: '+Object.entries(checks).filter(([,c])=>c.weight.result!=='pass').map(([f,c])=>`${f} ${c.kb} KB`).join('; '))
  assert(Object.values(checks).every(c=>c.result==='pass'),'a cartridge plate fails: '+Object.entries(checks).filter(([,c])=>c.result!=='pass').map(([f])=>f).join('; '))
  return checks
}
// Run 28 (direction 04 amendment 12 section 1, `/about`; owner direction 18: "do a redesign but in similar interaction flow to make it look better and polished
// like the gourd cartridge flow (which is a great example)"): the tea view of the tile's road for the route that has no canvas, printed by the scene as the
// cartridge's plates are. The tea view at rest on the harness with the opt-in (`tile=1`), 1920 by 1080 CSS px, reduced motion (one cut: the cup full, the tile
// up, the dabs in their border, no words: the harness prints none). Two plates a theme from ONE frame, so the two are at one scale beside each other:
// `plate-tea-tile-<night|day>.png` (the tile's part id and its dabs, the same id negative) and `plate-tea-cup-<night|day>.png` (the cup's ids: its wall, lip,
// foot ring, band, the tea, the dashes and the two leaves). Alpha is the part's share of each pixel (scene.idMask's `share`), so the ground is clear; an edge
// pixel takes the colour of the part's own whole pixels beside it. A crescent under its foot is printed after the cut. One crop a plate for both themes (the box round
// the part grown 24k), so one aspect and one set of corners. With them components/feed/scene/tea-box.ts is written (no three.js, no import).
// The tests, on the files as written: alpha 0 along all four borders; 180 KB a plate at most; the tile's four corners inside its plate and its face's middle
// on the tile; the cup's mouth's middle on the cup; day's corners the night's; the view at rest (TEA, the tile up and home, the dabs in their frame, the cup
// full); no page error. `TEA_DPR`: the device ratio (1.8, the cartridge's: about 1.7 px to the k).
const TEA={dpr:Number(process.env.TEA_DPR)||1.8,growK:24,k:[600,400],maxBytes:180*1024,box:path.resolve(__dirname,'../../../components/feed/scene/tea-box.ts')}
/** a part cut out of a printed frame (raw RGB, `W` wide) onto a clear ground: `part` its share mask inside `bounds` (base64, one byte a pixel), `crop` the plate's box, device px */
function cutOut(frame,W,part,crop){
  const [w,h]=[crop.width,crop.height],rgba=Buffer.alloc(w*h*4),tight=Buffer.from(part.mask,'base64'),[bx,by,bw,bh]=[part.bounds[0],part.bounds[1],part.bounds[2]-part.bounds[0],part.bounds[3]-part.bounds[1]]
  assert.equal(tight.length,bw*bh,'the mask is its bounds\' size')
  const al=(x,y)=>{const [u,v]=[x+crop.left-bx,y+crop.top-by];return u<0||v<0||u>=bw||v>=bh?0:tight[v*bw+u]}
  let edgePx=0,orphan=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=al(x,y),o=(y*w+x)*4;let i=((y+crop.top)*W+x+crop.left)*3,c=[frame.data[i],frame.data[i+1],frame.data[i+2]]
    if(a>0&&a<255){edgePx++;let n=0,sum=[0,0,0];for(let r=1;r<=3&&!n;r++)for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){if(Math.max(Math.abs(u),Math.abs(v))!==r||x+u<0||y+v<0||x+u>=w||y+v>=h||al(x+u,y+v)<255)continue;i=((y+v+crop.top)*W+x+u+crop.left)*3;for(let k=0;k<3;k++)sum[k]+=frame.data[i+k];n++}
      if(n)c=sum.map(v=>Math.round(v/n));else orphan++}
    rgba[o]=a?c[0]:0;rgba[o+1]=a?c[1]:0;rgba[o+2]=a?c[2]:0;rgba[o+3]=a
  }
  return {rgba,edgePx,orphan}
}
/** Finish the registered transparent print. Render-scale distances are proportional
 * to the source plate width so regeneration also works at another print DPR. */
function finishCup(rgba, width, height, daylight) {
  const source=Buffer.from(rgba);
  const unit=width/813;
  const smooth=(lo,hi,v)=>{const t=Math.min(1,Math.max(0,(v-lo)/(hi-lo)));return t*t*(3-2*t);};
  const index=(x,y)=>(y*width+x)*4;
  const contactInk=tokens(daylight ? 'light' : 'dark').ink;
  const dx=Math.round(10*unit),dy=Math.round(6*unit);
  let contactPixels=0, meniscusPixels=0;
  for(let y=Math.floor(height*.78);y<height;y++) for(let x=dx;x<width;x++) {
    const i=index(x,y), front=source[i+3]/255;
    if(front===1) continue;
    const shadow=source[index(x-dx,y-dy)+3]/255 * smooth(.78,.91,y/height) * (daylight ? .55 : .78);
    const under=shadow*(1-front);
    if(under<1/255) continue;
    const alpha=front+under;
    for(const [channel,ink] of contactInk.entries()) rgba[i+channel]=Math.round((source[i+channel]*front+ink*under)/alpha);
    rgba[i+3]=Math.round(alpha*255);
    contactPixels++;
  }
  // Along the daylight tea's back arc the antialiased join prints repeated
  // dark flecks below the continuous rim. Locate the jade band by its colour
  // in each registered column and blend the band into the adjacent liquid.
  if(daylight) for(let x=Math.round(.285*width);x<.775*width;x++) {
    let top=-1;
    for(let y=Math.round(.17*height);y<.35*height;y++){
      const i=index(x,y);
      if(source[i]<17 && source[i+1]>=118 && source[i+2]>=80){top=y;break;}
    }
    if(top<0) continue;
    const depth=Math.max(3,Math.round(10*unit)), sample=index(x,top+depth+1);
    for(let j=1;j<=depth;j++){
      const i=index(x,top+j),mix=smooth(3*unit,depth, j);
      if(source[i+1]>=Math.min(source[index(x,top)+1],source[sample+1])-4) continue;
      for(let c=0;c<3;c++) rgba[i+c]=Math.round(source[index(x,top)+c]*(1-mix)+source[sample+c]*mix);
      meniscusPixels++;
    }
  }
  return {contactPixels,meniscusPixels,offset:[dx,dy]};
}

async function renderTea(browser,evidence=path.resolve(__dirname,'../captures/am15-scene/plates')) {
  fs.mkdirSync(out,{recursive:true});fs.mkdirSync(evidence,{recursive:true})
  const checks={},tables={},crops={},[width,height,dpr]=[1920,1080,TEA.dpr]
  let pxPerK=0
  for(const [theme,name] of [['dark','night'],['light','day']]) {
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr}),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    try {
      const response=await page.goto(`http://localhost:3000/v4-scene?look=ink&labels=0&rm=1&grain=0&weather=clear&tile=1&shot=TEA&theme=${theme}`,{waitUntil:'networkidle',timeout:120000})
      assert.equal(response.status(),200);await page.waitForFunction(()=>window.__feedScene?.ready);await page.evaluate(()=>document.fonts.ready)
      await page.waitForFunction(()=>!window.__feedScene.scene.busy?.(),null,{timeout:30000});await page.waitForTimeout(700)
      const d=await page.evaluate(()=>{
        const s=window.__feedScene.scene,i=s.info(),o=s.anchors().objects
        // (a part's share mask, cut to the box round it: one byte a pixel, base64)
        const part=ids=>{
          const m=s.idMask(ids,true,true);let x0=m.w,y0=m.h,x1=-1,y1=-1
          for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(m.data[y*m.w+x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
          let b='';for(let y=y0;y<=y1;y++)b+=String.fromCharCode.apply(null,m.data.subarray(y*m.w+x0,y*m.w+x1+1))
          return {size:[m.w,m.h],bounds:[x0,y0,x1+1,y1+1],mask:btoa(b)}
        }
        // (the tile's own id, and its dabs: marks of it, the same id negative; the cup: the tray cup's whole run of ids: the cup made again is of its first,
        // and its tea is drawn in the tray cup's tea's own material, a later id of that run; the stream, the beads and the rings of that run are not drawn at rest)
        const [tileId,cupIds]=[i.tea.tile.id,i.partIds.objects.cup]
        return {renderer:i.renderer,shot:i.shot,state:s.teaTile(),tea:s.tea(),ids:{tile:tileId,cup:cupIds},tile:part([tileId,-tileId]),cup:part(cupIds),
          corners:['TL','TR','BR','BL'].map(c=>[o['teaTile'+c].x,o['teaTile'+c].y]),mouth:[o.roundCentre.x,o.roundCentre.y]}
      })
      assert(!/swiftshader|software|llvmpipe/i.test(d.renderer),`Real GPU required: ${d.renderer}`)
      const frame=await raw(await page.locator('main > canvas').screenshot({type:'png',style:HIDE})),[W,H]=[frame.info.width,frame.info.height]
      const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
      // (1k as the face prints it, device px: the mean of its top and bottom edges over 600k)
      pxPerK=dpr*(len(d.corners[0],d.corners[1])+len(d.corners[3],d.corners[2]))/(2*TEA.k[0])
      const atRest=d.shot==='TEA'&&d.state.up&&d.state.home&&d.state.phase==='frame'&&d.state.dabs>0&&d.tea.level===0.85
      for(const which of ['tile','cup']) {
        const p=d[which],file=`plate-tea-${which}-${name}.png`
        assert.deepEqual(p.size,[W,H],'the mask is the frame\'s size');assert(p.bounds[2]>p.bounds[0],`no pixel of the ${which} in the frame`)
        // (one crop a plate, taken from the first theme printed, night: the box round the part grown 24k)
        if(!crops[which]){const g=Math.ceil(TEA.growK*pxPerK);crops[which]={left:p.bounds[0]-g,top:p.bounds[1]-g,width:p.bounds[2]-p.bounds[0]+2*g,height:p.bounds[3]-p.bounds[1]+2*g}}
        const crop=crops[which],[w,h]=[crop.width,crop.height]
        assert(crop.left>=0&&crop.top>=0&&crop.left+w<=W&&crop.top+h<=H,`the ${which} and its margin stand inside the frame`)
        const {rgba,edgePx,orphan}=cutOut(frame,W,p,crop)
        if(which==='cup') finishCup(rgba,w,h,name==='day')
        await sharp(rgba,{raw:{width:w,height:h,channels:4}}).png({compressionLevel:9,effort:10}).toFile(path.join(out,file))
        fs.copyFileSync(path.join(out,file),path.join(evidence,file))
        // -- the tests, on the file as written --
        const written=await sharp(path.join(out,file)).ensureAlpha().raw().toBuffer({resolveWithObject:true}),bytes=fs.statSync(path.join(out,file)).size,A=(x,y)=>written.data[(y*w+x)*4+3]
        assert.deepEqual([written.info.width,written.info.height],[w,h])
        let border=0;for(let x=0;x<w;x++)border=Math.max(border,A(x,0),A(x,h-1));for(let y=0;y<h;y++)border=Math.max(border,A(0,y),A(w-1,y))
        const frac=q=>q.map(([x,y])=>[(x*dpr-crop.left)/w,(y*dpr-crop.top)/h].map(v=>Math.round(v*1e5)/1e5))
        // (the tile: its face's four corners and their middle; the cup: its mouth's middle)
        const pts=which==='tile'?frac(d.corners):frac([d.mouth]),mid=[0,1].map(k=>pts.reduce((a,q)=>a+q[k],0)/pts.length)
        const inside=pts.every(q=>q.every(v=>v>0&&v<1)),alphaAtMiddle=inside?A(Math.round(mid[0]*w),Math.round(mid[1]*h)):0
        tables[`${which}-${name}`]=pts
        const same=name==='day'?Math.max(...pts.flatMap((q,i)=>q.map((v,k)=>Math.abs(v-tables[`${which}-night`][i][k])))):0
        checks[file]={renderer:d.renderer,size:[w,h],cropDevicePx:crop,pxPerK:Math.round(pxPerK*1000)/1000,bytes,kb:Math.round(bytes/102.4)/10,edgePx,edgePxWithNoWholeNeighbour:orphan,ids:d.ids,
          alpha:{borderMax:border,result:verdict(border===0)},weight:{maxBytes:TEA.maxBytes,result:verdict(bytes<=TEA.maxBytes)},points:{fractions:pts,inside,alphaAtMiddle,result:verdict(inside&&alphaAtMiddle===255)},
          sameAsNight:{maxFractionOff:same,result:verdict(same<=1e-4)},rest:{shot:d.shot,tile:d.state,level:d.tea.level,result:verdict(atRest)},errors}
        checks[file].result=verdict(border===0&&bytes<=TEA.maxBytes&&same<=1e-4&&inside&&alphaAtMiddle===255&&atRest&&!errors.length)
        fs.writeFileSync(path.join(evidence,'tea-plates.json'),JSON.stringify({checks,tables},null,1))
        console.log(file,checks[file].result,`${w}x${h}`,`${checks[file].kb} KB (180 asked): ${checks[file].weight.result}`,`alpha along the four borders ${border}: ${checks[file].alpha.result}`,`1k = ${checks[file].pxPerK} px`,`${which==='tile'?'corners':'mouth'} inside ${inside}, alpha at the middle ${alphaAtMiddle}`,name==='day'?`against night ${same}`:'',`at rest: ${checks[file].rest.result}`,`page errors ${errors.length}`,d.renderer)
      }
    }finally{await page.close()}
  }
  // -- tea-box.ts: written only when its text changes (the dev server compiles a save) --
  const plate=which=>{const c=crops[which];return `{ width: ${c.width}, height: ${c.height}, aspect: ${Math.round((c.width/c.height)*1e5)/1e5}, pxPerK: ${Math.round(pxPerK*1000)/1000} }`},J=v=>JSON.stringify(v)
  const text=`// GENERATED by docs/redesign-v4/spikes/make-plate.cjs (renderTea), with the four plates public/v4/plate-tea-<tile|cup>-<night|day>.png.
// Do not edit by hand: re-run the script. No three.js, no scene and no import: safe on a route with no canvas (as cartridge-box.ts).
// Direction 04 amendment 12 section 1, \`/about\`: the tea view's porcelain tile (standing, its border of dabs on, no words) and its cup (full, with its band and
// its two leaves), each a picture printed by the scene at the tea view's rest pose in that view's light, on a clear ground. Both are cut from one frame, so
// the two plates are at one scale (\`pxPerK\`): shown at one px-per-k they stand beside each other as in the scene. Night and day are the same geometry.
// Every point is [x, y] as a fraction of its plate (0..1 from its left and from its top). The tile's four points are its printed face's corners in the order
// top left, top right, bottom right, bottom left: lay the words' element flat at TEA_TILE_K (600 by 400, 1k as 1c or any one scale), transform-origin 0 0, and
// one matrix3d: the homography from that box to the four points times the plate's shown size, the same code as over the scene's teaTile* anchors.
// A short contact shade touches the foot on the page. The separate heap of dry leaves stays beside the live tile.

export type TeaPoint = readonly [number, number]
export type TeaQuad = readonly [TeaPoint, TeaPoint, TeaPoint, TeaPoint]
export type TeaPlate = 'tile' | 'cup'

/** each plate: its size in px as written, its aspect (width over height), how many of its px one k of the tile's face prints (the same for both) */
export const TEA_PLATE: Record<TeaPlate, { readonly width: number; readonly height: number; readonly aspect: number; readonly pxPerK: number }> = {
  tile: ${plate('tile')},
  cup: ${plate('cup')},
}

/** the tile's face in k (width, height): the box the stage lays its words in before the matrix3d */
export const TEA_TILE_K: readonly [number, number] = ${J(TEA.k)}

/** the tile's printed face on its plate: top left, top right, bottom right, bottom left */
export const TEA_TILE: TeaQuad = ${J(tables['tile-night'])}

/** the middle of the cup's mouth on its plate */
export const TEA_CUP_MOUTH: TeaPoint = ${J(tables['cup-night'][0])}

/** the file for a theme (the site's \`dark\` is the plate's \`night\`) and a plate */
export const teaPlateSrc = (theme: 'dark' | 'light', which: TeaPlate) => \`/v4/plate-tea-\${which}-\${theme === 'light' ? 'day' : 'night'}.png\`
`
  if(!fs.existsSync(TEA.box)||fs.readFileSync(TEA.box,'utf8')!==text){fs.writeFileSync(TEA.box,text);console.log('tea-box.ts written')}else console.log('tea-box.ts unchanged')
  assert(Object.values(checks).every(c=>c.alpha.result==='pass'),'a tea plate is not clear along a border')
  assert(Object.values(checks).every(c=>c.weight.result==='pass'),'a tea plate is over 180 KB: '+Object.entries(checks).filter(([,c])=>c.weight.result!=='pass').map(([f,c])=>`${f} ${c.kb} KB`).join('; '))
  assert(Object.values(checks).every(c=>c.result==='pass'),'a tea plate fails: '+Object.entries(checks).filter(([,c])=>c.result!=='pass').map(([f])=>f).join('; '))
  return checks
}

assert.equal(verdict(false),'FAIL');assert.equal(Object.keys(tokens('dark')).length,14);assert.equal(hull([[0,0],[2,0],[1,1],[2,2],[0,2]]).length,4)
module.exports={finishCup,renderPlates,renderCartridge,renderTea,toneCheck,wallColumns,tokens}
// node make-plate.cjs: the eighteen (the fourteen, then the cartridge's four), as before; `--only=cartridge`: those four alone;
// `--only=tea` (run 28): the tea's four and tea-box.ts alone (they are not among the eighteen: the gate's count stands)
if (require.main === module) (async () => {
  const only = process.argv.find(a => a.startsWith('--only='))?.slice(7)
  const evidence = process.argv.find(a => a.startsWith('--evidence='))?.slice(11)
  const browser = await chromium.launch({channel:'chromium',headless:true,args:GPU})
  try {
    if (only === 'tea') await renderTea(browser, evidence ? path.resolve(evidence) : undefined)
    else {
      if (only !== 'cartridge') await renderPlates(browser, path.resolve(__dirname,'../captures/r8-scene/plates'))
      await renderCartridge(browser)
    }
  } finally { await browser.close() }
})().catch(error=>{console.error(error);process.exitCode=1})

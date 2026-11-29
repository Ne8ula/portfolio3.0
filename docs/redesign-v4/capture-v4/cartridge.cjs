// Contact-only evidence: no frame-time or time-to-ready measurements.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { need, done, wanted, open } = require('./lib.cjs');
const groups = ['CONTACT', 'SEQ-contact', 'SEQ-cart-press', 'CART-checks'];
const beats = [1700, 1820, 1865, 1910, 1955, 2000];
const samples = [...new Set([0, 1000, 1100, 1400, 1560, ...beats.flatMap(ms => [ms, ms + 16])])];
function plan() {
  return ['dark', 'light'].flatMap(theme => [
    ...sizes.flatMap(([size]) => ['', '-no-words'].map(suffix => [`CONTACT-${size}-${theme}${suffix}`, `Ready cartridge at ${size}, ${theme}, ${suffix ? 'words hidden for pixel sampling' : 'all words shown'}`])),
    ...samples.map(ms => [`SEQ-contact-${ms}-${theme}`, `Contact arrival at design beat +${ms} ms, ${theme}; held animation clock, not a speed measurement`]),
    ...['rest', 'hover', 'down', 'up'].map(state => [`SEQ-cart-press-${state}-${theme}`, `Key four ${state}, ${theme}`]),
  ].flatMap(([id, how]) => [[id, how], [`${id}-320`, `320 px copy: ${how}`]]));
}
const register = run => need(run, ...plan().map(([id]) => id), 'CART-checks');
const sizes = [['V16', 1920, 1080], ['V21', 2560, 1080], ['V32', 3840, 1080], ['1366x768', 1366, 768]];
const luminance = rgb => rgb.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s,v,i) => s + v * [.2126,.7152,.0722][i], 0);
const contrast = (a,b) => (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
/** Native backing pixels whose centres are inside the projected, convex text rectangle. */
function tone(image, points, ink, eligible) {
  const {data, info:{width,height,channels}} = image;
  const left = Math.min(...points.map(p=>p.x)), right = Math.max(...points.map(p=>p.x));
  const top = Math.min(...points.map(p=>p.y)), bottom = Math.max(...points.map(p=>p.y));
  const inside = (x,y) => points.every((p,i)=>{
    const q=points[(i+1)%4];
    return (q.x-p.x)*(y-p.y)-(q.y-p.y)*(x-p.x)>=0;
  });
  const lum = (x,y) => {
    const i=(y*width+x)*channels;
    return luminance([data[i],data[i+1],data[i+2]]);
  };
  let lo=Infinity,hi=0,worst=Infinity,step=1,pixels=0;
  for(let y=Math.max(0,Math.ceil(top-.5));y<Math.min(height,Math.floor(bottom-.5)+1);y++)
    for(let x=Math.max(0,Math.ceil(left-.5));x<Math.min(width,Math.floor(right-.5)+1);x++) {
      if(!inside(x+.5,y+.5)||eligible&&!eligible(x,y)) continue;
      const v=lum(x,y);
      pixels++; lo=Math.min(lo,v);hi=Math.max(hi,v);worst=Math.min(worst,contrast(v,ink));
      for(const [a,b] of [[x-1,y],[x,y-1]]) if(a>=0&&b>=0&&inside(a+.5,b+.5)) {
        const n=lum(a,b);
        step=Math.max(step,n===v?1:Math.max(n,v)/Math.min(n,v));
      }
    }
  return {pixels,even:lo===hi?1:hi/lo,worst,step,whole:left>=0&&top>=0&&right<=width&&bottom<=height};
}
// Only the paper materials switch rungs. A pixel and its eight neighbours must all
// respond to that switch to exclude silhouettes mixed with a lip or key skirt.
async function visiblePaper(page,image,rows){
  const rungs=await page.evaluate(()=>window.__nd.scene.cartridge().rungs);
  let switched;
  try {
    await page.evaluate(()=>window.__nd.scene.holdCartRung(2,2));
    switched=await sharp(await page.screenshot({style:'nextjs-portal { display:none !important; }'})).removeAlpha().raw().toBuffer();
  }finally{
    await page.evaluate(r=>window.__nd.scene.holdCartRung(r.label,r.keys),rungs);
  }
  const {data,info:{width,height,channels}}=image;
  const changed=new Uint8Array(width*height);
  for(const row of rows.filter(r=>r.name==='cartLabel'||r.name.startsWith('cartKey'))){
    const left=Math.max(0,Math.floor(Math.min(...row.face.map(p=>p.x)))-1),right=Math.min(width,Math.ceil(Math.max(...row.face.map(p=>p.x)))+1);
    const top=Math.max(0,Math.floor(Math.min(...row.face.map(p=>p.y)))-1),bottom=Math.min(height,Math.ceil(Math.max(...row.face.map(p=>p.y)))+1);
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
      const i=(y*width+x)*channels;
      changed[y*width+x]=Math.max(...[0,1,2].map(c=>Math.abs(switched[i+c]-data[i+c])))>=12?1:0;
    }
  }
  return (x,y)=>{
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(!changed[(y+dy)*width+x+dx])return false;
    return true;
  };
}
async function keyStates(page,run,id,log) {
  for(let n=1;n<=5;n++){
    const control=page.locator(`[data-control="${n}"]`);
    await control.hover();
    await page.waitForFunction(key=>window.__nd.scene.cartridge().keys[key-1]===34,n);
    for(const state of ['hover','down']){
      if(state==='down'){
        await page.mouse.down();
        await page.waitForFunction(key=>window.__nd.scene.cartridge().keys[key-1]===4,n);
      }
      const row=(await geometry(page)).find(r=>r.name===`cartKey${n}`);
      const visible=await page.screenshot();
      // Keep hit-testing intact while removing DOM ink. Hiding the hovered control would lift it.
      const hide=await page.addStyleTag({content:'[data-contact-card] { opacity:0 !important; }'});
      let backing;
      try{backing=await page.screenshot();}finally{await hide.evaluate(node=>node.remove());}
      const image=await sharp(backing).removeAlpha().raw().toBuffer({resolveWithObject:true});
      const left=Math.max(0,Math.floor(Math.min(...row.face.map(p=>p.x)))-10);
      const top=Math.max(0,Math.floor(Math.min(...row.face.map(p=>p.y)))-10);
      const right=Math.min(image.info.width,Math.ceil(Math.max(...row.face.map(p=>p.x)))+10);
      const bottom=Math.min(image.info.height,Math.ceil(Math.max(...row.face.map(p=>p.y)))+10);
      const crop={left,top,width:right-left,height:bottom-top};
      const prefix=`${id}-key${n}-${state}`;
      await sharp(visible).extract(crop).png().toFile(path.join(run.out,prefix+'.png'));
      await sharp(backing).extract(crop).png().toFile(path.join(run.out,prefix+'-no-words.png'));
      for(const text of row.text)for(const rect of text.local){
        const m=tone(image,rect.grown,luminance(text.color));
        const required=state==='down'?4.5:text.ratio;
        log(text.visible&&m.whole&&m.pixels>0&&m.worst>=required,prefix,`${text.word} +8c contrast=${m.worst.toFixed(3)}/${required}`);
      }
    }
    await page.mouse.move(1,1);
    await page.mouse.up();
    await page.waitForFunction(key=>window.__nd.scene.cartridge().keys[key-1]===44,n);
  }
}
async function letteringFonts(page){
  const session=await page.context().newCDPSession(page);
  try{
    await session.send('DOM.enable');await session.send('CSS.enable');
    const {root}=await session.send('DOM.getDocument');
    const result={};
    for(const [name,selector] of Object.entries({resume:'[data-control="5"] [data-word]',eject:'.cartridge-eject-word',name:'.cartridge-name [data-fact="profile.name"]'})){
      const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector});
      const {fonts}=await session.send('CSS.getPlatformFontsForNode',{nodeId});
      result[name]=fonts.filter(font=>font.glyphCount>0);
    }
    return result;
  }finally{await session.detach();}
}
async function geometry(page) {
  return page.evaluate(() => {
    const objects = window.__nd.scene.anchors().objects, c = Math.min(1, innerHeight/1080, innerWidth/1500);
    return [...document.querySelectorAll('[data-cart-face]')].map(face => {
      const name = face.dataset.cartFace, box = face.getBoundingClientRect(), quad = ['TL','TR','BR','BL'].map(k=>objects[name+k]);
      const matrix = new DOMMatrix(getComputedStyle(face).transform), width = parseFloat(face.style.width), height = parseFloat(face.style.height);
      const project = (x,y) => { const p = matrix.transformPoint(new DOMPoint(x,y)); return {x:p.x/p.w,y:p.y/p.w}; };
      const center = project(width/2,height/2), x = project(width/2+1,height/2), y = project(width/2,height/2+1);
      const card = document.querySelector('[data-contact-card]').getBoundingClientRect(), canvas = document.querySelector('.needle-canvas').getBoundingClientRect();
      const corners = [[0,0],[width,0],[width,height],[0,height]].map(([x,y])=>project(x,y));
      const error = Math.max(...corners.map((p,i)=>Math.hypot(p.x+card.left-canvas.left-quad[i].x,p.y+card.top-canvas.top-quad[i].y)));
      const words = name === 'cartSlider' ? [] : name === 'cartEject' ? [face] : [...face.querySelectorAll('span')];
      const text = words.map(word => {
        const range = document.createRange(); range.selectNodeContents(word);
        const style = getComputedStyle(word), textRects = [...range.getClientRects()].filter(r=>r.width>0 && r.height>0).map(r=>({left:r.left,top:r.top,right:r.right,bottom:r.bottom}));
        const rects = textRects.map(r=>({left:r.left-8*c,top:r.top-8*c,right:r.right+8*c,bottom:r.bottom+8*c}));
        return { word: word.textContent, visible:style.visibility==='visible', em:parseFloat(style.fontSize)*+face.dataset.scale,
          floor:name==='cartLabel'||!word.matches('.notes-han,.copy-tag,.cartridge-eject-word,[data-address]')?13:11,
          ratio:word.matches('.copy-tag,.cartridge-eject-word') || (word.matches('.notes-han') && name!=='cartLabel')?4.5:7,
          color:style.color.match(/[\d.]+/g).slice(0,3).map(Number), rects, textRects };
      });
      const transform = face.style.transform; face.style.transform = 'none';
      const flat = face.getBoundingClientRect();
      const polygon=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]].map(([x,y])=>{
        const p=project(x,y);return {x:p.x+card.left,y:p.y+card.top};
      });
      words.forEach((word,i) => {
        const range=document.createRange();range.selectNodeContents(word);
        const bounds=range.getBoundingClientRect();
        text[i].inset=Math.min(bounds.left-flat.left,flat.right-bounds.right,bounds.top-flat.top,flat.bottom-bounds.bottom)/c;
        text[i].overflow=Math.max(0,-text[i].inset*c);
        text[i].local=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0).map(r=>{
          const l=r.left-flat.left,t=r.top-flat.top,right=r.right-flat.left,b=r.bottom-flat.top;
          return {text:polygon(l,t,right,b),grown:polygon(l-8*c,t-8*c,right+8*c,b+8*c)};
        });
      });
      face.style.transform = transform;
      return { name, error, face:polygon(0,0,width,height), width:box.width, height:box.height, edge:Math.min(...quad.map((p,i)=>Math.hypot(p.x-quad[(i+1)%4].x,p.y-quad[(i+1)%4].y))), scale:+face.dataset.scale, sx:Math.hypot(x.x-center.x,x.y-center.y),sy:Math.hypot(y.x-center.x,y.y-center.y),text };
    });
  });
}
async function capture(run, browser) {
  const lines = [], log = (ok,name,detail='') => { const line=`${ok?'PASS':'FAIL'} ${name} ${detail}`; lines.push(line); console.log(line); };
  let page;
  const ready = async theme => {
    await page.waitForFunction(t=>{
      const scene=window.__nd?.scene;
      return scene?.cartridge?.().home && document.querySelector('[data-contact-card]')?.dataset.ready==='true' &&
        !scene.busy() && (!t || document.documentElement.dataset.theme===t && scene.info().look.theme===t);
    },theme,{timeout:120000});
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
  };
  const start=async(theme,width,height,clocked=false)=>{
    if(page)await page.context().close();
    page=await open(run,browser,'V16',theme);
    page.on('pageerror',e=>log(false,'page-error',e.message));
    if(clocked)await page.clock.install();
    await page.setViewportSize({width,height});
    await page.goto(`${run.base}/?contact=1`,{waitUntil:'networkidle'});
    await ready(theme);
  };
  const descriptions = new Map(plan());
  const selected = group => wanted(run, group);
  const save = async name => { const file=path.join(run.out,`${name}.png`); await page.screenshot({path:file, style:'nextjs-portal { display:none !important; }'}); await sharp(file).resize({width:320}).toFile(path.join(run.out,`${name}-320.png`));
    for (const id of [name, `${name}-320`]) done(run,id,`${id}.png`,{how:descriptions.get(id)});
    return file;
  };
  try {
    for (const theme of ['dark','light']) {
      if(selected('CONTACT')) for(const [size,width,height] of sizes){
        await start(theme,width,height);
        const renderer=await page.evaluate(()=>{const gl=document.querySelector('.needle-canvas').getContext('webgl2'), ext=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);});
        run.renderer=renderer;
        log(!/SwiftShader|llvmpipe/i.test(renderer),'renderer',renderer);
        const rows=await geometry(page), id=`CONTACT-${size}-${theme}`;
        fs.writeFileSync(path.join(run.out,`${id}-geometry.json`),JSON.stringify(rows,null,2));
        fs.writeFileSync(path.join(run.out,`${id}-fonts.json`),JSON.stringify(await letteringFonts(page),null,2));
        await save(id);
        const hide=await page.addStyleTag({content:'[data-contact-card], [data-contact-card] * { visibility:hidden !important; }'});
        const file=await save(`${id}-no-words`), image=await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject:true});
        const member=await visiblePaper(page,image,rows);
        await hide.evaluate(n=>n.remove());
        for(const row of rows){
          log(row.error<=.25,`${id}-${row.name}-projection`,`corners=${row.error.toFixed(3)}px width=${row.width.toFixed(2)}px height=${row.height.toFixed(2)}px shortest-width=${row.edge.toFixed(2)}px scale=${row.scale.toFixed(3)} center-x=${row.sx.toFixed(3)} center-y=${row.sy.toFixed(3)}`);
          if(!row.text.length)continue;
          log(row.text.every(t=>t.visible&&t.em>=t.floor-.05&&t.overflow<=.5),`${id}-${row.name}-words`,row.text.map(t=>`${t.word}[${t.visible?'shown':'hidden'} ${t.em.toFixed(2)}px overflow=${t.overflow.toFixed(2)}px]`).join(' '));
          const paper=row.name==='cartLabel'||row.name.startsWith('cartKey');
          if(paper){
            const face=tone(image,row.face,0,member);
            log(face.whole&&face.pixels>0&&face.even<=1.8,`${id}-${row.name}-face`,`visible paper interior pixels=${face.pixels} high/low=${face.even.toFixed(3)}`);
          }
          for(const text of row.text){
            const minInset=row.name==='cartLabel'?40:row.name.startsWith('cartKey')?12:0;
            log(text.inset+.01>=minInset,`${id}-${row.name}-inset`,`${text.word} ${text.inset.toFixed(2)}k required=${minInset}k`);
            for(const [i,rect] of text.local.entries()){
              const ink=luminance(text.color),grown=tone(image,rect.grown,ink),actual=tone(image,rect.text,ink);
              log(grown.whole&&actual.whole&&grown.pixels>0&&actual.pixels>0&&grown.worst>=text.ratio&&actual.even<=1.3&&actual.step<=1.06,
                `${id}-${row.name}-projected-tone`,`${text.word} line=${i+1} +8c contrast=${grown.worst.toFixed(3)}/${text.ratio} ink-rect contrast=${actual.worst.toFixed(3)} high/low=${actual.even.toFixed(3)} step=${actual.step.toFixed(3)} pixels=${grown.pixels}/${actual.pixels}`);
            }
          }
          for (const rectSet of ['rects', 'textRects']) {
          let evenness=1, worst7=Infinity, worst45=Infinity, faceLow=Infinity, faceHigh=0;
          for(const text of row.text){
            const ink=luminance(text.color);
            for(const r of text[rectSet]){let lo=Infinity,hi=0,worst=Infinity;
              for(let y=Math.max(0,Math.floor(r.top));y<Math.min(image.info.height,Math.ceil(r.bottom));y++)for(let x=Math.max(0,Math.floor(r.left));x<Math.min(image.info.width,Math.ceil(r.right));x++){
                const at=(y*image.info.width+x)*image.info.channels, l=luminance([...image.data.subarray(at,at+3)]);lo=Math.min(lo,l);hi=Math.max(hi,l);worst=Math.min(worst,contrast(ink,l));
              }
              faceLow=Math.min(faceLow,lo);faceHigh=Math.max(faceHigh,hi);
              evenness=Math.max(evenness,hi/lo);if(text.ratio===7)worst7=Math.min(worst7,worst);else worst45=Math.min(worst45,worst);
            }
          }
          if(rectSet==='textRects') evenness=faceHigh/faceLow;
          const historical=`DIAGNOSTIC screen-AABB ${id}-${row.name}-${rectSet==='rects'?'tone':'text-tone'} high/low=${evenness.toFixed(3)} words=${Number.isFinite(worst7)?worst7.toFixed(3):'n/a'} small=${Number.isFinite(worst45)?worst45.toFixed(3):'n/a'}`;
          lines.push(historical);console.log(historical);
          }
        }
        await keyStates(page,run,id,log);
      }
      if(!selected('SEQ-contact')&&!selected('SEQ-cart-press'))continue;
      await start(theme,1920,1080,selected('SEQ-contact'));
      if(selected('SEQ-contact')){
        await page.keyboard.press('Escape');await page.waitForTimeout(1800);
        // Animation beats, not a speed measurement. Clock drives the existing animation.
        await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()) + 1000));
        await page.evaluate(() => {
          window.__cartFirst = {}; window.__cartStart = performance.now();
          const observer = new MutationObserver(() => {
            for (const face of document.querySelectorAll('[data-cart-face]')) if (getComputedStyle(face).visibility === 'visible') window.__cartFirst[face.dataset.cartFace] ??= performance.now() - window.__cartStart;
          });
          observer.observe(document.querySelector('[data-contact-card]'), {subtree:true, attributes:true}); window.__cartObserver = observer;
        });
        await page.locator('.record-bar a[href="#contact"]').click({force:true});
        let previous=0;
        for(const ms of samples){
          await page.clock.runFor(ms-previous);previous=ms;await save(`SEQ-contact-${ms}-${theme}`);
        }
        const first = await page.evaluate(() => { window.__cartObserver.disconnect(); return window.__cartFirst; });
        for (const [i, beat] of beats.entries()) {
          const face = i === 0 ? 'cartLabel' : `cartKey${i}`, at = first[face];
          log(at >= beat && at <= beat + 16, `SEQ-contact-${theme}-${face}-arrival`, `beat=${beat} first-frame=${at ?? 'absent'}ms`);
        }
        await page.clock.resume();await ready();
      }
      if(selected('SEQ-cart-press')){
        await page.mouse.move(1,1);await page.waitForTimeout(400);await save(`SEQ-cart-press-rest-${theme}`);
        const box=await page.locator('[data-control="4"]').boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.waitForTimeout(200);await save(`SEQ-cart-press-hover-${theme}`);
        await page.mouse.down();await page.waitForTimeout(160);await save(`SEQ-cart-press-down-${theme}`);
        await page.mouse.up();await page.waitForTimeout(400);await save(`SEQ-cart-press-up-${theme}`);
      }
    }
  } finally {fs.writeFileSync(path.join(run.out,'cartridge-checks.txt'),lines.join('\n')+'\n');fs.appendFileSync(path.join(run.out,'checks.txt'),lines.join('\n')+'\n');run.notes.push(...lines);if(page)await page.context().close();}
  return !lines.some(line=>line.startsWith('FAIL'));
}
function selfCheck() {
  const assert = require('node:assert/strict'), names = plan().map(([id])=>id);
  assert.equal(new Set(names).size, names.length);
  assert.equal(names.filter(id=>id.startsWith('CONTACT-')).length, 32);
  assert(samples.includes(2016));
  assert(wanted({only:['SEQ-contact']}, 'SEQ-contact-2016-light'));
  const diamond=[{x:2.5,y:.4},{x:4.6,y:2.5},{x:2.5,y:4.6},{x:.4,y:2.5}];
  const image={info:{width:5,height:5,channels:3},data:Buffer.alloc(75,200)};
  image.data.fill(0,0,3); // Bounding-box corner outside the projected face.
  const flat=tone(image,diamond,0);
  assert.equal(flat.pixels,13);assert.equal(flat.step,1);assert.equal(flat.even,1);
  image.data.fill(80,36,39); // Adjacent centre pixel, inside the face.
  assert(tone(image,diamond,0).step>1.06);
}
module.exports={groups,capture,geometry,register,plan,selfCheck};

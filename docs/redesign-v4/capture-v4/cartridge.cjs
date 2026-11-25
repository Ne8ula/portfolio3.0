// Contact-only evidence: no frame-time or time-to-ready measurements.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { need, done, wanted } = require('./lib.cjs');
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
          floor:name==='cartLabel'?13:word.matches('.notes-han,.copy-tag,.cartridge-eject-word')?10:11,
          ratio:word.matches('.copy-tag,.cartridge-eject-word') || (word.matches('.notes-han') && name!=='cartLabel')?4.5:7,
          color:style.color.match(/[\d.]+/g).slice(0,3).map(Number), rects, textRects };
      });
      const transform = face.style.transform; face.style.transform = 'none';
      const flat = face.getBoundingClientRect();
      words.forEach((word,i) => { const r = document.createRange(); r.selectNodeContents(word); const b = r.getBoundingClientRect(); text[i].overflow = Math.max(0,flat.left-b.left,b.right-flat.right,flat.top-b.top,b.bottom-flat.bottom); });
      face.style.transform = transform;
      return { name, error, width:box.width, height:box.height, edge:Math.min(Math.hypot(quad[1].x-quad[0].x,quad[1].y-quad[0].y),Math.hypot(quad[2].x-quad[3].x,quad[2].y-quad[3].y)), scale:+face.dataset.scale, sx:Math.hypot(x.x-center.x,x.y-center.y),sy:Math.hypot(y.x-center.x,y.y-center.y),text };
    });
  });
}
async function capture(run, browser) {
  const lines = [], log = (ok,name,detail='') => { const line=`${ok?'PASS':'FAIL'} ${name} ${detail}`; lines.push(line); console.log(line); };
  const page = await browser.newPage({viewport:{width:1920,height:1080}});
  page.on('pageerror', e=>log(false,'page-error',e.message));
  await page.addInitScript(() => { localStorage.setItem('nd-theme','dark'); });
  const ready = async () => { await page.waitForFunction(()=>window.__nd?.scene?.cartridge?.().home && document.querySelector('[data-contact-card]')?.dataset.ready==='true',{},{timeout:60000}); await page.waitForTimeout(700); };
  const descriptions = new Map(plan());
  const selected = group => wanted(run, group);
  const save = async name => { const file=path.join(run.out,`${name}.png`); await page.screenshot({path:file, style:'nextjs-portal { display:none !important; }'}); await sharp(file).resize({width:320}).toFile(path.join(run.out,`${name}-320.png`));
    for (const id of [name, `${name}-320`]) done(run,id,`${id}.png`,{how:descriptions.get(id)});
    return file;
  };
  try {
    await page.goto(`${run.base}/?contact=1`,{waitUntil:'networkidle'}); await ready();
    const renderer=await page.evaluate(()=>{const gl=document.querySelector('.needle-canvas').getContext('webgl2'), ext=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);});
    run.renderer = renderer;
    log(!/SwiftShader|llvmpipe/i.test(renderer),'renderer',renderer);
    if(selected('SEQ-contact')) await page.clock.install();
    for (const theme of ['dark','light']) {
      if(theme==='light'){await page.locator('.record-bar-panes').click();await page.waitForTimeout(2000);}
      if(selected('CONTACT')) for(const [size,width,height] of sizes){
        await page.setViewportSize({width,height});await page.waitForTimeout(800);
        const rows=await geometry(page), id=`CONTACT-${size}-${theme}`;
        await save(id);
        const hide=await page.addStyleTag({content:'[data-contact-card], [data-contact-card] * { visibility:hidden !important; }'});
        const file=await save(`${id}-no-words`), image=await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject:true});
        await hide.evaluate(n=>n.remove());
        for(const row of rows){
          log(row.error<=.25,`${id}-${row.name}-projection`,`corners=${row.error.toFixed(3)}px width=${row.width.toFixed(2)}px height=${row.height.toFixed(2)}px shortest-width=${row.edge.toFixed(2)}px scale=${row.scale.toFixed(3)} center-x=${row.sx.toFixed(3)} center-y=${row.sy.toFixed(3)}`);
          if(!row.text.length)continue;
          log(row.text.every(t=>t.visible&&t.em>=t.floor-.05&&t.overflow<=.5),`${id}-${row.name}-words`,row.text.map(t=>`${t.word}[${t.visible?'shown':'hidden'} ${t.em.toFixed(2)}px overflow=${t.overflow.toFixed(2)}px]`).join(' '));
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
          log(evenness<=1.10&&worst7>=7&&worst45>=4.5,`${id}-${row.name}-${rectSet==='rects'?'tone':'text-tone'}`,`high/low=${evenness.toFixed(3)} words=${Number.isFinite(worst7)?worst7.toFixed(3):'n/a'} small=${Number.isFinite(worst45)?worst45.toFixed(3):'n/a'}`);
          }
        }
      }
      await page.setViewportSize({width:1920,height:1080});await page.waitForTimeout(800);
      if(selected('SEQ-contact')){
        await page.keyboard.press('Escape');await page.waitForTimeout(1800);
        // Animation beats, not a speed measurement. Clock drives the existing animation.
        await page.clock.pauseAt(await page.evaluate(()=>Date.now()));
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
  } finally {fs.writeFileSync(path.join(run.out,'cartridge-checks.txt'),lines.join('\n')+'\n');fs.appendFileSync(path.join(run.out,'checks.txt'),lines.join('\n')+'\n');run.notes.push(...lines);await page.close();}
  return !lines.some(line=>line.startsWith('FAIL'));
}
function selfCheck() {
  const assert = require('node:assert/strict'), names = plan().map(([id])=>id);
  assert.equal(new Set(names).size, names.length);
  assert.equal(names.filter(id=>id.startsWith('CONTACT-')).length, 32);
  assert(samples.includes(2016));
  assert(wanted({only:['SEQ-contact']}, 'SEQ-contact-2016-light'));
}
module.exports={groups,capture,geometry,register,plan,selfCheck};

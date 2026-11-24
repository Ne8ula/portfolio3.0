// Contact-only evidence: no frame-time or time-to-ready measurements.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const groups = ['CONTACT', 'SEQ-contact', 'SEQ-cart-press', 'CART-checks'];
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
        const style = getComputedStyle(word), rects = [...range.getClientRects()].filter(r=>r.width>0 && r.height>0).map(r=>({left:r.left-8*c,top:r.top-8*c,right:r.right+8*c,bottom:r.bottom+8*c}));
        return { word: word.textContent, visible:style.visibility==='visible', em:parseFloat(style.fontSize)*+face.dataset.scale,
          floor:name==='cartLabel'?13:word.matches('.notes-han,.copy-tag,.cartridge-eject-word')?10:11,
          ratio:word.matches('.copy-tag,.cartridge-eject-word') || (word.matches('.notes-han') && name!=='cartLabel')?4.5:7,
          color:style.color.match(/[\d.]+/g).slice(0,3).map(Number), rects };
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
  const save = async name => { const file=path.join(run.out,`${name}.png`); await page.screenshot({path:file}); await sharp(file).resize({width:320}).toFile(path.join(run.out,`${name}-320.png`)); return file; };
  try {
    await page.goto(`${run.base}/?contact=1`,{waitUntil:'networkidle'}); await ready();
    const renderer=await page.evaluate(()=>{const gl=document.querySelector('.needle-canvas').getContext('webgl2'), ext=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);});
    log(!/SwiftShader|llvmpipe/i.test(renderer),'renderer',renderer);
    if(run.only.includes('SEQ-contact')) await page.clock.install();
    for (const theme of ['dark','light']) {
      if(theme==='light'){await page.locator('.record-bar-panes').click();await page.waitForTimeout(2000);}
      if(run.only.includes('CONTACT')) for(const [size,width,height] of sizes){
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
          let evenness=1, worst7=Infinity, worst45=Infinity;
          for(const text of row.text){
            const ink=luminance(text.color);
            for(const r of text.rects){let lo=Infinity,hi=0,worst=Infinity;
              for(let y=Math.max(0,Math.floor(r.top));y<Math.min(image.info.height,Math.ceil(r.bottom));y++)for(let x=Math.max(0,Math.floor(r.left));x<Math.min(image.info.width,Math.ceil(r.right));x++){
                const at=(y*image.info.width+x)*image.info.channels, l=luminance([...image.data.subarray(at,at+3)]);lo=Math.min(lo,l);hi=Math.max(hi,l);worst=Math.min(worst,contrast(ink,l));
              }
              evenness=Math.max(evenness,hi/lo);if(text.ratio===7)worst7=Math.min(worst7,worst);else worst45=Math.min(worst45,worst);
            }
          }
          log(evenness<=1.10&&worst7>=7&&worst45>=4.5,`${id}-${row.name}-tone`,`high/low=${evenness.toFixed(3)} words=${Number.isFinite(worst7)?worst7.toFixed(3):'n/a'} small=${Number.isFinite(worst45)?worst45.toFixed(3):'n/a'}`);
        }
      }
      await page.setViewportSize({width:1920,height:1080});await page.waitForTimeout(800);
      if(run.only.includes('SEQ-contact')){
        await page.keyboard.press('Escape');await page.waitForTimeout(1800);
        // Animation beats, not a speed measurement. Clock drives the existing animation.
        await page.clock.pauseAt(await page.evaluate(()=>Date.now()));
        await page.locator('.record-bar a[href="#contact"]').click();
        let previous=0;
        for(const ms of [0,1000,1100,1400,1560,1700,2000]){
          await page.clock.runFor(ms-previous);previous=ms;await save(`SEQ-contact-${ms}-${theme}`);
          if(ms===1700||ms===2000){
            const visible=await page.evaluate(()=>[...document.querySelectorAll('[data-cart-face]')].filter(n=>getComputedStyle(n).visibility==='visible').map(n=>n.dataset.cartFace));
            log(visible.includes('cartLabel')&&(ms!==2000||[1,2,3,4,5].every(n=>visible.includes(`cartKey${n}`))),`SEQ-contact-${ms}-${theme}-words`,`visible=${visible.join(',')}`);
          }
        }
        await page.clock.resume();await ready();
      }
      if(run.only.includes('SEQ-cart-press')){
        await page.mouse.move(1,1);await page.waitForTimeout(400);await save(`SEQ-cart-press-rest-${theme}`);
        const box=await page.locator('[data-control="4"]').boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.waitForTimeout(200);await save(`SEQ-cart-press-hover-${theme}`);
        await page.mouse.down();await page.waitForTimeout(160);await save(`SEQ-cart-press-down-${theme}`);
        await page.mouse.up();await page.waitForTimeout(400);await save(`SEQ-cart-press-up-${theme}`);
      }
    }
  } finally {fs.writeFileSync(path.join(run.out,'cartridge-checks.txt'),lines.join('\n')+'\n');await page.close();}
  return !lines.some(line=>line.startsWith('FAIL'));
}
module.exports={groups,capture,geometry};

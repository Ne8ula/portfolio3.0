const assert = require('node:assert/strict');
const { open, load, calm } = require('./lib.cjs');
const { settled } = require('./r6-band.cjs');

function chromeDetails() {
  const band = document.querySelector('.needle-chrome') ?? document.querySelector('.notes-topline'), place = band.querySelector('[data-place]');
  const rect = n => n?.getBoundingClientRect().toJSON();
  const word = place?.querySelector('.player-place-word,.player-caption');
  const line = document.querySelector('[data-stylus-leader]'), tip = window.__nd?.scene.anchors().objects.stylus, row = document.querySelector('.needle-column [aria-pressed="true"] [data-part="numeral"]')?.getBoundingClientRect();
  const leader = line && tip && row ? { anchor: Math.hypot(+line.getAttribute('x1')-tip.x,+line.getAttribute('y1')-tip.y), row: Math.hypot(+line.getAttribute('x2')-row.right,+line.getAttribute('y2')-(row.top+row.bottom)/2) } : null;
  const controls = [...band.querySelectorAll('a,button')].filter(n=>!n.disabled).map(n=>({text:n.textContent,rect:rect(n)}));
  const sides = [...band.querySelectorAll('[data-form="side"]')].map(n=>({rect:rect(n),label:n.querySelector('[data-control-text="label"]')?.textContent??''}));
  const pins = Object.fromEntries(['.notes-sides','.notes-theme','.notes-record-index','.needle-weather','.needle-name'].flatMap(s=>{const n=document.querySelector(s);if(!n)return [];const r=rect(n);return [[s,{edge:s==='.notes-sides'||s==='.needle-name'?r.left:innerWidth-r.right,top:r.top}]]}));
  const tiles=[];
  for(let x=0;x+400<=innerWidth;x+=200){const nodes=[...band.querySelectorAll('[data-control-text]')].filter(n=>{const r=rect(n);return r.left>=x&&r.right<=x+400});if(!nodes.length)continue;const forms=[...band.querySelectorAll('[data-form="side"], [data-part="numeral"]')].filter(n=>{const r=rect(n);return r.left>=x&&r.right<=x+400&&r.top>=0&&r.bottom<=300});tiles.push({x,words:nodes.map(n=>n.textContent),wholeParts:forms.length,pass:forms.length>0});}
  return {word:rect(word),leader,pins,controls,sides,tiles,arms:[...band.querySelectorAll('[data-form="arm"]')].map(n=>({pose:n.dataset.pose,parent:n.closest('a,button')?.textContent??''})),plinths:band.querySelectorAll('[data-form="plinth"]').length,numerals:band.querySelectorAll('.notes-record-index [data-part="numeral"]').length};
}
function plateDetails() {
  const img=[...document.querySelectorAll('.notes-plate img')].find(n=>n.checkVisibility({visibilityProperty:true})),r=img.getBoundingClientRect();
  const canvas=document.createElement('canvas');canvas.width=Math.round(r.width);canvas.height=Math.round(r.height);const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const at=(x,y)=>{x=Math.floor(x-r.left);y=Math.floor(y-r.top);if(x<0||y<0||x>=canvas.width||y>=canvas.height)return 'outside';const i=(y*canvas.width+x)*4;return [pixels[i],pixels[i+1],pixels[i+2]].join(',')};
  const rect=n=>n.getBoundingClientRect().toJSON(),name=rect(document.querySelector('.notes-summary-name')),note=rect(document.querySelector('.notes-renderer-failure'));
  const zone=(box,grow)=>{const colors=new Set();for(let y=Math.floor(box.top-grow);y<box.bottom+grow;y++)for(let x=Math.floor(box.left-grow);x<box.right+grow;x++)colors.add(at(x,y));let foot=Infinity;for(let x=Math.ceil(box.left);x<box.right;x++){const ground=at(x,box.top);for(let y=Math.ceil(box.bottom);y<r.bottom;y++)if(at(x,y)!==ground){foot=Math.min(foot,y-box.bottom);break;}}return {colors:[...colors],footClearance:foot,oneHex:colors.size===1,pass:colors.size===1&&foot>=48};};
  const desk={left:r.left+1809,top:r.top+60,right:r.left+2569,bottom:r.top+520};
  const copy=rect(document.querySelector('.notes-summary-copy')),cap=rect(document.querySelector('.notes-capabilities'));
  return {source:img.currentSrc,plate:r.toJSON(),name,note,nameGround:zone(name,24),noteGround:zone(note,16),deskBox:desk,deskGap:desk.left-name.right,deskGapPass:desk.left-name.right>=200,topOffset:name.top-r.top,edgeClearance:Math.min(name.left,name.top-r.top,innerWidth-name.right,r.bottom-name.bottom),sizes:[...document.querySelectorAll('.notes-header-main .notes-silk,.notes-header-main .notes-name,.notes-header-main .notes-role')].map(n=>getComputedStyle(n).fontSize),C3:{summaryBottom:copy.bottom,capabilitiesBottom:cap.bottom,rightOfCentre:[copy,cap].some(r=>r.right>innerWidth/2&&r.top<innerHeight),pass:copy.bottom<=1040&&cap.bottom<=1040&&[copy,cap].some(r=>r.right>innerWidth/2&&r.top<innerHeight)}};
}
function installPlaceLog() {
  window.__r7Places=[];
  const read=()=>{const n=[...document.querySelectorAll('[data-place]')].find(n=>n.checkVisibility({visibilityProperty:true}));if(!n)return;const value={place:n.dataset.place,rect:n.getBoundingClientRect().toJSON(),note:!!document.querySelector('.notes-renderer-failure'),time:performance.now()};const old=window.__r7Places.at(-1);if(!old||value.place!==old.place)window.__r7Places.push(value)};
  new MutationObserver(read).observe(document,{subtree:true,childList:true,attributes:true});
}
async function continuity(env,browser,theme,snap,report) {
  for(const noWebgl of [false,true]){
    const p=await open(env,browser,'V16',theme,{noWebgl});
    try{
      await p.addInitScript(installPlaceLog);await load(env,p,'/');
      if(noWebgl){await p.locator('.notes-renderer-failure').waitFor();await calm(p);const changes=await p.evaluate(()=>window.__r7Places);report.placeContinuity.push({theme,noWebgl,changes,pass:changes.length===2&&changes[0].place==='DESK'&&changes[1].place==='SUMMARY'&&changes[1].note});await p.locator('.notes-way-back a').click();await calm(p);report.failedBack.push({theme,url:p.url(),place:await p.locator('[data-place]').getAttribute('data-place'),note:await p.locator('.notes-renderer-failure').count()});}
      else{
        await p.waitForSelector('[data-ready="true"]');
        const samples=[];let elapsed=0;
        for(const t of [0,1000,2000]){await p.waitForTimeout(t-elapsed);elapsed=t;samples.push(await p.locator('[data-place]').evaluate(n=>({place:n.dataset.place,rect:n.getBoundingClientRect().toJSON()})));await snap(p,`E2-place-${t}-${theme}`);}
        await calm(p);samples.push(await p.locator('[data-place]').evaluate(n=>({place:n.dataset.place,rect:n.getBoundingClientRect().toJSON()})));
        const first=await p.evaluate(()=>window.__r7Places[0]);const errors=samples.flatMap(s=>['x','y','width','height'].map(k=>Math.abs(s.rect[k]-first.rect[k])));report.placeContinuity.push({theme,noWebgl,first,samples,maxRectError:Math.max(...errors),pass:first.place==='DESK'&&samples.every(s=>s.place==='DESK')&&Math.max(...errors)<=1});
      }
    }finally{await p.context().close();}
  }
}
async function held(env,browser,theme,facts,report,snap) {
  const p=await open(env,browser,'V16',theme);
  try{
    for(let i=0;i<facts.slugs.length;i++){
      await settled(env,p,'/?view=crate');await p.mouse.move(1,1);
      // Keyboard and cue activation share the highlight; no direct stage mutation.
      for(let tries=0;tries<9&&await p.evaluate(()=>history.state.nd.state.raised)!==i;tries++)await p.keyboard.press('ArrowDown');
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
      const cue=await p.evaluate(()=>{const cue=document.querySelector('.needle-crate-cue'),proof=document.querySelector('.needle-proof'),r=cue.getBoundingClientRect(),b=proof.getBoundingClientRect();return {raised:history.state.nd.state.raised,numeral:cue.querySelector('.player-label-text').textContent,gap:r.top-b.bottom,leftError:r.left-b.left,active:document.activeElement?.outerHTML,shot:document.querySelector('[data-nd-stage]').dataset.shot,busy:document.querySelector('[data-nd-stage]').dataset.busy}});
      const slug=facts.slugs[cue.raised];await p.keyboard.press('Enter');await calm(p);const enter=p.url();
      if(!enter.includes(`record=${slug}`))await snap(p,`enter-miss-${i}-${theme}`);
      await p.keyboard.press('Escape');await calm(p);await p.locator('.needle-crate-cue').click();await calm(p);const click=p.url();
      report.crateInputs.push({theme,i,cue,enter,click,pass:Math.abs(cue.gap-24)<.1&&Math.abs(cue.leftError)<.1&&cue.numeral==='壹贰叁肆伍陆'[cue.raised]&&enter.includes(`record=${slug}`)&&click.includes(`record=${slug}`)});
    }
    for(const reduced of [false,true])for(const action of ['Escape','browser-back','BACK TO THE DECK']){
      await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});await settled(env,p,'/?record=songofmaka');await p.keyboard.press('3');await calm(p);
      const read=()=>p.evaluate(()=>({url:location.pathname+location.search,state:history.state?.nd?.state??null,shot:document.querySelector('[data-nd-stage]')?.dataset.shot??null,weather:document.querySelector('[data-nd-stage]')?.dataset.weather??null,scrollY,anchors:window.__nd?.scene.anchors().objects??{}}));
      const before=await read();await p.evaluate(()=>{window.__r7Steps=[];new MutationObserver(()=>{const n=document.querySelector('.needle-landing');if(n)window.__r7Steps.push(+n.dataset.step)}).observe(document.querySelector('[data-nd-stage]'),{subtree:true,childList:true,attributes:true,attributeFilter:['data-step']})});
      await p.keyboard.press('f');await calm(p);await p.locator('.needle-liner[data-phase="open"]').waitFor();
      if(action==='Escape')await p.keyboard.press('Escape');else if(action==='browser-back')await p.goBack();else await p.locator('.needle-liner .notes-way-back a').click();
      await calm(p);const after=await read(),steps=await p.evaluate(()=>[...new Set(window.__r7Steps??[])]),anchorError=Math.max(...Object.entries(before.anchors).flatMap(([k,v])=>after.anchors[k]?['x','y'].map(d=>Math.abs(v[d]-after.anchors[k][d])):[Infinity]));
      report.exactReturns.push({theme,reduced,action,before,after,steps,anchorError,pass:before.url===after.url&&JSON.stringify(before.state)===JSON.stringify(after.state)&&before.shot===after.shot&&before.weather===after.weather&&after.scrollY===0&&anchorError<=.01&&(!reduced||steps.length===0)});
    }
  }finally{await p.context().close();}
}
assert.equal('壹贰叁肆伍陆'.length,6);
module.exports={chromeDetails,plateDetails,continuity,held};

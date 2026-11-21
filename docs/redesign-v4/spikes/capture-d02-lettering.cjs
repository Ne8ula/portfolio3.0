const { createRequire } = require('node:module');
const root = require('node:path').resolve(__dirname, '../../..');
const req = createRequire(root + '/package.json');
const { chromium } = req('@playwright/test');
req('tsx/cjs');
const { PROJECTS } = req(root + '/lib/projects/catalog.ts');
const { PROFILE } = req(root + '/lib/portfolio/profile.ts');
const fs = require('node:fs');
const out = root + '/docs/redesign-v4/captures/d02-lettering-' + (process.argv.includes('r3d') ? 'r3d' : process.argv.includes('r3') ? 'r3' : 'r1');
fs.mkdirSync(out, { recursive: true });
(async () => {
 if (process.argv.includes('r3d')) return runR3d();
 if (process.argv.includes('r3')) return runR3();
 const browser = await chromium.launch({ channel:'chromium',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'] });
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const open=async(shot,extra='rm=1')=>{
  await page.goto('http://localhost:3000/v4-lettering?shot='+shot+'&'+extra,{waitUntil:'networkidle'});
  await page.waitForSelector('[data-spike-stage][data-ready="true"]');await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 };
 const measure=()=>page.evaluate(({projects,profile})=>{
  const rect=document.querySelector('[data-text-rect]'), bounds=rect.getBoundingClientRect();
  const overflow=[],facts=[],han=[],hanBoxes=[],viewportOverflow=[];
  const outside=(r,b)=>r.left<b.left-.6||r.top<b.top-.6||r.right>b.right+.6||r.bottom>b.bottom+.6;
  let textBoxes=0,factCount=0,hanCount=0;
  for(const el of document.querySelectorAll('[data-needle-drop] *')){
   const text=[...el.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim());
   if(!text.length)continue;
   const r=el.getBoundingClientRect(),detail={cls:el.className,text:el.textContent,rect:r.toJSON()};
   if(rect.contains(el)){textBoxes++;if(outside(r,bounds))overflow.push(detail);}
   if(outside(r,{left:0,top:0,right:innerWidth,bottom:innerHeight}))viewportOverflow.push(detail);
   if(el.classList.contains('nd-han')){
    const range=document.createRange();range.selectNodeContents(el);
    for(const line of range.getClientRects())if(outside(line,r))hanBoxes.push({...detail,line:line.toJSON()});
   }
  }
  for(const el of document.querySelectorAll('[data-fact],[data-profile]')){
   const key=el.dataset.fact||el.dataset.profile;const source=el.dataset.profile?profile:projects.find(p=>p.slug===(el.dataset.record||'songofmaka'));
   const value=key.split('.').reduce((obj,k)=>obj?.[k],source);
   factCount++;
   if(el.textContent!==value)facts.push({key,actual:el.textContent,expected:value});
   if(el.matches('a[data-fact$=".label"]')){
    const href=key.replace(/\.label$/,'.href').split('.').reduce((obj,k)=>obj?.[k],source);
    factCount++;if(el.getAttribute('href')!==href)facts.push({key:key.replace(/\.label$/,'.href'),actual:el.getAttribute('href'),expected:href});
   }
  }
  const contact=document.querySelector('.nd-chrome a');factCount++;
  if(contact.getAttribute('href')!==profile.links.find(link=>link.kind==='email')?.href)facts.push({key:'contact href'});
  for(const c of document.querySelector('[data-needle-drop]').textContent){if(/\p{Script=Han}/u.test(c)){hanCount++;if(!'壹贰叁肆伍陆柒捌玖问答渝熊浩辰'.includes(c))han.push(c);}}
  const scrollers=[...document.querySelectorAll('[data-needle-drop], [data-needle-drop] *')].filter(el=>getComputedStyle(el).display!=='inline'&&el.clientHeight>0&&el.scrollHeight!==el.clientHeight).map(el=>({cls:el.className,h:el.clientHeight,s:el.scrollHeight}));
  const min=sel=>Math.min(...[...document.querySelectorAll(sel)].map(el=>parseFloat(getComputedStyle(el).fontSize)));
  const buttons=[...document.querySelectorAll('.nd-track')].map(el=>el.getBoundingClientRect().height);
  return {shot:document.querySelector('[data-shot]').dataset.shot,bar:Number(document.querySelector('[data-spike-stage]').dataset.bar),bars:Number(document.querySelector('[data-spike-stage]').dataset.bars),overflow,facts,han,scrollers,hanBoxes,viewportOverflow,textBoxes,factCount,hanCount,rect:bounds.toJSON(),block:document.querySelector('.nd-block').getBoundingClientRect().toJSON(),bodyMin:min('.nd-body'),labelMin:min('.nd-label'),buttonMin:buttons.length?Math.min(...buttons):null,document:{scrollHeight:document.documentElement.scrollHeight,clientHeight:document.documentElement.clientHeight},barBox:document.querySelector('.nd-bars')?.getBoundingClientRect().toJSON(),barContent:document.querySelector('.nd-bar')?.getBoundingClientRect().toJSON()};
 },{projects:PROJECTS,profile:PROFILE});
 const results=[];
 for(const width of [1920,1024]){
  await page.setViewportSize({width,height:width===1920?1080:768});
  for(const shot of ['MAIN','CRATE','DECK','T1','T2','T3','T4','T5','ASK']){
   await open(shot);let m=await measure();results.push({width,...m});
   await page.screenshot({path:`${out}/${width}-${shot}-bar1.png`});
   for(let bar=1;bar<m.bars;bar++){
    await page.keyboard.press('ArrowDown');await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    results.push({width,...await measure()});await page.screenshot({path:`${out}/${width}-${shot}-bar${bar+1}.png`});
   }
  }
 }
 await page.setViewportSize({width:1920,height:1080});
 for(const shot of ['MAIN','DECK','T2','T3','ASK']){await open(shot,'rm=1&theme=light');results.push({width:1920,theme:'light',...await measure()});await page.screenshot({path:`${out}/light-${shot}.png`});}
 const reduced=[];
 for(const shot of ['MAIN','CRATE','DECK','T1','T2','T3','T4','T5','ASK']){
  await open(shot==='MAIN'||shot==='DECK'?'CRATE':shot==='CRATE'?'MAIN':'DECK');
  const keys=shot==='MAIN'?['Escape']:shot==='CRATE'?['Enter']:shot==='DECK'?[String(PROJECTS.findIndex(p=>p.slug==='songofmaka')+1)]:shot==='ASK'?['q']:[shot[1],'Enter'];
  const nextFrame=await page.evaluate(keys=>new Promise(resolve=>{
   for(const key of keys)window.dispatchEvent(new KeyboardEvent('keydown',{key}));
   requestAnimationFrame(()=>{const n=document.querySelector('[data-needle-drop]');resolve({shot:n.dataset.shot,busy:n.dataset.busy,motion:n.dataset.motion});});
  }),keys);
  const first=await page.locator('[data-needle-drop]').screenshot({path:`${out}/reduced-${shot}-first.png`});
  await page.waitForTimeout(1000);
  const later=await page.locator('[data-needle-drop]').screenshot({path:`${out}/reduced-${shot}-1s.png`});
  reduced.push({shot,nextFrame,equal:first.equals(later)});
 }
 const reducedEqual=reduced.every(test=>test.equal&&test.nextFrame.shot===test.shot&&test.nextFrame.busy==='false'&&test.nextFrame.motion==='rest');
 const menu=()=>page.evaluate(()=>{const n=document.querySelector('[data-needle-drop]'),s=document.querySelector('[data-spike-stage]');return {shot:n.dataset.shot,busy:n.dataset.busy,motion:n.dataset.motion,track:s.dataset.track,band:s.dataset.band,bar:s.dataset.bar,bars:s.dataset.bars,url:location.href,history:history.state?.needleDrop};});
 await open('DECK');await page.keyboard.press('3');await page.keyboard.press('Enter');await page.keyboard.press('ArrowRight');await page.keyboard.press('Escape');await page.waitForTimeout(100);const escaped=await menu();
 await open('DECK');await page.keyboard.press('3');await page.keyboard.press('Enter');await page.keyboard.press('ArrowRight');await page.goBack();await page.waitForTimeout(100);const backed=await menu();
 await open('DECK','');await page.keyboard.press('x');await page.keyboard.press('3');
 const skip=await page.evaluate(()=>new Promise(resolve=>{
  const snapshot=()=>{const n=document.querySelector('[data-needle-drop]'),s=document.querySelector('[data-spike-stage]');return {shot:n.dataset.shot,busy:n.dataset.busy,motion:n.dataset.motion,track:s.dataset.track,band:s.dataset.band,bar:s.dataset.bar};};
  window.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));const started=performance.now();
  setTimeout(()=>{
   const before=snapshot(),keyAt=performance.now();window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));
   requestAnimationFrame(()=>resolve({before,...snapshot(),keyAfterMs:keyAt-started,nextFrameAfterMs:performance.now()-keyAt}));
  },50);
 }));await page.screenshot({path:out+'/skip-next-frame.png'});
 await open('DECK');await page.locator('.nd-track').nth(2).click();const tap1=await menu();await page.locator('.nd-track').nth(2).click();const tap2=await menu();
 const renderer=await page.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl');const e=gl?.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER);});
 const response=await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});await page.screenshot({path:out+'/home-unchanged.png'});const home={status:response.status(),stage:await page.locator('[data-needle-drop]').count(),h1:await page.locator('h1').allTextContents()};
 const failures=[];
 for(const m of results){
  const name=`${m.width}/${m.theme||'dark'}/${m.shot}/bar${m.bar+1}`;
  for(const key of ['overflow','facts','han','scrollers','hanBoxes','viewportOverflow'])if(m[key].length)failures.push(`${name}: ${key}=${m[key].length}`);
  if(m.bodyMin<16||m.labelMin<11||m.buttonMin!==null&&m.buttonMin<44)failures.push(`${name}: minimum size`);
  if(m.document.scrollHeight!==m.document.clientHeight)failures.push(`${name}: document scroll`);
  if(m.barBox&&m.barContent.bottom>m.barBox.bottom+.6)failures.push(`${name}: bar content overflow`);
 }
 if(!reducedEqual)failures.push('reduced motion');
 if(JSON.stringify(escaped)!==JSON.stringify(backed))failures.push('browser back differs from Escape');
 if(skip.before.busy!=='true'||skip.shot!=='T4'||skip.busy!=='false'||skip.motion!=='rest'||skip.track!=='3')failures.push('next-frame skip');
 if(tap1.shot!=='DECK'||tap1.band!=='2'||tap2.shot!=='T3')failures.push('two-tap track buttons');
 if(home.status!==200||home.stage!==0||!home.h1.includes(PROFILE.name))failures.push('home load');
 if(errors.length)failures.push('browser errors');
 const report={renderer,errors,failures,reducedEqual,reduced,escaped,backed,skip,tap1,tap2,home,results};fs.writeFileSync(out+'/checks.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify({...report,results:results.map(m=>({...m,barBox:undefined,barContent:undefined}))},null,2));await browser.close();
 if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});

async function runR3() {
 const { CONTROL_NAMES } = req(root + '/components/feed/stage/labels.ts');
 const { SITE_NAV } = req(root + '/lib/site/navigation.ts');
 const sharp = req('sharp');
 const browser = await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
 try {
 const page = await browser.newPage({viewport:{width:1920,height:1080}});
 const cdp = await page.context().newCDPSession(page);
 await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
 const errors=[]; page.on('pageerror',error=>errors.push(error.message));
 const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const open=async(shot='MAIN',head='a',extra='rm=1')=>{
  await page.goto(`http://localhost:3000/v4-lettering?head=${head}&shot=${shot}&band=2&${extra}`,{waitUntil:'networkidle',timeout:120000});
  await page.waitForSelector('[data-ready="true"]'); await page.evaluate(()=>document.fonts.ready); await frame();
  await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
 };
 const platformFonts=async(selector)=>{
  const {root:doc}=await cdp.send('DOM.getDocument');
  const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:doc.nodeId,selector});
  return nodeId ? (await cdp.send('CSS.getPlatformFontsForNode',{nodeId})).fonts : [];
 };
 const renderer=await page.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl');const e=gl?.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER);});
 const results=[];
 const cases=[];
 for(const [view,width,height] of [['V16',1920,1080],['V21',3440,1440],['V32',3840,1080]])for(const head of ['a','b','c'])cases.push({view,width,height,head,shot:'MAIN'});
 cases.push({view:'4x3',width:1024,height:768,head:'a',shot:'MAIN'});
 for(const shot of ['DECK','T1','ASK'])cases.push({view:'V16',width:1920,height:1080,head:'a',shot});
 for(const sample of cases){
  const {width,height,head,shot,view}=sample;
  await page.setViewportSize({width,height}); await open(shot,head);
  const m=await page.evaluate(({projects,profile,nav,controls})=>{
   const root=document.querySelector('.nd-stage'),u=innerHeight/1080;
   const box=el=>el.getBoundingClientRect().toJSON();
   const facts=[],invalid=[];
   const allStrings=value=>typeof value==='string'?[value]:value&&typeof value==='object'?Object.values(value).flatMap(allStrings):[];
   const allowed=new Set([...allStrings(projects),...allStrings(profile),...nav.map(x=>x.label),...controls]);
   const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
   while(n=walker.nextNode()){
    const text=n.textContent.trim(),parent=n.parentElement;
    if(!text||parent.closest('[aria-hidden="true"]'))continue;
    if(allowed.has(text)||[...text].every(c=>'壹贰叁肆伍陆柒捌玖问答渝熊浩辰'.includes(c)))continue;
    const fact=parent.closest('[data-fact],[data-profile]');
    if(fact&&allowed.has(fact.textContent))continue;
    if(parent.closest('[data-control-counter]')&&/^\d+\/\d+$/.test(text))continue;
    invalid.push({text,cls:parent.className});
   }
   for(const el of root.querySelectorAll('[data-fact],[data-profile]')){
    const key=el.dataset.fact||el.dataset.profile,source=el.dataset.profile?profile:projects.find(x=>x.slug===(el.dataset.record||'songofmaka'));
    const expected=key.split('.').reduce((x,k)=>x?.[k],source);
    if(el.textContent!==expected)facts.push({key,actual:el.textContent,expected});
   }
   const han=[...new Set([...root.textContent].filter(c=>/\p{Script=Han}/u.test(c)))].map(glyph=>({glyph,code:'U+'+glyph.codePointAt(0).toString(16).toUpperCase()}));
   const targets=[...root.querySelectorAll('a,button')].map(el=>({text:el.textContent||el.getAttribute('aria-label'),cls:el.className,topLine:!!el.closest('.nd-masthead'),...box(el)}));
   const overlaps=[];
   for(let i=0;i<targets.length;i++)for(let j=i+1;j<targets.length;j++){
    const a=targets[i],b=targets[j];
    if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5)overlaps.push([a.text,b.text]);
   }
   const ctx=document.createElement('canvas').getContext('2d');
   const rgb=color=>{ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3);};
   const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
   const ground=rgb(getComputedStyle(root).getPropertyValue('--nd-field'));
   const silks=[...root.querySelectorAll('[data-silk="true"]')].map(el=>{
    const copy=el.querySelector('.nd-han-copy'),real=el.querySelector('.nd-han-real'),css=getComputedStyle(copy),l=lum(rgb(css.color)),g=lum(ground);
    return {text:real.textContent,copy:copy.textContent,sharp:Number(el.dataset.sharp),split:el.dataset.split,blur:parseFloat(css.filter.slice(5)),contrast:(Math.max(l,g)+.05)/(Math.min(l,g)+.05),selectable:getComputedStyle(real).userSelect==='text',hidden:copy.getAttribute('aria-hidden')==='true',unselectable:css.userSelect==='none',...box(el)};
   });
   const fonts=[...root.querySelectorAll('.nd-display,.nd-body:not(.nd-bars),.nd-lines>span,.nd-lines>a,.nd-label,.nd-nav-ink,.nd-han-real,.nd-index-glyph,.nd-current-title')].filter(el=>el.getClientRects().length).map((el,i)=>{
    el.dataset.fontProbe=String(i);const css=getComputedStyle(el),font=`${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    ctx.font=font;const metrics=ctx.measureText(css.textTransform==='uppercase'?el.textContent.toUpperCase():el.textContent);
    return {id:i,role:el.className,text:el.textContent,family:css.fontFamily,weight:css.fontWeight,axes:css.fontVariationSettings,size:parseFloat(css.fontSize),check:document.fonts.check(`${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily.split(',')[0]}`,el.textContent),fullStackCheck:document.fonts.check(font,el.textContent),glyphHeight:metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent,topLine:!!el.closest('.nd-masthead')};
   });
   const slot=box(root.querySelector('.nd-theme-slot'));
   const name=root.querySelector('.nd-name-block');
   return {han,invalid,facts,targets,overlaps,silks,fonts,ground,u,themeMargin:innerWidth-slot.right,themeSlot:slot,fit:{nameCap:name?.dataset.cap,topSize:root.querySelector('.nd-masthead').dataset.fit,nameClearance:root.querySelector('.nd-masthead').dataset.nameClearance},nameRects:name?[...name.children].map(el=>({cls:el.className,...box(el)})):[],bar:root.querySelector('.nd-bar')&&box(root.querySelector('.nd-bar')),barBox:root.querySelector('.nd-bars')&&box(root.querySelector('.nd-bars'))};
  },{projects:PROJECTS,profile:PROFILE,nav:SITE_NAV,controls:CONTROL_NAMES});
  for(const font of m.fonts)font.platform=await platformFonts(`[data-font-probe="${font.id}"]`);
  const families=[...new Set(m.fonts.flatMap(f=>f.platform.map(x=>x.familyName.replace(/ (ExtraLight|SemiBold|Medium|Regular|Italic|96pt.*)$/,''))))];
  await page.screenshot({path:`${out}/${view}-${head}-${shot}.png`});
  const hide=await page.addStyleTag({content:'.nd-block,.nd-weather,.nd-back,.nd-key-legend,.nd-leader{visibility:hidden!important}'});
  const top=await page.screenshot({clip:{x:0,y:0,width,height:Math.ceil(100*m.u)}}); await hide.evaluate(el=>el.remove());
  const {data,info}=await sharp(top).removeAlpha().raw().toBuffer({resolveWithObject:true});let pixels=0;
  for(let p=0;p<data.length;p+=info.channels)if(Math.max(...m.ground.map((v,i)=>Math.abs(v-data[p+i])))>20)pixels++;
  const glyphs=m.fonts.filter(f=>f.topLine),tallest=Math.max(...glyphs.map(f=>f.glyphHeight/m.u)),smallest=Math.min(...glyphs.map(f=>f.size/m.u));
  const narrow=width/m.u<1776;
  const presence={tallest,smallest,ratio:tallest/smallest,filledShare:pixels/(width*height),compact:narrow};
  const targetFailures=m.targets.filter(t=>t.width<43.9||t.height<43.9||t.left<-.5||t.right>width+.5||t.top<-.5||t.bottom>height+.5);
  const topOutside=m.targets.filter(t=>t.topLine&&(t.top<-.5||t.bottom>100*m.u+.5));
  const test11={pass:m.fonts.every(f=>f.check&&f.platform.length>0&&f.platform.every(p=>p.isCustomFont))&&families.length<=4&&m.han.every(h=>'壹贰叁肆伍陆柒捌玖问答渝熊浩辰'.includes(h.glyph)),families,reason:'DOM roles and platform font usage; scene textures not measured'};
  const test12={pass:m.silks.length<=2&&m.silks.every(s=>s.sharp>=.55&&s.contrast>=3&&s.selectable&&s.hidden&&s.unselectable&&s.text===s.copy&&s.blur<=10*m.u+.1),groups:m.silks.length,reason:'Flat ground only; scene-edge intersection measured by unit assertions separately'};
  const test13={pass:!m.facts.length&&!m.invalid.length,factErrors:m.facts,textErrors:m.invalid};
  const test14={pass:m.fit.nameClearance!=='false'&&Math.abs(m.themeMargin-48*m.u)<.6&&!targetFailures.length&&!m.overlaps.length&&!topOutside.length&&(narrow||(presence.tallest>=64&&presence.ratio>=4.5))&&presence.filledShare<=.025,targetFailures,topOutside,overlaps:m.overlaps,presence,reason:'Deck-part box intersections require the scene; compact row waives display presence floor'};
  results.push({...sample,...m,tests:{11:test11,12:test12,13:test13,14:test14}});
  console.log(view,head,shot,JSON.stringify({fit:m.fit,tests:Object.fromEntries(Object.entries(results.at(-1).tests).map(([k,v])=>[k,v.pass])),presence,targetFailures:targetFailures.map(t=>t.text),overlaps:m.overlaps}));
 }
 // Per-code-point CDP usage is stronger than equal-width CJK fallback comparisons.
 const coverage=[];
 await open();
 for(const [variable,family,weight] of [['--font-nd-han','Noto Serif SC',200],['--font-nd-han','Noto Serif SC',900],['--font-nd-xiaowei','ZCOOL XiaoWei',400],['--font-nd-brush','Ma Shan Zheng',400]]){
  for(const glyph of '壹贰叁肆伍陆柒捌玖问答渝熊浩辰'){
   const font=await page.evaluate(async({variable,weight,glyph})=>{
    const root=document.querySelector('[data-spike-stage]'),node=document.createElement('span');node.id='glyph-coverage';node.textContent=glyph;node.style.cssText=`position:fixed;top:300px;left:700px;font: ${weight} 96px var(${variable});pointer-events:none`;root.append(node);
    const css=getComputedStyle(node);await document.fonts.load(`${weight} 96px ${css.fontFamily}`,glyph);return {family:css.fontFamily,check:document.fonts.check(`${weight} 96px ${css.fontFamily}`,glyph)};
   },{variable,weight,glyph});await frame();
   const platform=await platformFonts('#glyph-coverage');
   coverage.push({glyph,code:'U+'+glyph.codePointAt(0).toString(16).toUpperCase(),family,weight,...font,platform,pass:font.check&&platform.length>0&&platform.every(p=>p.isCustomFont&&p.familyName.replaceAll(' ','').toLowerCase().includes(family.replaceAll(' ','').toLowerCase()))});
   await page.locator('#glyph-coverage').evaluate(el=>el.remove());
  }
 }
 const reduced=[];
 await page.setViewportSize({width:1920,height:1080});
 for(const [from,keys,to] of [['MAIN',['Enter'],'CRATE'],['CRATE',['1'],'DECK'],['DECK',['3'],'DECK'],['DECK',['Enter'],'T3'],['T1',['ArrowRight'],'T2'],['MAIN',['q'],'ASK'],['T1',['Escape'],'DECK'],['MAIN',['w'],'MAIN']]){
  await open(from);for(const key of keys)await page.keyboard.press(key);await frame();
  const first=await page.locator('.nd-stage').screenshot();await page.waitForTimeout(1000);const later=await page.locator('.nd-stage').screenshot();
  reduced.push({from,keys,to,actual:await page.locator('.nd-stage').getAttribute('data-shot'),equal:first.equals(later)});
 }
 await open('DECK','a','');await page.waitForTimeout(1000);await page.keyboard.press('Enter');await page.waitForTimeout(50);await page.keyboard.press('ArrowRight');await frame();
 const skip=await page.locator('.nd-stage').evaluate(el=>({shot:el.dataset.shot,busy:el.dataset.busy}));
 const checks={renderer,errors,results,coverage,reduced,skip,tests:{
  7:{pass:null,reason:'Scene object and core boxes not measured on flat harness'},
  11:{pass:results.every(r=>r.tests[11].pass)&&coverage.every(c=>c.pass),reason:'DOM only; textures unverified'},
  12:{pass:results.every(r=>r.tests[12].pass),reason:'Flat-ground contrast only'},
  13:{pass:results.every(r=>r.tests[13].pass)},
  14:{pass:results.every(r=>r.tests[14].pass),reason:'Scene hardware intersections unverified'},
  15:{pass:null,reason:'Fog/rain-ceiling scene captures required'},
  20:{pass:reduced.every(r=>r.equal&&r.to===r.actual),reason:'DOM only; W without scene is deliberately unchanged'}
 }};
 fs.writeFileSync(out+'/checks.json',JSON.stringify(checks,null,2));
 console.log(JSON.stringify({renderer,errors,tests:checks.tests,coverageFailures:coverage.filter(c=>!c.pass),reduced,skip},null,2));
 if(errors.length||Object.values(checks.tests).some(test=>test.pass===false))process.exitCode=1;
 } finally { await browser.close(); }
}

async function runR3d() {
 const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
 const results=[], errors=[], retries=[];
 const prior=fs.existsSync(out+'/checks.json')?JSON.parse(fs.readFileSync(out+'/checks.json','utf8')):null;
 const report={at:new Date().toISOString(),results,errors,retries,previousRuns:prior?[...(prior.previousRuns||[]),{...prior,previousRuns:undefined}]:[]};
 const save=()=>fs.writeFileSync(out+'/checks.json',JSON.stringify(report,null,2));
 try {
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  page.on('pageerror',e=>errors.push({url:page.url(),message:e.message}));
  const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const open=async(scene,head='b',shot='MAIN',weather='clear',rm=true)=>{
   const url=`http://localhost:3000/${scene?'v4-scene?look=ink&':'v4-lettering?'}head=${head}&shot=${shot}&band=2&weather=${weather}${rm?'&rm=1':''}`;
   for(let attempt=0;attempt<4;attempt++){
    try {
     const response=await page.goto(url,{waitUntil:'networkidle',timeout:120000});
     if(!response.ok())throw new Error(`HTTP ${response.status()}`);
     await page.waitForSelector('[data-spike-stage][data-ready="true"]',{timeout:20000});
     if(scene)await page.waitForFunction(()=>window.__feedScene?.ready,{},{timeout:20000});
     await page.evaluate(()=>document.fonts.ready);await frame();
     await page.addStyleTag({content:'nextjs-portal{display:none!important}'});return;
    }catch(error){if(!scene||attempt===3)throw error;retries.push({url,attempt,message:error.message});await page.waitForTimeout(2000);}
   }
  };
  const measure=()=>page.evaluate(({projects,profile})=>{
   const root=document.querySelector('.nd-stage'),u=innerHeight/1080,a=window.__feedScene?.scene?.anchors();
   const box=e=>e.getBoundingClientRect().toJSON();
   const gap=(a,b)=>Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom))/u;
   const selector='.nd-nav-ink,.nd-index-glyph,.nd-current-title,.nd-name,.nd-name-han,.nd-role,.nd-cue,.nd-back,.nd-key-legend,.nd-weather,.nd-track-title,.nd-numeral,.nd-deck-title>.nd-display,.nd-seal,.nd-meta,.nd-readout>.nd-label,.nd-loop,.nd-pressed,.nd-answer-label,.nd-answer,.nd-field,.nd-bar-controls,.nd-track-strip';
   const elements=[...root.querySelectorAll(selector)].filter(e=>!e.closest('.nd-outgoing'));
   const rects=elements.map(e=>({cls:e.className,text:(e.querySelector('.nd-han-real')||e).textContent,...box(e)}));
   const overlaps=[];
   for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
    const a=rects[i],b=rects[j],pair=elements[i].closest('.nd-track-pair');
    if(pair&&pair===elements[j].closest('.nd-track-pair'))continue;
    if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5)overlaps.push([a.cls,b.cls,a.text,b.text]);
   }
   const solids=a?.solids??[],distances=rects.flatMap(r=>solids.map(s=>({text:r.text,cls:r.cls,solid:s.name,gap:gap(r,s)})));
   const nav=[...root.querySelectorAll('.nd-nav-ink,.nd-index-glyph,.nd-current-title,.nd-back')].map(e=>{const r=box(e);return{text:e.textContent,inset:Math.min(r.left,r.top,innerWidth-r.right,innerHeight-r.bottom)/u,...r};});
   const ctx=document.createElement('canvas').getContext('2d');
   const crops=[...root.querySelectorAll('.nd-name,.nd-name-han')].map(e=>{const r=box(e),css=getComputedStyle(e);ctx.font=`${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;const cap=e.matches('.nd-name-han')?parseFloat(css.fontSize):ctx.measureText('H').actualBoundingBoxAscent;return{cls:e.className,capHeight:cap,crop:Math.max(0,-r.left,-r.top,r.right-innerWidth,r.bottom-innerHeight)/cap};});
   const rgb=color=>{ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3);};
   const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
   const ground=rgb(getComputedStyle(root).getPropertyValue('--nd-field'));
   const area=ps=>Math.abs(ps.reduce((s,p,i)=>{const q=ps[(i+1)%ps.length];return s+p.x*q.y-q.x*p.y;},0))/2;
   const silks=[...root.querySelectorAll('[data-silk="true"]')].map(e=>{
    const r=box(e),real=e.querySelector('.nd-han-real'),copy=e.querySelector('.nd-han-copy'),css=getComputedStyle(copy),patches=JSON.parse(e.dataset.softAreas),color=rgb(css.color),text=rgb(getComputedStyle(real).color),l=lum(color),g=lum(ground);
    return{text:real.textContent,soft:patches.reduce((s,p)=>s+area(p),0)/(r.width*r.height),patches:patches.length,characterSoft:JSON.parse(e.dataset.characterSoft),split:e.dataset.split,hairline:getComputedStyle(e.querySelector('.nd-silk-line')).display!=='none',blur:parseFloat(css.filter.slice(5)),em:parseFloat(css.fontSize),contrast:(Math.max(l,g)+.05)/(Math.min(l,g)+.05),mixError:Math.max(...color.map((v,i)=>Math.abs(v-(text[i]*.7+ground[i]*.3)))),opacity:css.opacity,selectable:getComputedStyle(real).userSelect==='text',masked:getComputedStyle(real).clipPath!=='none',...r};
   });
   const tucks=[...root.querySelectorAll('.nd-track-pair')].map(e=>{const han=e.querySelector('.nd-numeral'),english=e.querySelector('.nd-track-title'),h=box(han),n=box(english),range=document.createRange();range.selectNodeContents(english);return{text:english.textContent,tuck:Math.max(0,h.right-n.left)/range.getBoundingClientRect().width,hanInFront:Number(getComputedStyle(han).zIndex)>Number(getComputedStyle(english).zIndex),whole:h.left>=0&&h.top>=0&&h.right<=innerWidth&&h.bottom<=innerHeight};});
   const gaps=[['weather','legend','.nd-weather','.nd-key-legend'],['weather','name','.nd-weather','[data-head="a"] .nd-name-block'],['legend','name','.nd-key-legend','[data-head="a"] .nd-name-block']].map(([a,b,sa,sb])=>{const x=document.querySelector(sa),y=document.querySelector(sb);return{pair:[a,b],gap:x&&y?gap(box(x),box(y)):null,reason:x&&y?null:'not simultaneously rendered'};});
   const facts=[];
   for(const e of root.querySelectorAll('[data-fact],[data-profile]')){if(e.closest('.nd-outgoing'))continue;const key=e.dataset.fact||e.dataset.profile,source=e.dataset.profile?profile:projects.find(p=>p.slug===(e.dataset.record||'songofmaka')),expected=key.split('.').reduce((v,k)=>v?.[k],source);if(e.textContent!==expected)facts.push({key,actual:e.textContent,expected});}
   const han=[...root.textContent].filter(c=>/\p{Script=Han}/u.test(c)&&!'壹贰叁肆伍陆柒捌玖问答渝熊浩辰'.includes(c));
   const tests={1:!overlaps.length&&distances.every(d=>d.gap>=15.9),2:nav.every(n=>n.inset>=11.9)&&crops.every(c=>c.crop<=.12),3:silks.every(s=>s.patches>=1&&s.patches<=2&&s.soft>=.2&&s.soft<=.35&&s.characterSoft.every(v=>v<=.5)&&s.blur<=Math.min(.035*s.em,6*u)+.01&&s.contrast>=3&&s.mixError<=1&&s.opacity==='1'&&s.selectable&&s.masked&&s.hairline===(s.split==='edge')),4:tucks.every(t=>t.tuck<=.1&&t.hanInFront&&t.whole),6:gaps.every(g=>g.gap===null||g.gap>=23.9)};
   return{u,solidsPresent:a?.solids!==undefined,solids,rects,overlaps,distances,nav,crops,silks,tucks,gaps,facts,han,tests,unplaced:[...root.querySelectorAll('[data-clear="false"]')].map(e=>e.className),contrastScope:'computed flat text/ground mixture; not local scene-pixel contrast'};
  },{projects:PROJECTS,profile:PROFILE});
  const capture=async(scene,head,shot,weather,width=1920,height=1080)=>{
   await page.setViewportSize({width,height});await open(scene,head,shot,weather);
   const name=`${scene?'scene':'flat'}-${width}-${head}-${shot}-${weather.toUpperCase()}`;
   const m=await measure();results.push({name,scene,width,height,head,shot,weather,...m});save();
   await page.screenshot({path:`${out}/${name}.png`});
   console.log(name,JSON.stringify({tests:m.tests,solids:m.solidsPresent,overlaps:m.overlaps,solidFailures:m.distances.filter(d=>d.gap<15.9),unplaced:m.unplaced}));
  };
  // Required flat comparisons precede all real-scene stills.
  for(const [width,height] of [[1920,1080],[3440,1440]])for(const head of ['a','b','c'])await capture(false,head,'MAIN','clear',width,height);
  for(const shot of ['DECK','T1','ASK'])await capture(false,'b',shot,'clear');
  await open(false,'b','MAIN');
  const first=await page.locator('.nd-stage').screenshot();await page.waitForTimeout(1000);
  report.reducedStill=first.equals(await page.locator('.nd-stage').screenshot());
  await open(true,'b','MAIN','clear',false);await page.waitForTimeout(2200);
  await page.keyboard.press('Enter');await page.waitForTimeout(1000);await page.keyboard.press(String(PROJECTS.findIndex(p=>p.slug==='songofmaka')+1));await page.waitForTimeout(1500);
  report.callbacks=await page.locator('[data-spike-stage]').evaluate(e=>{const d=e.dataset,stamp=e.querySelector('.nd-seal')?.getBoundingClientRect(),p=JSON.parse(d.burstPoint||'null');return{readyAt:Number(d.sceneReadyAt),arriveAt:Number(d.arriveAt),readyDelayMs:Number(d.arriveAt)-Number(d.sceneReadyAt),arriveAvailable:d.arriveAvailable,stampAt:Number(d.stampAt),burstAt:Number(d.burstAt),burstDelayMs:Number(d.burstAt)-Number(d.stampAt),burstAvailable:d.burstAvailable,point:p,stampCenterError:p&&stamp?Math.hypot(p.x-(stamp.left+stamp.right)/2,p.y-(stamp.top+stamp.bottom)/2):null,shot:e.querySelector('[data-shot]').dataset.shot};});
  report.callbacks.pass=report.callbacks.arriveAvailable==='true'&&report.callbacks.readyDelayMs<=1&&report.callbacks.burstAvailable==='true'&&report.callbacks.burstDelayMs<=1&&report.callbacks.stampCenterError<.5;
  report.callbacks.reason='Immediate means within 1 ms; ready-before-handle binding delay is kept as a failure, not waived.';
  report.renderer=await page.evaluate(()=>window.__feedScene.info().renderer);
  save();
  for(const head of ['a','b','c'])for(const weather of ['clear','rain'])await capture(true,head,'MAIN',weather);
  for(const shot of ['DECK','T1','ASK'])await capture(true,'b',shot,'rain');
  // Feature detection is checked against the same real boxes, with only their publication disabled.
  report.fallback=[];
  for(const head of ['a','b','c']) {
   await open(true,head,'MAIN','rain');
   const fallback=await page.evaluate(()=>{const scene=window.__feedScene.scene,original=scene.anchors.bind(scene);window.__r3dSolids=original().solids;scene.anchors=()=>({...original(),solids:undefined});window.dispatchEvent(new Event('resize'));return{solidsOriginallyPresent:window.__r3dSolids!==undefined};});
   await frame();fallback.measure=await measure();
   fallback.distanceFailures=await page.evaluate(()=>{const solids=window.__r3dSolids||[],u=innerHeight/1080;return [...document.querySelectorAll('.nd-nav-ink,.nd-index-glyph,.nd-current-title,.nd-name,.nd-name-han,.nd-role,.nd-cue')].flatMap(e=>{const a=e.getBoundingClientRect();return solids.flatMap(b=>{const gap=Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom))/u;return gap<15.9?[{text:e.textContent,solid:b.name,gap}]:[];});});});
   report.fallback.push({head,...fallback});
  }
  report.failures=results.flatMap(r=>Object.entries(r.tests).filter(([,pass])=>!pass).map(([item])=>`${r.name}: item ${item}`));
  if(!report.callbacks.pass)report.failures.push('item 5: callback timing');
  if(report.fallback.some(f=>f.distanceFailures.length||f.measure.overlaps.length))report.failures.push('item 1: legacy anchors fallback');
  if(!report.reducedStill)report.failures.push('reduced still');
  if(results.some(r=>r.facts.length||r.han.length))report.failures.push('facts or confirmed Han');
  save();console.log(JSON.stringify({renderer:report.renderer,failures:report.failures,callbacks:report.callbacks,reducedStill:report.reducedStill,fallback:report.fallback.map(f=>({head:f.head,failures:f.distanceFailures}))},null,2));
  if(report.failures.length||errors.length)process.exitCode=1;
 } finally {save();await browser.close();}
}

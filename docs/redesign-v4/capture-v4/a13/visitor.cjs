const assert = require('node:assert/strict')
const { point } = require('../stage.cjs')

const settled = async (page,shot) => page.waitForFunction(want=>{
  const stage=document.querySelector('[data-nd-stage]')
  return stage?.dataset.ready==='true' && stage.dataset.shot===want && window.__nd?.scene && !window.__nd.scene.busy()
},shot,{timeout:90000})

async function crateState(page) {
  return page.evaluate(()=>{
    const scene=window.__nd?.scene || window.__feedScene.scene
    const info=scene.info(), band=document.querySelector('.record-bar')?.getBoundingClientRect()
    const unit=Math.min(innerHeight/1080,innerWidth/1500)
    const top=Math.min(...info.sleeves.flatMap(r=>[r.left.y,r.right.y,r.backLeft.y,r.backRight.y]))
    return {renderer:info.renderer,slug:document.querySelector('.needle-column h1')?.textContent,
      front:info.state.highlight,barBottom:band?.bottom??null,clearance:band?(top-band.bottom)/unit:null,
      sleeves:info.sleeves.map(s=>({slot:s.slot,packed:s.packed,visible:s.visible,x:s.left.x,y:s.left.y,cap:s.capTop.y,base:s.capBase.y})),
      fan:info.fan, count:info.sleeves.length}
  })
}
async function advance(page,key,index) {
  if(key==='wheel') {
    const viewport=page.viewportSize()
    await page.mouse.move(Math.round(viewport.width*.5),Math.round(viewport.height*.55))
    await page.mouse.wheel(0,135)
  }
  else await page.keyboard.press(key)
  try {
    await page.waitForFunction(n=>{
      if(history.state?.nd?.state?.raised!==n || window.__nd.scene.busy())return false
      const sleeves=window.__nd.scene.info().sleeves
      return sleeves.every((s,k)=>Math.abs(s.slot-(k-n+sleeves.length)%sleeves.length)<.00001)
    },index,{timeout:5000})
  } catch(error) {
    const state=await page.evaluate(()=>({history:history.state?.nd?.state,front:window.__nd?.scene?.crateFront(),focus:document.activeElement?.tagName,shot:document.querySelector('[data-nd-stage]')?.dataset.shot}))
    throw Error(key+' to '+index+' failed: '+JSON.stringify(state),{cause:error})
  }
}
async function assertSleeve(page,record,index) {
  await settled(page,'SLEEVE')
  await page.waitForSelector('[data-sleeve-insert][data-home="true"]')
  // The first input during the 380 ms write-on intentionally completes it.
  // Await the actual word effects and the end of that input window before testing navigation.
  await page.evaluate(async()=>{
    const element=document.querySelector('[data-sleeve-insert]')
    const since=performance.now()
    await Promise.all(element.getAnimations({subtree:true}).filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})))
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      await new Promise(resolve=>setTimeout(resolve,Math.max(0,381-(performance.now()-since))))
  })
  const state=await page.evaluate(()=>{
    const info=window.__nd.scene.info()
    return {slug:new URL(location.href).searchParams.get('record'),dom:document.querySelector('.needle-column')?.dataset.record,
      record:info.state.record,discs:info.records.length,history:history.state?.nd?.state}
  })
  assert.equal(state.slug,record.slug)
  assert.equal(state.record,index)
  assert.equal(state.discs,1)
  return state
}
async function runFlows({visit,runCase,fixtureSlug,SOFTWARE}) {
  await runCase('bespoke-work-scroll',{count:6,slug:'shanghainoir',part:3},picture=>visit({
    count:6,params:{visitor:1,record:'shanghainoir',track:3},
  },async page=>{
    await settled(page,'SLEEVE')
    const panel=page.locator('[data-sleeve-insert][data-home="true"] [role="tabpanel"]:not([hidden])')
    const outcome=panel.locator('[data-fact="projects.shanghainoir.outcomes.0"]')
    await outcome.waitFor({state:'attached'})
    const read=()=>outcome.evaluate(n=>{
      const p=n.closest('[role="tabpanel"]'),r=p.getBoundingClientRect(),s=n.getBoundingClientRect()
      return {text:n.textContent,scroll:p.scrollTop,panel:[r.top,r.bottom],caption:[s.top,s.bottom]}
    })
    const start=await read()
    await picture('noir-work-top',page)
    const r=await panel.boundingBox()
    await page.mouse.move(r.x+r.width/2,r.y+r.height/2)
    await page.mouse.wheel(0,640)
    await page.waitForFunction(()=>document.querySelector('[data-sleeve-insert] [role="tabpanel"]:not([hidden])')?.scrollTop>0)
    const end=await read()
    assert.ok(end.caption[0]>=end.panel[0] && end.caption[1]<=end.panel[1])
    await picture('noir-work-scrolled',page)
    return {start,end}
  }))
  for(const count of [6,7,8,9,12]) for(const size of (count===6||count===8?['V16']:['V16','V21','V32','compact'])) {
    const position=count===7?'first':count===9?'middle':'last'
    const id='crate-'+count+'-'+size
    await runCase(id,{count,size,position},picture=>visit({count,size,position,params:{visitor:'1'}},async(page,records)=>{
      await settled(page,'MAIN')
      const desk=await crateState(page)
      assert.equal(desk.sleeves.filter(s=>s.visible).length,count,'every record is present in the tray')
      if(size==='V16' && [7,12].includes(count)) await picture('main-'+count,page)
      if(size==='V16' && count<9) {
        await page.keyboard.press('9')
        await page.getByText('NOT YET PRESSED',{exact:true}).filter({visible:true}).first().waitFor()
        await settled(page,'MAIN')
      }
      const anchor=await point(page,['crate'])
      await page.mouse.click(anchor.x,anchor.y)
      await page.mouse.move(-100,-100)
      await settled(page,'CRATE')
      const start=await crateState(page)
      assert.ok(start.renderer && !SOFTWARE.test(start.renderer),start.renderer)
      assert.equal(start.count,count)
      assert.deepEqual(start.sleeves.map(s=>s.visible),records.map((_,i)=>i<6))
      await picture(id,page)
      const steps=[]
      for(let i=1;i<=count;i++) {
        const expected=i%count
        await advance(page,i===1?'wheel':'ArrowRight',expected)
        const state=await crateState(page)
        assert.deepEqual(state.sleeves.map(s=>s.visible),records.map((_,i)=>(i-expected+count)%count<6))
        if(count===12 && i===1 && size==='V16') await picture('crate-12-next',page)
        steps.push(state.front)
      }
      const end=await crateState(page)
      assert.equal(end.front,start.front)
      assert.deepEqual(end.sleeves,start.sleeves,'crate positions after complete ring')
      assert.ok(start.clearance!==null && start.clearance>=24,'back edge clearance '+start.clearance)
      return {records:records.map(r=>r.slug),start,end,steps}
    }))
  }
  for(const count of [8,12]) for(const fan of ['a','b','c']) {
    const id='fan-'+count+'-'+fan
    await runCase(id,{count,fan},picture=>visit({count,params:{shot:'CRATE',fan,rm:1,weather:'clear'}},async page=>{
      await page.waitForFunction(()=>window.__feedScene?.ready && !window.__feedScene.scene.busy(),null,{timeout:90000})
      await picture(id,page)
      const state=await crateState(page)
      assert.equal(state.count,count)
      return state
    }))
  }
  for(const cover of ['generated','image']) {
    const id='sleeve-'+cover
    await runCase(id,{count:7,position:'last',cover},picture=>visit({cover,params:{visitor:1},reduced:false},async(page,records)=>{
      await settled(page,'MAIN')
      const anchor=await point(page,['crate'])
      await page.mouse.click(anchor.x,anchor.y)
      await settled(page,'CRATE')
      await advance(page,'ArrowLeft',6)
      await page.keyboard.press('Enter')
      const played=await assertSleeve(page,records[6],6)
      await picture(id+'-1',page)
      await page.keyboard.press('3')
      await page.waitForFunction(()=>history.state?.nd?.state?.band===2)
      const insert=page.locator('[data-sleeve-insert][data-home="true"]')
      const work=insert.locator('[role="tabpanel"][data-track="2"]:not([hidden])')
      await work.locator('[data-own="default"] figcaption').waitFor()
      // The incoming panel mounts underneath the outgoing leaves. Record the
      // visitor's settled page only after turnInsertBody removes every layer.
      await insert.locator('.insert-turning, .insert-leaf, .insert-leaf-base, .insert-leaf-shadow').first().waitFor({state:'detached'})
      const visibleWork=await work.evaluate(panel=>{
        const caption=panel.querySelector('[data-fact$=".contributions.0"]')
        const rows=[...panel.querySelectorAll('[data-fact*=".contributions."]')]
        const frame=panel.getBoundingClientRect(),text=caption.getBoundingClientRect()
        const second=rows[1].getBoundingClientRect()
        return {textGap:second.top-text.bottom,contributions:rows.map(row=>row.textContent),firstFullyVisible:text.top>=frame.top-1 && text.bottom<=frame.bottom+1,
          selected:panel.closest('article').querySelector('[role="tab"][aria-selected="true"]').getAttribute('aria-controls'),panel:panel.id}
      })
      assert.deepEqual(visibleWork.contributions,records[6].contributions)
      assert.ok(visibleWork.firstFullyVisible && visibleWork.selected===visibleWork.panel)
      assert.ok(visibleWork.textGap>=-1 && visibleWork.textGap<=24,'Work text gap '+visibleWork.textGap)
      await picture(id+'-3',page)
      await picture(id+'-3-detail',insert)
      await page.locator('[data-bar-band="desk"]').first().click()
      await settled(page,'MAIN')
      assert.equal(new URL(page.url()).pathname,'/v4-scene')
      return {inputs:['click crate','ArrowLeft','Enter','3','desk'],played,visibleWork}
    }))
  }
  for(const count of [7,8,9,12]) {
    const id='select-and-deal-'+count
    await runCase(id,{count},picture=>visit({count,reduced:false,params:{visitor:1}},async(page,records)=>{
      const selected=[]
      await settled(page,'MAIN')
      for(const index of [0,Math.floor(count/2),count-1]) {
        if(index<9) await page.keyboard.press(String(index+1))
        else {
          const anchor=await point(page,['crate'])
          await page.mouse.click(anchor.x,anchor.y)
          await settled(page,'CRATE')
          let raised=await page.evaluate(()=>history.state.nd.state.raised)
          while(raised!==index) {raised=(raised+1)%count;await advance(page,'ArrowRight',raised)}
          await page.keyboard.press('Enter')
        }
        selected.push(await assertSleeve(page,records[index],index))
        if(index!==count-1) {
          await page.locator('[data-bar-band="desk"]').first().click()
          await settled(page,'MAIN')
        }
      }
      await page.evaluate(()=>{
        sessionStorage.removeItem('a13-deal')
        addEventListener('needle-drop:scene',e=>{
          if(e.detail.type==='deal' && e.detail.phase==='landed') {
            const targets=[...document.querySelectorAll('[data-list-probe] [data-cover-art]')].map(el=>{
              const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]
            })
            sessionStorage.setItem('a13-deal',JSON.stringify({errors:window.__nd.scene.info().deal,targets}))
          }
        })
      })
      await page.keyboard.press('p')
      await page.waitForFunction(n=>document.querySelectorAll('.notes-listing .notes-record-row').length===n && !document.querySelector('[data-nd-stage]'),count)
      const listing=await page.evaluate(()=>({
        route:location.pathname,landed:JSON.parse(sessionStorage.getItem('a13-deal')),boxes:[...document.querySelectorAll('.notes-listing [data-cover-art]')].map(el=>{
          const r=el.getBoundingClientRect()
          return {slug:el.dataset.cover,box:[r.left,r.top,r.right,r.bottom],inside:r.x>=0 && r.y>=0 && r.right<=innerWidth && r.bottom<=innerHeight}
        })
      }))
      await picture(id+'-landing',page,{fullPage:true})
      assert.equal(listing.route,'/v4-scene')
      assert.deepEqual(listing.boxes.map(b=>b.slug),records.map(r=>r.slug))
      const destinations=count<=9?listing.boxes.slice(0,6):listing.boxes
      if(destinations.every(b=>b.inside)){
        assert.equal(listing.landed?.errors.length,destinations.length,'missing landed scene measurements')
        assert.ok(listing.landed.errors.every(v=>v<=1),JSON.stringify(listing.landed.errors))
        assert.ok(listing.landed.targets.length>=destinations.length)
        destinations.forEach((entry,i)=>assert.ok(entry.box.every((v,k)=>Math.abs(v-listing.landed.targets[i][k])<=1),'visible box differs from deal target '+entry.slug))
      } else assert.equal(listing.landed,null,'offscreen deal')
      const back=page.locator('.notes-record-row').last()
      await back.click()
      await page.waitForFunction(slug=>location.pathname==='/v4-scene' &&
        (document.querySelector('[data-project]')?.dataset.project===slug ||
         document.querySelector('[data-nd-stage]')?.dataset.shot==='SLEEVE' && new URL(location.href).searchParams.get('record')===slug),records.at(-1).slug)
      return {selected,listing,returnURL:page.url()}
    }))
  }
}
module.exports={runFlows}

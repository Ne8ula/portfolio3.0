const { sharp } = require('../lib.cjs')

// Colour oracles from the approved theme tokens. Mid is row on dark DOM paper
// and topShade in the dark scene. Compare their semantic roles across painters.
const themes = {
  dark: {ink:0x040807, sheet:0xcfcbb8, jade:0x58d9a0, dom:0x435a4d, scene:0x1b2a24},
  light: {ink:0x13251e, sheet:0xfaf7ee, jade:0x0e9f6e, dom:0x9db6a5, scene:0x9db6a5},
}
const bounds = () => ({left:Infinity,top:Infinity,right:-1,bottom:-1})
function include(box,x,y) {
  box.left=Math.min(box.left,x)
  box.right=Math.max(box.right,x)
  box.top=Math.min(box.top,y)
  box.bottom=Math.max(box.bottom,y)
}

async function inspect(png,painter,size,cover,theme,failures) {
  const {data,info}=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  if (info.width!==size || info.height!==size || info.channels!==4) throw Error(painter+' has unexpected dimensions: '+JSON.stringify(info))
  const {ink,sheet,jade}=themes[theme]
  const mid=themes[theme][painter]
  const allowed=new Map([[ink,'ink'],[mid,'mid'],[sheet,'sheet'],[jade,'jade']])
  const at=(x,y)=>{
    const p=(y*size+x)*4
    return data[p]*65536+data[p+1]*256+data[p+2]
  }
  const check=(condition,reason)=>{ if(!condition) failures.push(painter+' '+reason) }
  const start=Math.round(size*.56)
  const bodyTop=Math.round(size*.14)
  const jadeRows=[]
  for(let y=start-1;y<=start+4;y++){
    let row=true
    for(let x=0;x<size && row;x++) row=at(x,y)===jade
    if(row) jadeRows.push(y)
  }
  const thickness=jadeRows.length
  check(jadeRows[0]===start,'jade divider starts at '+jadeRows[0]+', expected '+start)
  check(size<160?thickness===3:thickness===1 || thickness===2,'jade divider thickness '+thickness)
  check(jadeRows.every((y,i)=>y===start+i),'jade divider is discontinuous')
  const title=bounds(), field=bounds()
  const counts={ink:0,mid:0,sheet:0,jade:0}, fieldCounts={ink:0,mid:0,sheet:0,jade:0}
  let offPalette=0, transparent=0, leftFieldMarks=0, headMarks=0, strayTitleInks=0
  const firstFieldRow=start+thickness
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const tone=allowed.get(at(x,y))
    if(data[(y*size+x)*4+3]!==255) transparent++
    if(!tone) {offPalette++; continue}
    counts[tone]++
    if(y<bodyTop && tone!=='ink') headMarks++
    if(y>=bodyTop && y<start && tone!=='ink') {
      include(title,x,y)
      if(tone!=='sheet') strayTitleInks++
    }
    if(y>=firstFieldRow){
      fieldCounts[tone]++
      if(tone!=='ink') {
        include(field,x,y)
        if((x+.5)/size<.56) leftFieldMarks++
      }
    }
  }
  check(transparent===0,transparent+' translucent pixels on the full cover')
  check(offPalette===0,offPalette+' pixels outside the four inks')
  check(painter==='dom'?headMarks===0:headMarks>0,'shared spine treatment differs from its painter contract')
  check(strayTitleInks===0,'title must print in sheet on the ink ground')
  check(title.right>=0,'title is missing above the divider')
  const inset=size<160?.06:.035
  check(title.left>=Math.floor(size*(inset-.01)) && title.right<=Math.ceil(size*(1-inset+.01)),'title escapes its horizontal measure')
  check(title.top>=Math.floor(.18*size) && title.bottom<Math.ceil(.55*size),'title escapes its vertical field')
  check(field.right>=0 && fieldCounts.jade===0,'record or image is missing or divider ink enters the picture')
  const radialSamples={}
  if(cover==='generated') {
    check(leftFieldMarks===0,leftFieldMarks+' marked pixels left of the generated record')
    for(const [radius,expected] of [[.12,'mid'],[.23,'sheet'],[.295,size<160?'sheet':'mid'],[.33,'sheet'],[.375,size<160?'sheet':'mid'],[.41,'sheet'],[.48,'ink']]){
      const actual=allowed.get(at(Math.floor((1-radius)*size),size-1))
      radialSamples[radius]=actual
      check(actual===expected,'record at radius '+radius+' printed '+actual+'; expected '+expected)
    }
  } else {
    check(leftFieldMarks>0,'image did not occupy the left side of the field')
    check(fieldCounts.ink>0 && fieldCounts.sheet>0,'picture fails to resolve both extremes of its palette')
  }
  const fieldArea=size*(size-firstFieldRow)
  return {paletteCounts:counts,offPalette,transparent,title,field,fieldCounts,leftFieldMarks,headMarks,strayTitleInks,jadeRows,radialSamples,
    largestFieldToneShare:Math.max(...Object.values(fieldCounts))/fieldArea}
}

async function compareDefault({dom,scene,size,cover,theme}) {
  if(!themes[theme] || !['generated','image'].includes(cover) || ![96,1024].includes(size)) throw Error('Invalid default-cover proof inputs')
  const failures=[]
  const result={size,cover,theme,
    dom:await inspect(dom,'dom',size,cover,theme,failures),
    scene:await inspect(scene,'scene',size,cover,theme,failures),
    failures}
  for(const box of ['title','field']) for(const side of ['left','top','right','bottom']) {
    const delta=Math.abs(result.dom[box][side]-result.scene[box][side])
    if(delta>size*.01) failures.push(box+' '+side+' differs by '+delta+' px (limit '+size*.01+')')
  }
  if(result.dom.jadeRows.join()!==result.scene.jadeRows.join()) failures.push('Divider rows differ between painters')
  if(failures.length) {
    const error=new Error(failures.join(' | '))
    error.diagnostics=result
    throw error
  }
  return result
}
module.exports={compareDefault}

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const evidence = path.resolve(__dirname,'../../captures/a13')
const { createHash } = require('node:crypto')
const { sharp } = require('../../capture-v4/lib.cjs')

async function main() {
  const [a,b] = process.argv.slice(2)
  for (const name of [a,b]) assert.match(name || '', /^[a-z0-9][a-z0-9-]*$/i)
  const load = name => JSON.parse(fs.readFileSync(path.join(evidence,name,'six.json')))
  const before = load(a), after = load(b)
  for (const run of [before,after]) assert.ok(run.complete)
  for (const key of ['viewport','renderer','browser','clock','reducedMotion','dpr','protectedFiles'])
    assert.deepEqual(before[key],after[key],key)
  assert.deepEqual(Object.keys(before.images).sort(),Object.keys(after.images).sort())
  const rows = []
  for (const [id,first] of Object.entries(before.images)) {
    const second = after.images[id]
    const buffers = [[a,first],[b,second]].map(([name,entry])=>{
      const bytes=fs.readFileSync(path.join(evidence,name,entry.path))
      assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256)
      return bytes
    })
    const limit = first.shot ? 2 : 0
    let changedPixels=0, overLimit=0, maxChannelDelta=0
    if (!buffers[0].equals(buffers[1])) {
      const [one,two]=await Promise.all(buffers.map(bytes=>sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})))
      assert.deepEqual(one.info,two.info)
      for(let i=0;i<one.data.length;i+=4){
        let delta=0
        for(let c=0;c<4;c++) delta=Math.max(delta,Math.abs(one.data[i+c]-two.data[i+c]))
        if(delta) changedPixels++
        if(delta>limit) overLimit++
        maxChannelDelta=Math.max(maxChannelDelta,delta)
      }
    }
    rows.push({id,before:a+'/'+first.path,after:b+'/'+second.path,changedPixels,maxChannelDelta,limit,overLimit})
  }
  const failed=rows.filter(row=>row.overLimit)
  const output={before:before.checkout,after:after.checkout,compared:rows.length,failed:failed.map(row=>row.id),rows}
  fs.writeFileSync(path.join(evidence,b,'vs-'+a+'.json'),JSON.stringify(output,null,2)+'\n')
  console.log(JSON.stringify({compared:rows.length,failed:failed.map(({id,changedPixels,maxChannelDelta})=>({id,changedPixels,maxChannelDelta}))},null,2))
  if(failed.length) process.exitCode=1
}
main().catch(e=>{console.error(e);process.exitCode=1})

// Build from the current product and exercise the public routes on that build's own server.
const assert = require('node:assert/strict')
const {execFileSync,spawn} = require('node:child_process')
const fs = require('node:fs')
const net = require('node:net')
const path = require('node:path')
const {once} = require('node:events')
const {setTimeout:delay} = require('node:timers/promises')
const {root} = require('../lib.cjs')
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim()
const revision=git('rev-parse','HEAD')
const out=path.resolve(__dirname,'../../captures/a13','production-'+revision.slice(0,12))
const env={...process.env,NEXT_PUBLIC_SITE_URL:'https://www.alexxiong.me'}
const next=require.resolve('next/dist/bin/next')
async function run(){
  const check=()=>{
    assert.equal(git('rev-parse','HEAD'),revision)
    assert.equal(git('status','--porcelain','--','app','components','lib','public','content','tests/unit'),'')
  }
  check()
  fs.mkdirSync(out,{recursive:true})
  const buildLog=fs.openSync(path.join(out,'build.log'),'w')
  try {
    execFileSync(process.execPath,[next,'build'],{cwd:root,env,stdio:['ignore',buildLog,buildLog]})
  } finally {fs.closeSync(buildLog)}
  check()
  const buildId=fs.readFileSync(path.join(root,'.next','BUILD_ID'),'utf8').trim()
  const probe=net.createServer()
  probe.listen(0,'127.0.0.1')
  await once(probe,'listening')
  const port=probe.address().port
  await new Promise(resolve=>probe.close(resolve))
  const origin='http://127.0.0.1:'+port
  const serverLog=fs.openSync(path.join(out,'server.log'),'w')
  const server=spawn(process.execPath,[next,'start','--hostname','127.0.0.1','--port',String(port)],{cwd:root,env,windowsHide:true,stdio:['ignore',serverLog,serverLog]})
  const ended=once(server,'exit')
  try {
    let ready=false
    for(let i=0;i<100 && server.exitCode===null;i++){
      try {ready=(await fetch(origin+'/portfolio.json',{signal:AbortSignal.timeout(2000)})).ok}catch{}
      if(ready)break
      await delay(200)
    }
    assert.ok(ready,'production start failed; inspect server.log')
    const raw=execFileSync(process.execPath,[path.resolve(__dirname,'../catalogue-public.cjs'),origin],{cwd:root,env,encoding:'utf8'})
    const proof=JSON.parse(raw)
    assert.equal(proof.checkout,revision)
    check()
    fs.writeFileSync(path.join(out,'public.json'),JSON.stringify({...proof,buildId,configuredSite:env.NEXT_PUBLIC_SITE_URL},null,2)+'\n')
    console.log(out,buildId,proof.json.length+' public projects')
  } finally {
    if(server.exitCode===null)server.kill()
    await ended
    fs.closeSync(serverLog)
  }
}
run().catch(e=>{console.error(e.message);process.exitCode=1})

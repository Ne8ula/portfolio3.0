// Run the pre-A13, six-record visitor smoke on the same development server.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { launch, root } = require('../lib.cjs')
const smoke = require('../../captures/r36-stage/smoke.cjs')

async function main() {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  const revision = git('rev-parse', 'HEAD')
  const check = () => {
    assert.equal(git('rev-parse', 'HEAD'), revision)
    assert.equal(git('status', '--porcelain', '--', 'app', 'components', 'lib', 'public', 'content', 'tests/unit'), '')
  }
  check()
  const evidence = path.resolve(__dirname, '../../captures/a13')
  const lock = path.resolve(evidence, '../.gpu-lock')
  fs.mkdirSync(lock)
  let browser
  try {
    const out = fs.mkdtempSync(path.join(evidence, 'smoke-' + revision.slice(0, 12) + '-'))
    const run = { base: 'http://localhost:3000', out, errors: [] }
    browser = await launch()
    await smoke(run, browser)
    check()
    const lines = fs.readFileSync(path.join(out, 'smoke.txt'), 'utf8').trim().split(/\r?\n/)
    assert.equal(lines.length, 10)
    assert.ok(lines.every(line => line.startsWith('PASS ')))
    assert.deepEqual(run.errors, [])
    fs.writeFileSync(path.join(out, 'revision.json'), JSON.stringify({ revision, checks: lines }, null, 2) + '\n')
    console.log(out)
  } finally {
    try { await browser?.close() } finally { fs.rmdirSync(lock) }
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })

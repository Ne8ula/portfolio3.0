import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { expect, it } from 'vitest'

it('lists round contact and review groups without creating a capture or opening a browser', () => {
  const name = `manifest-list-only-${process.pid}`
  const out = path.join(process.cwd(), 'docs/redesign-v4/captures', name)
  expect(existsSync(out)).toBe(false)
  const list = execFileSync(process.execPath, ['docs/redesign-v4/capture-v4.cjs', name, '--list'], { encoding: 'utf8' })
  expect(existsSync(out)).toBe(false)
  for (const group of ['CONTACT 32', 'SEQ-contact 71', 'SEQ-cart 16', 'CART-checks 1', 'SEQ-tea', 'SEQ-projects', 'EX-views 1', 'EX-inert 1', 'EX-ask', 'SEQ-part', 'SEQ-deal 1']) expect(list).toContain(`GROUP ${group}`)
  for (const theme of ['dark', 'light']) {
    for (const size of ['V16', 'V21', 'V32', '1366x768']) expect(list).toContain(`CONTACT-${size}-${theme}`)
    expect(list).toContain(`SEQ-contact-2016-${theme}-320`)
    expect(list).toContain(`E11-3-ready-V16-${theme}-320`)
  }
  expect(list).toContain('EX-rain-main-V16-dark-320')
  expect(list).not.toContain('  EX-tea-timing')
})

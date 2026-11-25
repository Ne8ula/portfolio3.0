import { readFileSync } from 'node:fs'
import path from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'

const source = readFileSync(path.join(process.cwd(), 'docs/redesign-v4/capture-v4.cjs'), 'utf8')

describe('explicit cap-only runs leave SPEED to its own run', () => {
  for (const speed of ['pass', 'fail', 'missing']) for (const caps of [true, false]) {
    it(`keeps caps ${caps ? 'PASS' : 'FAIL'} when SPEED is ${speed}`, async () => {
      const order: string[] = [], errors: string[] = [], files = new Map<string, string>()
      const proc = { argv: ['node', 'capture-v4.cjs', 'gate', '--only=GATE'], exitCode: 0 }
      const run = { out: 'evidence', items: new Map(), gate: { pass: caps, lines: ['caps only'] }, speed: undefined as unknown }
      const noop = () => {}
      const helpers: Record<string, unknown> = {
        lib: { THEMES: [], createRun: () => run, need: noop, launch: async () => ({ close: async () => { order.push('closed') } }), line: String },
        facts: { selfCheck: noop, readFacts: () => ({ slugs: [] }) },
        stage: { askIds: () => [], lightIds: [], seqIds: () => [], seqAliases: {}, weatherIds: [], awningIds: [] },
        docs: {}, lamp: { selfCheck: noop },
        sheets: { selfCheck: noop, t17Id: noop, l4Ids: () => [], writeIndex: noop },
        'interaction-extras': { selfCheck: noop, groups: [], ids: () => [] },
        amendments: { selfCheck: noop, ids: () => [], register: noop },
        cartridge: { selfCheck: noop, register: noop, groups: ['CONTACT', 'SEQ-contact', 'SEQ-cart-press', 'CART-checks'] },
        gate: { capture: async () => { order.push('caps') } },
        speed: { capture: async () => {
          order.push('speed')
          if (speed === 'missing') throw new Error('measure unavailable')
          run.speed = { pass: speed === 'pass', lines: [speed === 'pass' ? 'PASS SPEED' : 'FAIL SPEED'] }
        } },
      }
      await runInNewContext(source, {
        require: (id: string) => /^(node:)?path$/.test(id) ? path : /^(node:)?fs$/.test(id) ? {
          writeFileSync: (name: string, value: string) => files.set(name, value), readFileSync: () => '',
        } : helpers[path.basename(id, '.cjs')],
        URL, process: proc, console: { log: noop, error: (error: unknown) => errors.push(String(error)) },
      })
      expect(errors).toEqual([])
      expect(proc.exitCode).toBe(caps ? 0 : 5)
      expect(run.gate).toEqual({ pass: caps, lines: ['caps only'] })
      expect(order).toEqual(['caps', 'closed'])
      expect(run.speed).toBeUndefined()
      expect(files.get(path.join('evidence', 'INDEX.md'))).not.toContain('## SPEED (owner requirement; not a rubric cap)')
    })
  }
})

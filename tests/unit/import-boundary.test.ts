import { fileURLToPath } from 'node:url'

import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const eslint = new ESLint({
  overrideConfigFile: fileURLToPath(
    new URL('../../eslint.config.mjs', import.meta.url),
  ),
})

async function restrictedMessages(
  source: string,
  filePath: string,
): Promise<readonly string[]> {
  const [result] = await eslint.lintText(source, { filePath })
  return (result?.messages ?? [])
    .filter((message) => message.ruleId === 'no-restricted-imports')
    .map((message) => message.message)
}

describe('server import boundary', () => {
  it('rejects three.js imports under app/**', async () => {
    const messages = await restrictedMessages(
      "import * as THREE from 'three'",
      'app/projects/import-probe.ts',
    )

    expect(messages).toHaveLength(1)
  })
})

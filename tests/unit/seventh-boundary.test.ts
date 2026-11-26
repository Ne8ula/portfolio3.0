import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { expect, it } from 'vitest'
import ts from 'typescript'
import { PROJECTS } from '@/lib/projects/catalog'
import { fixtureSlug } from './fixtures/seventh-project'

function files(dir: string): string[] {
  return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
    const file = dir + '/' + entry.name
    return entry.isDirectory() ? files(file) : [file]
  })
}

it('keeps fixture data and injected catalogues out of public routes and assets', () => {
  const violations: string[] = []
  for (const file of ['app','components','lib','public'].flatMap(files)) {
    if (!/\.(?:tsx?|jsx?|[cm]js|json|html|svg|css|xml|txt)$/i.test(file)) continue
    const source = readFileSync(file,'utf8')
    if (source.includes(fixtureSlug)) violations.push(file+' contains fixture data')
    const harness = file.startsWith('app/v4-scene/') || file === 'components/feed/scene/scene-harness.tsx'
    if (source.includes('__ndCatalogue') && !harness) violations.push(file+' accesses the harness global')
    if (!/\.[jt]sx?$/.test(file)) continue
    for (const item of ts.preProcessFile(source).importedFiles) {
      const specifier = item.fileName
      const resolved = specifier.startsWith('@/') ? specifier.slice(2) : path.posix.normalize(path.posix.join(path.posix.dirname(file),specifier))
      if (resolved.startsWith('tests/') || /^tests\//.test(specifier)) violations.push(file+' imports '+specifier)
    }
  }
  expect(violations).toEqual([])
})

it('has no fixed six-record key range, layout columns, sleeve count, or six-slug catalogue in the visitor sources', () => {
  const violations: string[] = []
  for (const file of ['app','components','lib/site'].flatMap(files)) {
    if (!/\.(?:tsx?|css)$/.test(file)) continue
    const source = readFileSync(file,'utf8')
    if (/\[1-6\]|\bcount:\s*6\b|repeat\(\s*6\s*,/.test(source)) violations.push(file)
    if (file.endsWith('.css')) continue
    const tree = ts.createSourceFile(file,source,ts.ScriptTarget.Latest,false,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS)
    function check(node: ts.Node) {
      if (ts.isArrayLiteralExpression(node) && node.elements.length === PROJECTS.length) {
        const strings = new Set(node.elements.filter(ts.isStringLiteral).map(element=>element.text))
        if (PROJECTS.every(project=>strings.has(project.slug))) violations.push(file+' duplicates the public catalogue')
      }
      ts.forEachChild(node,check)
    }
    check(tree)
  }
  expect(violations).toEqual([])
})

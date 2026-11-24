import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ContactCard } from '@/components/notes/contact-card'
import { ContactLinks } from '@/components/notes/chrome'
import { PROFILE } from '@/lib/portfolio/profile'

/** Freeze the existing contact rows before replacing the card. Never refresh. */
function facts(html: string) {
  return [...html.matchAll(/<([a-z][\w-]*)\b[^>]*data-fact="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)].map(([, , key, text]) => `${key}=${text.replace(/<[^>]+>/g, '')}`).sort()
}

describe('b5 contact cartridge', () => {
  it('places each unmodified profile string on one named scene face', () => {
    const html = renderToStaticMarkup(createElement(ContactCard))
    expect(facts(html)).toEqual([
      `profile.name=${PROFILE.name}`, `profile.chineseName=${PROFILE.chineseName}`, `profile.email=${PROFILE.email}`,
      ...PROFILE.links.map((link, i) => `profile.links.${i}.label=${link.label}`),
    ].sort())
    expect(html).toContain(`${PROFILE.email?.split('@')[0]}<wbr/>@${PROFILE.email?.split('@')[1]}`)
    for (const href of [...PROFILE.links.map(link => link.href), PROFILE.resumeUrl]) expect(html).toContain(`href="${href}"`)
    expect([...html.matchAll(/data-cart-face="([^"]+)"/g)].map(match => match[1])).toEqual(['cartLabel', 'cartKey1', 'cartKey2', 'cartKey3', 'cartKey4', 'cartKey5', 'cartSlider', 'cartEject'])
  })
  it('retains the pre-cartridge contact row strings', () => {
    expect(facts(renderToStaticMarkup(createElement(ContactLinks, { insert: true })))).toMatchSnapshot()
  })
  it('uses the same frozen facts in five matching keys and a separate eject switch', () => {
    const old = renderToStaticMarkup(createElement(ContactLinks, { insert: true }))
    const html = renderToStaticMarkup(createElement(ContactCard))
    expect(facts(html).filter(value => !/^profile\.(name|chineseName)=/.test(value))).toEqual(facts(old))
    expect([...html.matchAll(/data-control="(\d)"/g)].map(match => match[1])).toEqual(['1', '2', '3', '4', '5'])
    expect([...html.matchAll(/data-form="([^"]+)"/g)].map(match => match[1])).toEqual(['key', 'key', 'key', 'key', 'key', 'eject-switch'])
    expect(html).toContain('data-eject="true"')
    expect(html).toContain('role="dialog"')
    expect(html).toContain('RÉSUMÉ · PDF')
    expect(html).not.toMatch(/<img|<canvas|url\(/)
  })
})

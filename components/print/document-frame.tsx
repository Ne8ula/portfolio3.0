import type { ReactNode } from 'react'
import { Bail, type BailProps } from './bail'
import { Sheet } from './sheet'
import { Tabs } from './tabs'
import { RouteReveal } from './route-reveal'

export function DocumentFrame({ children, place, current = null, wide = false, returnTo = '/' }: {
  children: ReactNode; place: string; current?: string | null; wide?: boolean; returnTo?: BailProps['returnTo']
}) {
  return <>
    <Bail place={place} returnTo={returnTo} />
    <main id="main" className="document-frame">
      <Sheet wide={wide}>
        <div className="sheet-tabs-rail"><Tabs current={current} /></div>
        {children}
        <RouteReveal />
      </Sheet>
    </main>
  </>
}

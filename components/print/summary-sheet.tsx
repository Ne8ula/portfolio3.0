import type { CSSProperties } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import plate from '@/public/v4/plate-desk.json'
import { Bail } from './bail'
import { Sheet, Cut, FormPerf } from './sheet'
import { Tabs } from './tabs'
import { ListingTable } from './listing-table'
import { ContactLinks } from './contact-links'
import { RouteReveal } from './route-reveal'

export function SummarySheet({ offline = false }: { offline?: boolean }) {
  const plateStyle = Object.fromEntries(Object.entries(plate).flatMap(([width, value]) => [
    [`--plate-h-${width}`, `${value.h}px`], [`--paper-left-${width}`, `${value.paper[0]}px`],
    [`--paper-right-${width}`, `${value.paper[1]}px`], [`--carriage-x-${width}`, `${value.carriage[0]}px`], [`--carriage-y-${width}`, `${value.carriage[1]}px`],
  ])) as CSSProperties
  return <>
    <Bail place={offline ? 'Summary sheet — 3D view offline' : 'Summary sheet'} returnTo={offline ? undefined : { href: '/', label: 'Open the desk' }} />
    <main className="document-frame summary-frame" id="main" style={plateStyle}>
      <figure className="summary-plate-wrap">
        <picture className="summary-plate">
          <source media="(max-width: 559px)" srcSet="/v4/plate-desk-400.png 1x, /v4/plate-desk-800.png 2x" />
          <source media="(min-width: 2540px) and (min-height: 1340px)" srcSet="/v4/plate-desk-1067.png 1x, /v4/plate-desk-2134.png 2x" />
          <source media="(min-width: 1900px) and (min-height: 1000px)" srcSet="/v4/plate-desk-800.png 1x, /v4/plate-desk-1600.png 2x" />
          <img src="/v4/plate-desk-480.png" srcSet="/v4/plate-desk-480.png 1x, /v4/plate-desk-960.png 2x" width="480" height={plate['480'].h} alt="The record desk: crate, turntable and jade lamp, with a blank sheet falling from its print bridge." />
        </picture>
        <span className="plate-foot" aria-hidden="true" />
        <span className="plate-feed-line" aria-hidden="true" />
        <figcaption className="stub stub-plain label">Plate — the desk</figcaption>
      </figure>
      <Sheet>
        <div className="sheet-tabs-rail"><Tabs current="" /></div>
        <section className="summary-head">
          <FormPerf label="00 Summary" />
          <div className="sheet-inset summary-profile summary-name-slip">
            <h1 className="display">{PROFILE.name}</h1>
            <p className="label summary-role">{PROFILE.targetRole}</p>
          </div>
          <Cut />
          <div className="sheet-inset summary-lead-slip"><p className="lead">{PROFILE.summary}</p></div>
          <Cut />
          <div className="sheet-inset summary-contact-slip">
            <p className="data summary-capabilities">{PROFILE.capabilities.join(' · ')}</p>
            <ContactLinks />
            <p className="label summary-cue">Scroll for the six sheets</p>
          </div>
        </section>
        <ListingTable summary />
        <FormPerf label="End of sheet" />
        <RouteReveal />
      </Sheet>
    </main>
  </>
}

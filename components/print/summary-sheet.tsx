import { PROFILE } from '@/lib/portfolio/profile'
import { Bail } from './bail'
import { Sheet, FormPerf, Keyline } from './sheet'
import { Tabs } from './tabs'
import { ListingTable } from './listing-table'
import { ContactLinks } from './contact-links'
import { RouteReveal } from './route-reveal'

export function SummarySheet({ offline = false }: { offline?: boolean }) {
  return <>
    <Bail place={offline ? 'Summary sheet — 3D view offline' : 'Summary sheet'} returnTo={offline ? undefined : { href: '/', label: 'Open the desk' }} />
    <main className="document-frame summary-frame" id="main">
      <Sheet wide>
        <div className="sheet-tabs-rail"><Tabs current="" /></div>
        <section className="summary-head">
          <FormPerf label="00 Summary" />
          <div className="sheet-inset summary-head-grid">
            <div className="summary-profile">
              <h1 className="display">{PROFILE.name}</h1>
              <p className="label summary-role">{PROFILE.targetRole}</p>
              <p className="lead">{PROFILE.summary}</p>
              <p className="data summary-capabilities">{PROFILE.capabilities.join(' · ')}</p>
              <ContactLinks />
            </div>
            <figure className="summary-plate-wrap">
              <Keyline className="summary-plate"><img src="/v4/plate-desk-400.png" srcSet="/v4/plate-desk-400.png 1x, /v4/plate-desk-800.png 2x" width="400" height="296" alt="The record desk, crate, turntable and jade lamp, with its printed sheet falling to the floor." /></Keyline>
              <figcaption className="label">Plate — the desk</figcaption>
            </figure>
          </div>
          <p className="label sheet-inset summary-cue">Scroll for the six sheets</p>
        </section>
        <FormPerf label="01 Projects" />
        <ListingTable summary />
        <FormPerf label="End of sheet" />
        <RouteReveal />
      </Sheet>
    </main>
  </>
}

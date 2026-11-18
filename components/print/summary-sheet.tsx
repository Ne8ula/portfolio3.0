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
        <div className="sheet-tabs-rail"><Tabs current={null} /></div>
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
            <div className="summary-plate-wrap">
              <Keyline className="summary-plate-placeholder"><span className="label">Plate — the desk</span></Keyline>
            </div>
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

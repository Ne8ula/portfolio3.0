import { DocumentFrame, FormPerf, Keyline, ListingTable, Stub } from '@/components/print'
import { PROJECTS } from '@/lib/projects/catalog'

export function StatesSpecimen() {
  return <DocumentFrame place="Print system — states" wide returnTo="/v4-print">
    <header className="sheet-inset specimen-title"><p className="label">Furniture · state specimens</p><h1 className="display">In the margins</h1></header>
    <FormPerf label="01 Focus · disabled" />
    <div className="sheet-inset state-controls">
      <section><h2 className="label">Stub · focus</h2><Stub href="/projects" data-focus-preview="">Projects</Stub></section>
      <section><h2 className="label">Stub · disabled</h2><Stub disabled>Open the sheet</Stub></section>
      <section className="state-tab"><h2 className="label">Tab · focus</h2><div className="sheet-tabs"><a href={`/projects/${PROJECTS[2]!.slug}`} className="sheet-tab label" data-focus-preview=""><span className="tab-number">03</span><span className="tab-title">{PROJECTS[2]!.title}</span><i className="tab-hinge" aria-hidden="true" /></a></div></section>
    </div>
    <FormPerf label="02 Row · focus" />
    <div className="state-row"><ListingTable summary /></div>
    <FormPerf label="03 Error · route print-in" />
    <div className="sheet-inset state-bottom">
      <section className="error-head"><h2 className="label">Unknown route</h2><p className="display">No such sheet</p><Stub href="/no-such-sheet">Open error sheet</Stub></section>
      <section><h2 className="label">Route print-in · mid-point</h2><Keyline className="state-print"><p className="display">Projects</p><p className="label">Six sheets — pick one</p><div className="route-reveal is-printing" aria-hidden="true" /></Keyline></section>
    </div>
    <FormPerf label="End of sheet" />
  </DocumentFrame>
}

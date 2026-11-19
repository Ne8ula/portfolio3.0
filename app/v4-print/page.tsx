import { PROJECTS } from '@/lib/projects/catalog'
import { Bail, Sheet, Tabs, FormPerf, Stub, Keyline, CoverPlate, ProjectForms, RunHead, SummarySheet, type RunHeadRows } from '@/components/print'
import { TabsSpecimen } from './tabs-specimen'
import { StatesSpecimen } from './states-specimen'
import './specimen.css'

export default async function PrintSpecimen({ searchParams }: { searchParams: Promise<{ covers?: string; tabs?: string; states?: string; forms?: string; bail?: string; head?: string }> }) {
  const { covers, tabs, states, forms, bail, head } = await searchParams
  if (bail === 'offline') return <SummarySheet offline />
  if (bail || head !== undefined) return <>
    <Bail place={bail === 'desk' ? 'Sheet 00 — Desk' : 'Sheet 03 / 06 — Tencent Games'} desk={bail === 'desk'} returnTo={bail === 'desk' ? undefined : '/v4-print'} />
    {head !== undefined && <RunHead project={PROJECTS[2]!} rows={Math.max(0, Math.min(4, Number(head) || 0)) as RunHeadRows} />}
    <main className="specimen-main"><Sheet className="bail-specimen-sheet">
      <header className="sheet-inset specimen-title"><h1 className="display">Ticket strip</h1><p className="label">Contact opens from the nav cell</p></header>
      <FormPerf label="01 Bail states" />
      <div className="sheet-inset specimen-stubs">
        <Stub href="?bail=desk">S0 · no identity</Stub><Stub href="?bail=place">Place · return</Stub><Stub href="/projects">Nav · current</Stub><Stub href="?bail=offline">Offline summary</Stub>
        {[0, 1, 2, 3, 4].map(rows => <Stub key={rows} href={`?head=${rows}`}>Held head · {rows} rows</Stub>)}
      </div><FormPerf label="End of sheet" />
    </Sheet></main>
  </>
  if (forms) return <>
    <Bail place="Print system — forms only" returnTo="/v4-print" />
    <main className="forms-specimen">
      {PROJECTS.filter(project => forms === '1' ? ['chuyuhong', 'nyuwelcome'].includes(project.slug) : project.slug === forms).map(project => <Sheet key={project.slug}>
        <div className="mock-lip sheet-inset">
          <p className="label">Mock lip · 240u</p>
          <p className="display">{project.title}</p>
          <p className="lead">{project.tagline}</p>
        </div>
        <ProjectForms project={project} />
      </Sheet>)}
    </main>
  </>
  if (states) return <StatesSpecimen />
  if (tabs) return <TabsSpecimen compact={tabs === 'compact'} />
  if (covers) return <>
    <Bail place="Six sheets — cover plates" returnTo="/v4-print" />
    <main className="cover-gallery">
      <h1 className="display">Six sheets</h1>
      {[72, 96, 240, 264, 288].map(size => <section key={size}>
        <h2 className="label">Poster · {size} px</h2>
        <div className="six-covers">{PROJECTS.map(project => <CoverPlate key={project.slug} slug={project.slug} size={size} fixed />)}</div>
      </section>)}
    </main>
  </>
  return <>
    <Bail place="Sheet 03 / 06 — Tencent Games" returnTo="/" />
    <main className="specimen-main">
      <Sheet wide className="specimen-chrome">
        <div className="sheet-tabs-rail"><Tabs current="tencentgames" /></div>
        <header className="sheet-inset specimen-title"><p className="label">Print system</p><h1 className="display">The sheet</h1></header>
        <FormPerf label="01 Tear-off furniture" />
        <div className="sheet-inset specimen-grid">
          <div className="specimen-stubs">
            <Stub href="/projects">Normal</Stub><Stub className="is-hover" href="/projects">Hover</Stub><Stub disabled>Disabled</Stub><Stub className="specimen-focus">Focus</Stub>
            <p className="label">Selection · cursor · cut edge</p>
          </div>
          <Keyline className="specimen-picture"><span className="label">Keyline · four corner ticks</span></Keyline>
        </div>
        <FormPerf label="02 Ink and paper" />
        <div className="sheet-inset specimen-palette">
          {['bed', 'sheet', 'row', 'rule', 'ink', 'top', 'top-shade', 'jade', 'jade-deep'].map(token => <div key={token}><span style={{ background: `var(--${token})` }} /><p className="label">{token}</p></div>)}
        </div>
        <div className="sheet-inset specimen-screens"><div className="scr-1" /><div className="scr-2" /><div className="scr-3" /><div className="specimen-scroll"><p className="label">Scroll</p><div /></div></div>
        <FormPerf label="End of sheet" />
      </Sheet>
      {(['screen', 'poster'] as const).map(mode => <section key={mode} className="specimen-covers">
        <h2 className="display">{mode}</h2>
        {[72, 96, 240, 264, 288].map(size => <div key={size} className="specimen-cover-group">
          <p className="label">{size} px</p>
          <div className={`specimen-cover-row size-${size}`}>{PROJECTS.map(project => <CoverPlate key={project.slug} slug={project.slug} size={size} fixed mode={mode} />)}</div>
        </div>)}
      </section>)}
    </main>
  </>
}

import type { Metadata } from 'next'
import { DocumentFrame, ProjectForm, FormRows, ContactLinks, FormPerf } from '@/components/print'
import { PROFILE } from '@/lib/portfolio/profile'

export const metadata: Metadata = { title: `About — ${PROFILE.name}`, description: PROFILE.summary, alternates: { canonical: '/about' } }

export default function AboutPage() {
  const about = PROFILE.about ?? [PROFILE.summary]
  return <DocumentFrame place="About sheet">
    <header className="about-head sheet-inset">
      <div className="about-masthead"><h1 className="display">About</h1><p className="label">{PROFILE.targetRole}</p></div>
      <p className="lead">{about[0]}</p>
    </header>
    <p className="project-cue label sheet-inset">Scroll to read</p>
    <ProjectForm label="01 About"><div className="about-register">{about.slice(1).map((paragraph, index) => {
      const stop = paragraph.indexOf(index === 1 ? ', ' : '. ') + 1
      return <p className="about-entry" key={paragraph}>
        <span className="about-entry-number label" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        <span className="about-opening display">{paragraph.slice(0, stop)}</span>
        <span className="about-detail">{paragraph.slice(stop)}</span>
      </p>
    })}</div></ProjectForm>
    <ProjectForm label="02 Capabilities"><div className="about-capabilities"><FormRows values={PROFILE.capabilities} numbered /></div></ProjectForm>
    <ProjectForm label="03 Contact"><div className="about-contact"><ContactLinks /></div></ProjectForm>
    <FormPerf label="End of sheet" />
  </DocumentFrame>
}

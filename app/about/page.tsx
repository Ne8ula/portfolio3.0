import type { Metadata } from 'next'
import { DocumentFrame, ProjectForm, FormRows, ContactLinks, FormPerf } from '@/components/print'
import { PROFILE } from '@/lib/portfolio/profile'

export const metadata: Metadata = { title: `About — ${PROFILE.name}`, description: PROFILE.summary, alternates: { canonical: '/about' } }

export default function AboutPage() {
  const about = PROFILE.about ?? [PROFILE.summary]
  return <DocumentFrame place="About sheet">
    <header className="about-head sheet-inset"><h1 className="display">About</h1><p className="lead">{about[0]}</p></header>
    <ProjectForm label="01 About">{about.slice(1).map(paragraph => <p key={paragraph}>{paragraph}</p>)}</ProjectForm>
    <ProjectForm label="02 Capabilities"><FormRows values={PROFILE.capabilities} numbered /></ProjectForm>
    <ProjectForm label="03 Contact"><div className="about-contact"><ContactLinks /></div><p className="label">Scroll to read</p></ProjectForm>
    <FormPerf label="End of sheet" />
  </DocumentFrame>
}

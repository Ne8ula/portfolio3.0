import type { Metadata } from 'next'
import { ContactLinks, HeaderB, NotesFrame } from '@/components/notes/chrome'
import { ListPlayer, LooseSide } from '@/components/notes/player'
import { PROFILE } from '@/lib/portfolio/profile'
import '@/components/notes/pages.css'

export const metadata: Metadata = { title: `About — ${PROFILE.name}`, description: PROFILE.summary, alternates: { canonical: '/about' } }

export default function AboutPage() {
  const about = PROFILE.about ?? [PROFILE.summary]
  return <NotesFrame current="ABOUT"><main className="notes-document notes-about">
    <aside className="notes-about-record"><LooseSide han={PROFILE.chineseName} labelFact="profile.chineseName" hanSize={16} caption={PROFILE.name} captionFact="profile.name" href="/summary" current /></aside>
    <div className="notes-about-body">
      <HeaderB />
      {about.map((paragraph, i) => <p key={paragraph} data-fact={PROFILE.about ? `profile.about.${i}` : 'profile.summary'}>{paragraph}</p>)}
      <ListPlayer han={PROFILE.chineseName} labelFact="profile.chineseName" rows={PROFILE.capabilities.map((title, i) => ({ title, fact: `profile.capabilities.${i}` }))} />
      <ContactLinks section />
    </div>
  </main></NotesFrame>
}

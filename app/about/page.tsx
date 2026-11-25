import type { Metadata } from 'next'
import { AboutSheet } from '@/components/notes/about-plates'
import { PROFILE } from '@/lib/portfolio/profile'

export const metadata: Metadata = { title: `About — ${PROFILE.name}`, description: PROFILE.summary, alternates: { canonical: '/about' } }

export default function AboutPage() {
  return <AboutSheet />
}

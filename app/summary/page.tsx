import type { Metadata } from 'next'
import { SummarySheet } from '@/components/notes/summary-sheet'
import { PROFILE } from '@/lib/portfolio/profile'

export const metadata: Metadata = { title: `Summary — ${PROFILE.name}`, description: PROFILE.summary, alternates: { canonical: '/summary' } }
export default function SummaryPage() { return <SummarySheet /> }

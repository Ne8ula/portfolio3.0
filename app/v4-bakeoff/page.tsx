import type { Metadata } from 'next'
import { Bakeoff } from '@/components/notes/bakeoff/specimen'

export const metadata: Metadata = { title: 'Furniture bake-off', robots: { index: false, follow: false } }

export default function BakeoffPage() {
  return <Bakeoff />
}

import type { Metadata } from 'next'

import { INK_DARK, INK_LIGHT } from '@/components/feed/scene/inks'
import { SpikeStage } from '@/components/feed/stage/spike-stage'

export const metadata: Metadata = { title: 'Needle Drop lettering harness', robots: { index: false } }

export default async function V4LetteringPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams
  const theme = query.theme === 'light' ? 'light' : 'dark'
  const palette = theme === 'light' ? INK_LIGHT : INK_DARK
  return <main style={{ position: 'fixed', inset: 0, overflow: 'clip', background: palette.bed }}>
    <SpikeStage scene={null} palette={palette} theme={theme} reducedMotion={query.rm === '1'} />
  </main>
}

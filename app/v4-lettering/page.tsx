import type { Metadata } from 'next'
import { Noto_Serif_SC } from 'next/font/google'

import { INK_DARK, INK_LIGHT } from '@/components/feed/scene/inks'
import { SpikeStage } from '@/components/feed/stage/spike-stage'

export const metadata: Metadata = { title: 'Needle Drop lettering harness', robots: { index: false } }
const han = Noto_Serif_SC({ weight: '900', preload: false, display: 'swap', variable: '--font-han' })

export default async function V4LetteringPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams
  const theme = query.theme === 'light' ? 'light' : 'dark'
  const palette = theme === 'light' ? INK_LIGHT : INK_DARK
  return <main className={han.variable} style={{ position: 'fixed', inset: 0, overflow: 'clip', background: palette.bed }}>
    <SpikeStage scene={null} palette={palette} theme={theme} reducedMotion={query.rm === '1'} />
  </main>
}

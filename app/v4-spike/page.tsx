// Redesign v4 treatment spike (throwaway evidence, not product code).
// /v4-spike?t=screen | line | hybrid   (t=lit shows the raw lighting buffer)

import type { Metadata } from 'next'

import { PROFILE } from '@/lib/portfolio/profile'

import { SpikeClient } from './spike-client'

export const metadata: Metadata = {
  title: 'v4 treatment spike',
  robots: { index: false },
}

const TREATMENTS = ['screen', 'line', 'hybrid', 'lit'] as const

export default async function V4SpikePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const t = (await searchParams).t
  const treatment = TREATMENTS.find((x) => x === t) ?? 'screen'
  return <SpikeClient treatment={treatment} name={PROFILE.name} role={PROFILE.targetRole} />
}

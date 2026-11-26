// Redesign v4 — throwaway harness route (Engineer A): the feed table scene alone
// on the bed, driven by docs/redesign-v4/spikes/capture-a3*.cjs.
// /v4-scene  ?lip=1  ?record=2  ?rm=1  ?debug=1  ?tape=blank (rest desk, blank paper: the plate)
// Direction 02 spike: ?look=ink (default off)  ?theme=light  ?grain=0  ?fx=0 (changes play without their marks)
import type { Metadata } from 'next'
import { Noto_Serif_SC } from 'next/font/google'

import { Suspense } from 'react'
import { CatalogueHarness } from './catalogue-harness'

export const metadata: Metadata = {
  title: 'v4 scene harness',
  robots: { index: false },
}

// Direction 02 spike §6: the Chinese face, this route only. Not preloaded: the browser fetches only the
// unicode-range slices that hold the dozen characters drawn.
const han = Noto_Serif_SC({ weight: '900', preload: false, display: 'swap', variable: '--font-han' })

export default function V4ScenePage() {
  return <Suspense><CatalogueHarness className={han.variable} /></Suspense>
}

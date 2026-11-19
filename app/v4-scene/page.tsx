// Redesign v4 — throwaway harness route (Engineer A): the feed table scene alone
// on the bed, driven by docs/redesign-v4/spikes/capture-a3*.cjs.
// /v4-scene  ?lip=1  ?record=2  ?rm=1  ?debug=1  ?tape=blank (rest desk, blank paper: the plate)
import type { Metadata } from 'next'

import { SceneHarness } from '@/components/feed/scene/scene-harness'

export const metadata: Metadata = {
  title: 'v4 scene harness',
  robots: { index: false },
}

export default function V4ScenePage() {
  return <SceneHarness />
}

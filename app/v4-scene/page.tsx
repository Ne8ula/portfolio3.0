// Redesign v4 — throwaway harness route (Engineer A, build stage 1): the feed
// table scene alone on the bed, so it can be captured before the stage exists.
// /v4-scene  ?debug=1  ?lip=1  ?yaw=28  ?pitch=40  ?strip=const
import type { Metadata } from 'next'

import { SceneHarness } from '@/components/feed/scene/scene-harness'

export const metadata: Metadata = {
  title: 'v4 scene harness',
  robots: { index: false },
}

export default function V4ScenePage() {
  return <SceneHarness />
}

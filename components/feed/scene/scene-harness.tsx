'use client'

// Redesign v4 — throwaway harness for /v4-scene: the scene alone, full viewport,
// on the bed colour. Query: ?v=2 (variant), ?lip=1 (mock DOM sheet from join J
// down), ?debug=1 (numbers), ?yaw= ?pitch= ?fov= ?fold= (camera comparisons).
import { useEffect, useRef, useState } from 'react'

import { paintPrinted } from '@/components/feed/stage/print-name'
import { paintCover, prepareCovers } from '@/components/print/covers'
import { PROFILE } from '@/lib/portfolio/profile'

import { createFeedScene } from './feed-scene'
import type { FeedSceneWithInfo } from './feed-scene'
import { HEX } from './inks'

type View = { foldY: number; left: number; right: number; text: string }

export function SceneHarness() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [view, setView] = useState<View | null>(null)
  const [flags, setFlags] = useState({ debug: false, lip: false })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const q = new URLSearchParams(window.location.search)
    const num = (k: string) => (q.has(k) ? Number(q.get(k)) : undefined)
    setFlags({ debug: q.get('debug') === '1', lip: q.get('lip') === '1' })

    const hook = window as unknown as { __feedScene?: unknown }
    let scene: FeedSceneWithInfo | null = null
    let disposed = false
    const publish = () => {
      if (!scene) return
      const info = scene.info()
      const a = scene.anchors()
      hook.__feedScene = { ready: true, info }
      setView({ foldY: a.foldY, left: a.sheetLeft, right: a.sheetRight, text: JSON.stringify({ ...info, anchors: undefined, probes: undefined }, round, 1) })
    }
    const fit = () => {
      const u = Math.min(window.innerHeight / 1080, window.innerWidth / 1500)
      // the stage's rule: a whole, even number of px, so the sheet's edges sit on device pixels
      const width = Math.round((760 * u) / 2) * 2
      scene?.resize(width, Math.floor((window.innerWidth - width) / 2))
      publish()
    }
    void prepareCovers()
      .catch(() => {})
      .then(() => {
        if (disposed) return
        scene = createFeedScene(
          canvas,
          { paintCover, onEvent: (e) => e.type === 'ready' && publish(), reducedMotion: true, printed: paintPrinted(PROFILE.name) },
          { variant: q.get('v') === '2' ? 'v2' : 'v1', yawDeg: num('yaw'), pitchDeg: num('pitch'), fovDeg: num('fov'), foldYU: num('fold') },
        )
        fit()
      })
    window.addEventListener('resize', fit)
    return () => {
      disposed = true
      window.removeEventListener('resize', fit)
      delete hook.__feedScene
      scene?.dispose()
    }
  }, [])

  return (
    <main style={{ position: 'fixed', inset: 0, background: HEX.bed, overflow: 'hidden' }}>
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
      {view && flags.lip && (
        <div style={{ position: 'absolute', left: view.left, width: view.right - view.left, top: view.foldY, bottom: 0, background: HEX.sheet }} />
      )}
      {view && flags.debug && (
        <pre style={{ position: 'absolute', left: 12, top: 12, margin: 0, font: '11px/1.35 ui-monospace, Consolas, monospace', color: HEX.ink }}>
          {view.text}
        </pre>
      )}
    </main>
  )
}

function round(_key: string, value: unknown) {
  return typeof value === 'number' ? Math.round(value * 100) / 100 : value
}

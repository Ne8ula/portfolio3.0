'use client'

// Redesign v4 — throwaway harness for /v4-scene: the scene alone, full viewport,
// on the bed colour. Query: ?debug=1 (targets overlay), ?lip=1 (mock DOM sheet
// from fold J down), ?yaw= / ?pitch= (camera comparisons), ?strip=const.
import { useEffect, useRef, useState } from 'react'

import { createFeedScene } from './feed-scene'
import { HEX } from './inks'

type View = { w: number; h: number; u: number; foldY: number; left: number; right: number; text: string }

const MARK = '#D0006F' // overlay only, never in the print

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
    const publish = () => {
      const info = scene.info()
      const a = scene.anchors()
      const w = window.innerWidth
      const h = window.innerHeight
      const u = Math.min(h / 1080, w / 1500)
      hook.__feedScene = { ready: true, info }
      setView({ w, h, u, foldY: a.foldY, left: a.sheetLeft, right: a.sheetRight, text: JSON.stringify({ ...info, anchors: undefined, probes: undefined }, round, 1) })
    }
    const scene = createFeedScene(
      canvas,
      { paintCover: () => {}, onEvent: (e) => e.type === 'ready' && publish(), reducedMotion: true },
      { yawDeg: num('yaw'), pitchDeg: num('pitch'), shiftX: num('shift'), stripTaper: q.get('strip') !== 'const' },
    )
    const fit = () => scene.resize(760 * Math.min(window.innerHeight / 1080, window.innerWidth / 1500))
    window.addEventListener('resize', fit)
    return () => {
      window.removeEventListener('resize', fit)
      delete hook.__feedScene
      scene.dispose()
    }
  }, [])

  const cx = view ? view.w / 2 : 0
  const u = view?.u ?? 1
  return (
    <main style={{ position: 'fixed', inset: 0, background: HEX.bed, overflow: 'hidden' }}>
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
      {view && flags.lip && (
        <div
          style={{
            position: 'absolute',
            boxSizing: 'border-box',
            left: view.left,
            width: view.right - view.left,
            top: view.foldY,
            bottom: 0,
            background: HEX.sheet,
            borderLeft: `1.5px solid ${HEX.ink}`,
            borderRight: `1.5px solid ${HEX.ink}`,
            borderTop: `1px solid ${HEX.rule}`,
          }}
        />
      )}
      {view && flags.debug && (
        <>
          <svg width={view.w} height={view.h} style={{ position: 'absolute', inset: 0 }} fill="none" stroke={MARK} strokeWidth={1}>
            {/* y = 396u and the 900u front-edge target */}
            <line x1={0} x2={view.w} y1={396 * u} y2={396 * u} strokeDasharray="2 6" />
            <line x1={cx - 450 * u} x2={cx + 450 * u} y1={396 * u} y2={396 * u} strokeWidth={2} />
            <path d={`M${cx - 450 * u} ${380 * u}v${32 * u}M${cx + 450 * u} ${380 * u}v${32 * u}`} />
            {/* fold J at 744u and the 760u sheet */}
            <line x1={0} x2={view.w} y1={744 * u} y2={744 * u} />
            <path d={`M${cx - 380 * u} ${720 * u}V${view.h}M${cx + 380 * u} ${720 * u}V${view.h}`} />
            {/* §2 estimates: plate box x 510-1410 at V16, top 100u, feet line 683u */}
            <rect x={cx - 450 * u} y={100 * u} width={900 * u} height={583 * u} strokeDasharray="6 6" />
          </svg>
          <pre style={{ position: 'absolute', left: 12, top: 12, margin: 0, font: '11px/1.35 ui-monospace, Consolas, monospace', color: HEX.ink }}>
            {view.text}
          </pre>
        </>
      )}
    </main>
  )
}

function round(_key: string, value: unknown) {
  return typeof value === 'number' ? Math.round(value * 100) / 100 : value
}

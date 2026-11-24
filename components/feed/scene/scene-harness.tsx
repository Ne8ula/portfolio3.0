'use client'

// Needle Drop harness: ink only, with the legacy capture bridge kept callable.
import { useEffect, useRef, useState } from 'react'

import type { SceneEvent } from '@/components/feed/contract'
import { forwardSpikeSceneEvent } from '@/components/feed/stage/disc-menu'
import { SpikeStage } from '@/components/feed/stage/spike-stage'
import { prepareCovers } from '@/components/print/covers'

import { inkSwitch } from './bakeoff'
import { jadeSwitch } from './jade'
import { createFeedScene } from './feed-scene'
import type { FeedSceneWithInfo } from './feed-scene'
import { HEX, INK_DARK, INK_LIGHT } from './inks'

type View = { foldY: number; left: number; right: number; text: string }
type Look = { theme: 'dark' | 'light'; reduced: boolean }

/** Every Chinese character the ink look draws (owner-confirmed set); the face is loaded for these before the scene is built. */
const HAN = '壹贰叁肆伍陆柒捌玖问答渝熊浩辰雨'

/** `className` carries the `--font-han` variable (app/v4-scene/page.tsx) for the ink look's Chinese characters. */
export function SceneHarness({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [view, setView] = useState<View | null>(null)
  const [flags, setFlags] = useState({ debug: false, lip: false, labels: true })
  const [look, setLook] = useState<Look | null>(null)
  const [live, setLive] = useState<FeedSceneWithInfo | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const q = new URLSearchParams(window.location.search)
    const num = (k: string) => (q.has(k) ? Number(q.get(k)) : undefined)
    const labels = q.get('labels') !== '0'
    setFlags({ debug: q.get('debug') === '1', lip: false, labels })
    const ink = true
    const theme = q.get('theme') === 'light' ? 'light' : 'dark'
    const hanFont = getComputedStyle(canvas).getPropertyValue('--font-han').trim()
    if (ink) setLook({ theme, reduced: q.get('rm') === '1' })

    const hook = window as unknown as { __feedScene?: unknown }
    const events: SceneEvent[] = []
    let scene: FeedSceneWithInfo | null = null
    let disposed = false
    const publish = () => {
      if (!scene) return
      const info = scene.info()
      const a = scene.anchors()
      setView({ foldY: a.foldY, left: a.sheetLeft, right: a.sheetRight, text: JSON.stringify({ ...info, anchors: undefined, probes: undefined, sheetU: undefined }, round, 1) })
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
      .then(() => (ink && hanFont ? document.fonts.load(`900 64px ${hanFont}`, HAN).catch(() => {}) : undefined))
      .then(() => {
        if (disposed) return
        const printed = document.createElement('canvas')
        const live = createFeedScene(
          canvas,
          {
            printed,
            look: ink ? { name: 'ink', theme, hanFont: hanFont || undefined, grain: q.get('grain') !== '0', lantern: q.get('lantern') === 'lit' ? 'lit' : 'token', ink: inkSwitch(q.get('ink')), jade: jadeSwitch(q.get('jade')) } : undefined,
            reducedMotion: q.get('rm') === '1',
            onEvent: (e) => {
              events.push(e)
              // the opening starts with the first frame: before anything else is done with `ready`
              if (e.type === 'ready' && ink && labels) scene?.arrive?.()
              if (e.type === 'ready') publish()
              if (ink && labels) forwardSpikeSceneEvent(e)
            },
          },
          { yawDeg: num('yaw'), pitchDeg: num('pitch'), fovDeg: num('fov'), foldYU: num('fold') },
        )
        scene = live
        const panel = () => {} // compatibility: no tape is constructed or painted
        const record = num('record') ?? null
        live.setState({ view: 'desk', record }, { instant: true })
        if (ink && q.has('shot')) live.setShot?.(q.get('shot') as Parameters<NonNullable<typeof live.setShot>>[0], { instant: true })
        if (ink && !labels && q.has('band')) live.setBand?.(Number(q.get('band')))
        if (ink && q.get('fx') === '0') live.fx?.(false)
        // amendment 08 §3: `frame0=1` holds MAIN at frame 0 of the opening (the `plate-arrive-*` files)
        if (ink && q.get('frame0') === '1') live.frame0?.(true)
        const weather = q.get('weather')
        if (ink && (weather === 'clear' || weather === 'rain')) live.setWeather?.(weather, { instant: true })
        // run 8: `ready` is the scene's own first frame (it waits for the print programs without holding the page): every capture script waits on it
        hook.__feedScene = { scene: live, events, panel, info: () => live.info(), get ready() { return events.some((e) => e.type === 'ready') } }
        fit()
        if (ink && labels) setLive({ ...live, arrive: () => {} })
      })
    window.addEventListener('resize', fit)
    return () => {
      disposed = true
      window.removeEventListener('resize', fit)
      delete hook.__feedScene
      setLive(null)
      scene?.dispose()
    }
  }, [])

  return (
    <main className={className} style={{ position: 'fixed', inset: 0, background: look ? (look.theme === 'light' ? INK_LIGHT : INK_DARK).bed : INK_DARK.bed, overflow: 'hidden' }}>
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
      {look && live && <SpikeStage scene={live} palette={look.theme === 'light' ? INK_LIGHT : INK_DARK} theme={look.theme} reducedMotion={look.reduced} />}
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

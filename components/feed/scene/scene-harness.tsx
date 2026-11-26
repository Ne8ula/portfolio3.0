'use client'

// Needle Drop harness: ink only, with the legacy capture bridge kept callable.
import { useEffect, useRef, useState } from 'react'

import { PROJECTS, type Project } from '@/lib/projects/catalog'
import type { SceneEvent } from '@/components/feed/contract'

import { inkSwitch } from './bakeoff'
import { prepareCovers } from './covers'
import { jadeSwitch } from './jade'
import { createFeedScene } from './feed-scene'
import type { FeedSceneWithInfo } from './feed-scene'
import { HEX, INK_DARK, INK_LIGHT } from './inks'

type View = { foldY: number; left: number; right: number; text: string }
type Look = { theme: 'dark' | 'light'; reduced: boolean }

/** Every Chinese character the ink look draws (owner-confirmed set); the face is loaded for these before the scene is built. */
const HAN = '壹贰叁肆伍陆柒捌玖问答渝熊浩辰雨'

/** `className` carries the `--font-han` variable (app/v4-scene/page.tsx) for the ink look's Chinese characters. */
export function SceneHarness({ className, catalogue = PROJECTS }: { className?: string; catalogue?: readonly Project[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [view, setView] = useState<View | null>(null)
  const [flags, setFlags] = useState({ debug: false, lip: false })
  const [look, setLook] = useState<Look | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const records = (window as Window & { __ndCatalogue?: readonly Project[] }).__ndCatalogue ?? catalogue
    const q = new URLSearchParams(window.location.search)
    const num = (k: string) => (q.has(k) ? Number(q.get(k)) : undefined)
    setFlags({ debug: q.get('debug') === '1', lip: false })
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
    void prepareCovers(records)
      .catch(() => {})
      .then(() => (ink && hanFont ? document.fonts.load(`900 64px ${hanFont}`, HAN).catch(() => {}) : undefined))
      .then(() => {
        if (disposed) return
        const printed = document.createElement('canvas')
        const live = createFeedScene(
          canvas,
          {
            printed, catalogue: records,
            look: ink ? { name: 'ink', theme, hanFont: hanFont || undefined, grain: q.get('grain') !== '0', lantern: q.get('lantern') === 'lit' ? 'lit' : 'token', ink: inkSwitch(q.get('ink')), jade: jadeSwitch(q.get('jade')) } : undefined,
            reducedMotion: q.get('rm') === '1',
            onEvent: (e) => {
              events.push(e)
              if (e.type === 'ready') publish()
            },
          },
          { yawDeg: num('yaw'), pitchDeg: num('pitch'), fovDeg: num('fov'), foldYU: num('fold'), fanVariant: q.get('fan') === 'b' ? 'b' : q.get('fan') === 'c' ? 'c' : 'a' },
        )
        scene = live
        const panel = () => {} // compatibility: no tape is constructed or painted
        const record = num('record') ?? null
        // run 24 (amendment 12 section 1): `tile=1` is the stage's opt-in `setTeaTile(true)`: the tea view on the tile's road
        if (ink && q.get('tile') === '1') live.setTeaTile?.(true)
        live.setState({ view: 'desk', record }, { instant: true })
        if (ink && q.has('shot')) live.setShot?.(q.get('shot') as Parameters<NonNullable<typeof live.setShot>>[0], { instant: true })
        if (ink && q.get('shot') === 'CRATE' && (records !== PROJECTS || q.has('front'))) {
          live.setHighlight?.(Math.max(0, Math.min(records.length - 1, Math.floor(num('front') ?? 0))))
          live.setFan?.(true)
        }
        if (ink && q.has('band')) live.setBand?.(Number(q.get('band')))
        if (ink && q.get('fx') === '0') live.fx?.(false)
        // amendment 08 §3: `frame0=1` holds MAIN at frame 0 of the opening (the `plate-arrive-*` files)
        if (ink && q.get('frame0') === '1') live.frame0?.(true)
        const weather = q.get('weather')
        if (ink && (weather === 'clear' || weather === 'rain')) live.setWeather?.(weather, { instant: true })
        // run 8: `ready` is the scene's own first frame (it waits for the print programs without holding the page): every capture script waits on it
        hook.__feedScene = { scene: live, events, panel, info: () => live.info(), get ready() { return events.some((e) => e.type === 'ready') } }
        fit()
      })
    window.addEventListener('resize', fit)
    return () => {
      disposed = true
      window.removeEventListener('resize', fit)
      delete hook.__feedScene
      scene?.dispose()
    }
  }, [catalogue])

  return (
    <main className={className} style={{ position: 'fixed', inset: 0, background: look ? (look.theme === 'light' ? INK_LIGHT : INK_DARK).bed : INK_DARK.bed, overflow: 'hidden' }}>
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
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

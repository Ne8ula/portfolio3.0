'use client'

// Redesign v4 — throwaway harness for /v4-scene: the scene alone, full viewport,
// on the bed colour, printing the stage's own head panels (stage/tape.ts).
// Query: ?record=2 (catalogue index loaded at once), ?lip=1 (mock DOM sheet from
// join J down), ?debug=1 (numbers), ?rm=1 (reduced motion), ?yaw= ?pitch= ?fov=
// ?fold= (camera comparisons), ?tape=blank (the desk at rest with blank paper: no name,
// no role, no record; for the print engineer's plate script). `window.__feedScene` exposes the scene, its info,
// the events it sent and `panel(record)` to repaint the tape, for capture scripts.
// Direction 02 spike: ?look=ink switches the scene to the ink look (default off); with it ?theme=light
// (dark is the default) and ?grain=0 (paper grain off, for the token count).
// Direction 02 motion spike (direction-02.md §3, §5), ink look: ?shot=MAIN|CRATE|DECK|T1..T5|ASK and ?band=0..4 set
// the opening shot and band; ?labels=0 hides the DOM lettering; ?fx=0 plays every change without its marks (amendment 01
// §A3: lens and parts move; what the Reach measure compares against). With the lettering on, the stage (stage/spike-stage.tsx)
// owns shot, band, track and bar and drives the scene; the scene's events are forwarded to it, not subscribed to twice.
// Round 3c (amendment 01 §A5, §A4b), ink look: ?weather=auto|clear|fog|rain (a named state starts held, cut to at once;
// auto, the default, runs the cycle) and ?head=a|b|c (only c draws the name on the wall). The harness reads both itself,
// with or without the lettering; the stage's own calls then find the scene already there.
// Round 4a (amendment 02 §B5, §B2), ink look: ?lantern=token|lit (default token: the lantern's body prints the `warm`
// token; lit: its body alone keeps #F0622E); ?head defaults to b; `__feedScene.scene.roofAt(ms)` stands the roof at a
// moment of its arrival (capture only).
import { useEffect, useRef, useState } from 'react'

import type { SceneEvent } from '@/components/feed/contract'
import { forwardSpikeSceneEvent } from '@/components/feed/stage/disc-menu'
import { brushFamily } from '@/components/feed/stage/fonts'
import { SpikeStage } from '@/components/feed/stage/spike-stage'
import { createPrinted, DEFAULT_ROWS, paintRest, ROW_U, SCALE, setCoverPainter } from '@/components/feed/stage/tape'
import { paintCover, prepareCovers } from '@/components/print/covers'

import { createFeedScene } from './feed-scene'
import type { FeedSceneWithInfo } from './feed-scene'
import { HEX, INK_DARK, INK_LIGHT } from './inks'

type View = { foldY: number; left: number; right: number; text: string }
type Look = { theme: 'dark' | 'light'; reduced: boolean }

/** Every Chinese character the ink look draws (owner-confirmed set); the face is loaded for these before the scene is built. */
const HAN = '壹贰叁肆伍陆柒捌玖问答渝熊浩辰'
/** All the scene draws in the brush face (owner-confirmed set): the owner's name (header c). */
const NAME = '熊浩辰'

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
    setFlags({ debug: q.get('debug') === '1', lip: q.get('lip') === '1', labels })
    const ink = q.get('look') === 'ink'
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
      // variant c's name on the wall is drawn in the brush face: loaded before the scene can be asked for it
      .then(() => (ink ? document.fonts.load(`400 64px ${brushFamily}`, NAME).catch(() => {}) : undefined))
      .then(() => {
        if (disposed) return
        setCoverPainter(paintCover)
        const printed = createPrinted(DEFAULT_ROWS)
        const live = createFeedScene(
          canvas,
          {
            printed,
            look: ink ? { name: 'ink', theme, hanFont: hanFont || undefined, brushFont: document.fonts.check(`400 64px ${brushFamily}`, NAME) ? brushFamily : undefined, grain: q.get('grain') !== '0', lantern: q.get('lantern') === 'lit' ? 'lit' : 'token', rain: q.get('rain') === '2' ? 2 : 1, fog: q.get('fog') === '1' ? 1 : 2 } : undefined,
            reducedMotion: q.get('rm') === '1',
            onEvent: (e) => {
              events.push(e)
              if (e.type === 'ready') publish()
              if (ink && labels) forwardSpikeSceneEvent(e)
            },
          },
          { yawDeg: num('yaw'), pitchDeg: num('pitch'), fovDeg: num('fov'), foldYU: num('fold') },
        )
        scene = live
        const rows = live.anchors().rows
        printed.height = (rows.H + rows.F) * ROW_U * SCALE
        const panel = (record: number | null | undefined) => {
          paintRest(printed, rows, record)
          live.reprint()
        }
        // tape=blank: S0 before the name feeds out (amendment 03 C1); it wins over ?record
        const blank = q.get('tape') === 'blank'
        const record = blank ? null : (num('record') ?? null)
        panel(blank ? undefined : record)
        live.setState({ view: 'desk', record }, { instant: true })
        if (ink && !labels && q.has('shot')) live.setShot?.(q.get('shot') as Parameters<NonNullable<typeof live.setShot>>[0], { instant: true })
        if (ink && !labels && q.has('band')) live.setBand?.(Number(q.get('band')))
        if (ink && q.get('fx') === '0') live.fx?.(false)
        const weather = q.get('weather')
        if (ink && (weather === 'clear' || weather === 'fog' || weather === 'rain')) live.setWeather?.(weather, { instant: true })
        if (ink) live.setHead?.(q.get('head') === 'c' ? 'c' : q.get('head') === 'a' ? 'a' : 'b')
        hook.__feedScene = { scene: live, events, panel, info: () => live.info(), ready: true }
        fit()
        if (ink && labels) setLive(live)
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
    <main className={className} style={{ position: 'fixed', inset: 0, background: look ? (look.theme === 'light' ? INK_LIGHT : INK_DARK).bed : HEX.bed, overflow: 'hidden' }}>
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
      {look && live && <SpikeStage scene={live} palette={look.theme === 'light' ? INK_LIGHT : INK_DARK} theme={look.theme} reducedMotion={look.reduced} />}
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
          }}
        />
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

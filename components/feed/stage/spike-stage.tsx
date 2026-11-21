'use client'

import { useCallback, useLayoutEffect, useRef, useState } from 'react'

import type { FeedScene } from '../contract'
import { bindDiscMenu, openingMenu, type DiscMenuState, type MenuInput } from './disc-menu'
import { Lettering, type LetteringPalette, type LetteringTheme } from './lettering'
import { spikeFonts } from './fonts'
import { faceFrom, headFrom, weatherFrom, weightFrom, WEATHER_STATES, type FaceVariant, type HeadVariant, type WeatherChoice, type WeatherEvent } from './labels'
import type { SpikeAnchors } from './han'
import type { Box } from './silk'

type WeatherScene = FeedScene & {
  setHead?: (variant: HeadVariant) => void
  setWeather?: (state: WeatherChoice, options?: { instant?: boolean }) => void
}

export type SpikeStageProps = {
  scene: FeedScene | null
  palette: LetteringPalette
  theme: LetteringTheme
  reducedMotion: boolean
}

/** The harness forwards scene events with forwardSpikeSceneEvent from disc-menu.ts. */
export function SpikeStage({ scene, palette, theme, reducedMotion }: SpikeStageProps) {
  const [state, setState] = useState<DiscMenuState>(() => openingMenu(undefined, reducedMotion))
  const [reduced, setReduced] = useState(reducedMotion)
  const stateRef = useRef<DiscMenuState | null>(null)
  const binder = useRef<ReturnType<typeof bindDiscMenu> | null>(null)
  const host = useRef<HTMLDivElement>(null)
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const onInput = useCallback((input: MenuInput) => binder.current?.dispatch(input), [])
  const anchors = useCallback(() => (scene?.anchors() as SpikeAnchors | undefined) ?? null, [scene])
  const keepOut = useCallback((rects: Box[]) => {
    scene?.setKeepOut?.(rects)
    if (host.current) {
      host.current.dataset.keepOutAvailable = String(!!scene?.setKeepOut)
      host.current.dataset.keepOutRects = JSON.stringify(rects)
      host.current.dataset.keepOutCalls = String(Number(host.current.dataset.keepOutCalls ?? 0) + 1)
    }
  }, [scene])
  const [head, setHead] = useState<HeadVariant>('b')
  const [weight, setWeight] = useState(500)
  useLayoutEffect(() => {
    const update = () => setWeight(weightFrom(new URLSearchParams(location.search).get('wght')))
    update()
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])
  const [face, setFace] = useState<FaceVariant>('4')
  const [weather, setWeather] = useState<WeatherEvent>({ type: 'weather', state: 'CLEAR', held: false })
  const weatherRef = useRef(weather)
  const weatherInput = useCallback(() => {
    const live = scene as WeatherScene | null
    if (!live?.setWeather) return
    onInput({ type: 'press' })
    const current = weatherRef.current
    const choice = reduced ? (current.state === 'CLEAR' ? 'fog' : current.state === 'FOG' ? 'rain' : 'clear')
      : current.held ? 'auto' : current.state.includes('RAIN') ? 'rain' : current.state === 'FOG' ? 'fog' : 'clear'
    live.setWeather(choice, { instant: reduced })
  }, [scene, reduced, onInput])

  useLayoutEffect(() => {
    const query = new URLSearchParams(location.search), variant = headFrom(query.get('head'))
    setHead(variant)
    setFace(faceFrom(query.get('face')))
    const live = scene as WeatherScene | null
    const receive = (event: Event) => {
      const value = (event as CustomEvent<WeatherEvent>).detail
      if (value.type !== 'weather' || !WEATHER_STATES.includes(value.state.toUpperCase() as typeof WEATHER_STATES[number])) return
      const next = { ...value, state: value.state.toUpperCase() }
      weatherRef.current = next; setWeather(next)
    }
    const keyboard = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'w' || event.altKey || event.ctrlKey || event.metaKey || (event.target instanceof HTMLElement && (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)))) return
      event.preventDefault(); weatherInput()
    }
    window.addEventListener('needle-drop:scene', receive)
    window.addEventListener('keydown', keyboard)
    live?.setHead?.(variant)
    live?.setWeather?.(weatherFrom(query.get('weather')), { instant: reduced })
    return () => { window.removeEventListener('needle-drop:scene', receive); window.removeEventListener('keydown', keyboard) }
  }, [scene, reduced, weatherInput])

  useLayoutEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const rm = reducedMotion || preference.matches
    setReduced(rm)
    const initial = stateRef.current ?? openingMenu(new URLSearchParams(window.location.search), rm)
    const binding = bindDiscMenu({
      scene, initial: rm ? { ...initial, busy: false, instant: true, phase: 'rest' } : initial, reducedMotion: rm,
      change(next) { stateRef.current = next; setState(next) },
      shake(index) {
        const node = host.current?.querySelector<HTMLElement>('[data-needle-drop]')
        if (!node) return
        node.dataset.shakeIndex = String(index ?? '')
        if (rm) return
        node.dataset.shake = 'true'
        clearTimeout(shakeTimer.current)
        shakeTimer.current = setTimeout(() => { node.dataset.shake = 'false' }, 240)
      },
    })
    binder.current = binding
    if (host.current) host.current.dataset.ready = 'true'
    const changed = () => setReduced(reducedMotion || preference.matches)
    preference.addEventListener('change', changed)
    return () => {
      binding.dispose()
      binder.current = null
      clearTimeout(shakeTimer.current)
      preference.removeEventListener('change', changed)
    }
  }, [scene, reducedMotion, reduced])

  useLayoutEffect(() => {
    const node = host.current
    if (!node || reduced) return
    const stamp = (event: AnimationEvent) => {
      if (event.animationName !== 'nd-cut' || !(event.target instanceof HTMLElement) || !event.target.matches('.nd-seal')) return
      const box = event.target.getBoundingClientRect(), origin = node.getBoundingClientRect()
      const at = { x: (box.left + box.right) / 2 - origin.left, y: (box.top + box.bottom) / 2 - origin.top }
      node.dataset.stampAt = String(performance.now())
      node.dataset.burstPoint = JSON.stringify(at)
      node.dataset.burstAvailable = String(!!scene?.burst)
      scene?.burst?.(at)
      node.dataset.burstAt = String(performance.now())
    }
    node.addEventListener('animationstart', stamp)
    return () => node.removeEventListener('animationstart', stamp)
  }, [scene, reduced])

  return <div ref={host} className={spikeFonts} data-spike-stage data-track={state.track ?? ''} data-band={state.band ?? ''} data-bar={state.bar} data-bars={state.bars} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
    <link rel="stylesheet" href="https://use.typekit.net/yoe5igz.css" precedence="default" />
    <Lettering state={state} palette={palette} theme={theme} reducedMotion={reduced} anchors={anchors} onLayout={keepOut} onInput={onInput} head={head} face={face} weight={weight} weather={weather} onWeather={weatherInput} weatherAvailable={!!(scene as WeatherScene | null)?.setWeather} />
  </div>
}

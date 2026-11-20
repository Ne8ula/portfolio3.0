'use client'

import { useCallback, useLayoutEffect, useRef, useState } from 'react'

import type { FeedScene } from '../contract'
import { bindDiscMenu, openingMenu, type DiscMenuState, type MenuInput } from './disc-menu'
import { Lettering, type LetteringPalette, type LetteringTheme } from './lettering'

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
  const anchors = useCallback(() => scene?.anchors() ?? null, [scene])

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

  return <div ref={host} data-spike-stage data-track={state.track ?? ''} data-band={state.band ?? ''} data-bar={state.bar} data-bars={state.bars} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
    <Lettering state={state} palette={palette} theme={theme} reducedMotion={reduced} anchors={anchors} onInput={onInput} />
  </div>
}

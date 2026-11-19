'use client'

// Redesign v4, direction 02 spike (direction-02-spike.md §2, §6): the harness's DOM labels for the
// ink look, drawn in block coordinates (1776u x 1080u, centred). Name and role from profile.ts, the
// loop's title from catalog.ts, unmodified; 山城 is the owner-confirmed text beside the name.
// Spike only: the site's own header and lip are not built from this.
import { useEffect, useRef, useState } from 'react'

import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'

import type { Palette } from './inks'

const BLOCK = { w: 1776, h: 1080 }
const NAME = { cap: 96, base: 988 }
const ROLE = { size: 16, base: 1024 }
/** §2 loop: a 420u window ending at the block's right edge, 4u steps, 12 a second. */
const LOOP = { w: 420, size: 16, step: 4, hz: 12, gap: 24, tail: 48 }
/** IBM Plex Mono advances 0.6 em. */
const ADVANCE = 0.6 * LOOP.size

export function SpikeLabels({ pal, dark, record, reduced }: { pal: Palette; dark: boolean; record: number | null; reduced: boolean }) {
  const nameRef = useRef<SVGTextElement>(null)
  /** cap height over font size of the display face, and the set name's width in u: both measured once the fonts are in */
  const [metrics, setMetrics] = useState({ cap: 0.69, name: 0 })
  const [step, setStep] = useState(0)

  useEffect(() => {
    let live = true
    void document.fonts.ready.then(() => {
      const ctx = document.createElement('canvas').getContext('2d')
      if (!live || !ctx) return
      ctx.font = `900 200px ${getComputedStyle(document.documentElement).getPropertyValue('--font-sans') || 'sans-serif'}`
      const cap = ctx.measureText('H').actualBoundingBoxAscent / 200
      // the name is measured at the size that cap height gives, on the next frame
      setMetrics((m) => ({ ...m, cap: cap > 0.4 && cap < 0.9 ? cap : m.cap }))
      requestAnimationFrame(() => live && setMetrics((m) => ({ ...m, name: nameRef.current?.getComputedTextLength() ?? 0 })))
    })
    return () => {
      live = false
    }
  }, [])

  const playing = record !== null ? PROJECTS[record] : undefined
  useEffect(() => {
    if (!playing || reduced) return
    const timer = setInterval(() => setStep((s) => s + 1), 1000 / LOOP.hz)
    return () => clearInterval(timer)
  }, [playing, reduced])

  const text = dark ? pal.sheet : pal.ink
  const mono = { fontFamily: 'var(--font-mono)', fontWeight: 500, fill: text } as const
  const han = { fontFamily: 'var(--font-han)', fontWeight: 900, fontSize: 48, fill: text } as const
  const nameX = 20 + (playing?.title.length ?? 0) * ADVANCE + LOOP.gap
  const cycle = nameX + PROFILE.name.length * ADVANCE + LOOP.tail

  return (
    <svg
      viewBox={`0 0 ${BLOCK.w} ${BLOCK.h}`}
      data-spike-labels
      style={{ position: 'absolute', left: '50%', top: 0, height: 'min(100vh, 100vw * 1080 / 1500)', aspectRatio: `${BLOCK.w} / ${BLOCK.h}`, transform: 'translateX(-50%)', overflow: 'visible', pointerEvents: 'none' }}
    >
      <text
        ref={nameRef}
        x={0}
        y={NAME.base}
        style={{ fontFamily: 'var(--font-sans)', fontVariationSettings: "'wdth' 62, 'wght' 900", fontWeight: 900, fontSize: NAME.cap / metrics.cap, textTransform: 'uppercase', letterSpacing: '-.01em', fill: text }}
      >
        {PROFILE.name}
      </text>
      {/* T3, owner-confirmed: small beside the name, set as a column from the cap line to the baseline */}
      {metrics.name > 0 && (
        <g lang="zh-Hans" data-spike-han>
          <text x={metrics.name + 32} y={NAME.base - 52} style={han}>山</text>
          <text x={metrics.name + 32} y={NAME.base - 3} style={han}>城</text>
        </g>
      )}
      <text x={0} y={ROLE.base} style={{ ...mono, fontSize: ROLE.size, textTransform: 'uppercase', letterSpacing: '.08em' }}>
        {PROFILE.targetRole}
      </text>
      {playing && (
        <svg x={BLOCK.w - LOOP.w} y={NAME.base - 28} width={LOOP.w} height={40} data-spike-loop>
          <g transform={`translate(${-((step * LOOP.step) % cycle)} 0)`}>
            {[0, 1, 2].map((k) => (
              <g key={k} transform={`translate(${k * cycle} 0)`}>
                <circle cx={5} cy={22.5} r={5} fill={pal.warm} />
                <text x={20} y={28} style={{ ...mono, fontSize: LOOP.size }}>{playing.title}</text>
                <text x={nameX} y={28} style={{ ...mono, fontSize: LOOP.size }}>{PROFILE.name}</text>
              </g>
            ))}
          </g>
        </svg>
      )}
    </svg>
  )
}

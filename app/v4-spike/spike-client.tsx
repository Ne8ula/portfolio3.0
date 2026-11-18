'use client'

import { useEffect, useRef } from 'react'

import { mountSpike, type Treatment } from './spike-scene'
import s from './spike.module.css'

const RULER_LABELS = Array.from({ length: 40 }, (_, i) => (i + 1) * 10)

export function SpikeClient({
  treatment,
  name,
  role,
}: {
  treatment: Treatment
  name: string
  role: string
}) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => (host.current ? mountSpike(host.current, treatment) : undefined), [treatment])

  return (
    <main className={s.sheet} data-treatment={treatment}>
      <div className={s.ruler} aria-hidden>
        {RULER_LABELS.map((n) => (
          <span key={n} style={{ left: n * 12 + 3 }}>
            {n}
          </span>
        ))}
      </div>
      <div className={`${s.strip} ${s.stripLeft}`} aria-hidden />
      <div className={`${s.strip} ${s.stripRight}`} aria-hidden />
      <div ref={host} className={s.plate} aria-hidden />
      <header className={s.header}>
        <h1 className={s.name}>{name}</h1>
        <p className={s.role}>{role}</p>
      </header>
    </main>
  )
}

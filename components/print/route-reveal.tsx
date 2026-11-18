'use client'

import { useEffect, useRef } from 'react'

export function RouteReveal() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const element = ref.current
    element?.classList.add('is-printing')
    const finish = () => element?.classList.remove('is-printing')
    const timer = window.setTimeout(finish, 400)
    window.addEventListener('pointerdown', finish, { once: true })
    window.addEventListener('keydown', finish, { once: true })
    return () => { clearTimeout(timer); window.removeEventListener('pointerdown', finish); window.removeEventListener('keydown', finish) }
  }, [])
  return <div ref={ref} className="route-reveal" aria-hidden="true" />
}

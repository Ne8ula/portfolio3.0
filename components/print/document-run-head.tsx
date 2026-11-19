'use client'

import { useEffect, useState } from 'react'
import type { Project } from '@/lib/projects/catalog'
import { RunHead, getRunHeadRows, type RunHeadRows } from './run-head'

export function DocumentRunHead({ project }: { project: Project }) {
  const [rows, setRows] = useState<RunHeadRows>(0)
  useEffect(() => {
    const title = document.querySelector<HTMLElement>('.project-head h1')
    const head = document.querySelector<HTMLElement>('.project-head')
    if (!title || !head) return
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      const u = innerWidth <= 900 ? 1 : Math.min(innerHeight / 1080, innerWidth / 1500)
      const bail = document.querySelector('.bail')?.getBoundingClientRect().bottom ?? 48
      const next = getRunHeadRows(title.getBoundingClientRect().bottom - bail, 0, u, motion.matches)
      setRows(next)
      document.documentElement.style.setProperty('--run-head-height', `${next * 24 * u}px`)
    }
    const observer = new ResizeObserver(update)
    observer.observe(head)
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    motion.addEventListener('change', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      motion.removeEventListener('change', update)
      document.documentElement.style.removeProperty('--run-head-height')
    }
  }, [project.slug])
  return <RunHead project={project} rows={rows} />
}

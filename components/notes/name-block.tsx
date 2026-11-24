'use client'

import { useEffect, useRef } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import { LABELS } from '@/components/feed/stage/labels'
import { writeWords } from './write-words'
import './name-block.css'

/** One fact node per string; the name wraps at its own space. */
export function NameBlock() {
  const greeting = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const line = greeting.current!, stage = line.closest('[data-nd-stage]')
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let undo: (() => void) | undefined, timer: ReturnType<typeof setTimeout> | undefined, written = false
    const finish = () => { clearTimeout(timer); undo?.(); undo = undefined }
    const write = () => {
      if (written || stage && stage.getAttribute('data-ready') !== 'true') return
      written = true
      if (motion.matches || document.hidden) return
      undo = writeWords(line, 0, 600); timer = setTimeout(finish, 600)
    }
    const observer = new MutationObserver(write)
    if (stage) observer.observe(stage, { attributes: true, attributeFilter: ['data-ready'] })
    const visibility = () => { if (document.hidden) finish() }
    motion.addEventListener('change', finish); document.addEventListener('visibilitychange', visibility)
    write()
    return () => { finish(); observer.disconnect(); motion.removeEventListener('change', finish); document.removeEventListener('visibilitychange', visibility) }
  }, [])
  return <header className="notes-name-block" data-device="name-block">
    <div className="name-block-heading">
      <span className="name-block-han" lang="zh-Hans" data-fact="profile.chineseName">{PROFILE.chineseName}</span>
      <h1 data-fact="profile.name">{PROFILE.name}</h1>
      <svg className="name-block-lantern" viewBox="0 0 34 58" aria-hidden="true"><path d="M17 0V14" /><path d="M12 14h10" /><path d="M12 52h10M17 52v6" /><ellipse cx="17" cy="33" rx="16" ry="19" /></svg>
    </div>
    <div className="name-block-rule" aria-hidden="true">
      <svg className="name-block-leaf" viewBox="0 0 28 16"><path d="M1 14Q4 0 27 2Q18 15 1 14Z" /></svg>
      <svg className="name-block-cup" viewBox="0 0 30 36"><path d="M2 19h22c0 13-22 13-22 0ZM24 20h4v4l-6 3M1 33h26M14 14c-8-6 5-7 0-13" /></svg>
    </div>
    <p ref={greeting} className="name-block-greeting">{LABELS.welcome}</p>
    <dl className="name-block-facts">
      <dt className="name-block-role-label">ROLE</dt><dd className="name-block-role" data-fact="profile.targetRole">{PROFILE.targetRole}</dd>
      <dt className="name-block-skills-label">SKILLS</dt>
      <dd className="name-block-skills">{PROFILE.capabilities.map((skill, i) => <span key={skill} data-fact={`profile.capabilities.${i}`}>{skill}</span>)}</dd>
    </dl>
  </header>
}

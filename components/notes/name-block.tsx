'use client'

import { useLayoutEffect, useRef } from 'react'
import type { SceneEvent } from '@/components/feed/contract'
import { PROFILE } from '@/lib/portfolio/profile'
import { LABELS } from '@/components/feed/stage/labels'
import { writeWords } from './write-words'
import './name-block.css'

/** One fact node per string; the name wraps at its own space. */
export function NameBlock() {
  const host = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const block = host.current!, stage = block.closest('[data-nd-stage]')
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const skipArrival = !stage || stage.getAttribute('data-ready') === 'true' ||
      (document.referrer && new URL(document.referrer).origin === location.origin)
    if (skipArrival) block.dataset.nameIntro = 'skip'
    let undo: (() => void) | undefined, timer: ReturnType<typeof setTimeout> | undefined, arrived = false
    const effects = new Set<Animation>()
    const animate = (selector: string, frames: Keyframe[], duration: number, delay = 0) => {
      if (motion.matches || document.hidden) return
      block.querySelectorAll(selector).forEach(node => {
        const animation = node.animate(frames, { duration, delay, easing: 'ease-out', fill: 'backwards' })
        effects.add(animation)
        animation.onfinish = () => { animation.cancel(); effects.delete(animation) }
      })
    }
    const finish = () => {
      clearTimeout(timer); undo?.(); undo = undefined
      effects.forEach(animation => animation.cancel()); effects.clear()
    }
    const arrive = () => {
      if (arrived || stage && (stage.getAttribute('data-ready') !== 'true' || stage.getAttribute('data-busy') === 'true')) return
      arrived = true
      if (skipArrival) return
      block.dataset.nameIntro = motion.matches || document.hidden ? 'skip' : 'shown'
      if (motion.matches || document.hidden) return
      undo = writeWords(block.querySelector('.name-block-greeting')!, 0, 500)
      animate('.name-block-strip', [{ transform: 'translateY(calc(-24 * var(--c)))' }, { transform: 'none' }], 280, 200)
      animate('.name-block-stamp', [{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 120, 500)
      animate('.name-block-rule-ink', [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 480, 500)
      animate('.name-block-cup', [{ transform: 'translateY(calc(-6 * var(--c)))' }, { transform: 'none' }], 160, 980)
      PROFILE.capabilities.forEach((_, i) => animate(`.name-block-skills > span:nth-child(${i + 1})`, [{ transform: 'translateY(calc(-6 * var(--c)))' }, { transform: 'none' }], 120, 900 + 60 * i))
      timer = setTimeout(() => { undo?.(); undo = undefined }, 1200)
    }
    const still = () => {
      block.dataset.still = String(document.hidden || motion.matches)
      if (document.hidden || motion.matches) finish()
    }
    const wisp = () => animate('.name-block-wisp', [{ strokeDashoffset: 24 }, { strokeDashoffset: 0, offset: .5 }, { strokeDashoffset: -24 }], 1600)
    const scene = (event: Event) => {
      const detail = (event as CustomEvent<SceneEvent>).detail
      if (detail.type === 'hover' && detail.target === 'tea') wisp()
    }
    const focus = (event: FocusEvent) => { if ((event.target as Element).closest('[data-bar-band="about"],[data-tea-hit]')) wisp() }
    const hover = (event: PointerEvent) => {
      const hit = (event.target as Element).closest('[data-tea-hit]')
      if (hit && !(event.relatedTarget instanceof Node && hit.contains(event.relatedTarget))) wisp()
    }
    const observer = new MutationObserver(arrive)
    if (stage) observer.observe(stage, { attributes: true, attributeFilter: ['data-ready', 'data-busy'] })
    motion.addEventListener('change', still); document.addEventListener('visibilitychange', still)
    window.addEventListener('needle-drop:scene', scene); document.addEventListener('focusin', focus); document.addEventListener('pointerover', hover)
    still(); arrive()
    return () => {
      finish(); observer.disconnect(); motion.removeEventListener('change', still); document.removeEventListener('visibilitychange', still)
      window.removeEventListener('needle-drop:scene', scene); document.removeEventListener('focusin', focus); document.removeEventListener('pointerover', hover)
    }
  }, [])
  return <header ref={host} className="notes-name-block" data-device="name-block" data-name-intro="pending">
    <p className="name-block-greeting">{LABELS.welcome}</p>
    <div className="name-block-strip">
      <span className="name-block-han" lang="zh-Hans" data-fact="profile.chineseName">{PROFILE.chineseName}</span>
      <span className="name-block-stamp" aria-hidden="true"><span className="name-block-seal" lang="zh-Hans">渝</span></span>
    </div>
    <div className="name-block-heading">
      <h1 data-fact="profile.name">{PROFILE.name}</h1>
      <svg className="name-block-lantern" viewBox="0 0 30 40" aria-hidden="true"><path d="M15 0c-6 3 6 6 0 9M10 9h10M10 34h10M15 34c-6 2 6 4 0 6" /><ellipse cx="15" cy="22" rx="14" ry="12" /><path className="name-block-lantern-core" d="M12 12h6v20h-6z" /></svg>
    </div>
    <div className="name-block-rule" aria-hidden="true">
      <span className="name-block-rule-ink"><span className="name-block-glint" /></span>
      <svg className="name-block-cup" viewBox="0 0 30 30"><path d="M2 16h22c0 13-22 13-22 0ZM24 17h4v4l-6 3M1 29h26" /><path className="name-block-wisp" pathLength="24" d="M14 12c-8-6 5-7 0-12" /></svg>
    </div>
    <dl className="name-block-facts">
      <dt className="name-block-role-label">ROLE</dt><dd className="name-block-role" data-fact="profile.targetRole">{PROFILE.targetRole}</dd>
      <dt className="name-block-skills-label">SKILLS</dt>
      <dd className="name-block-skills">{PROFILE.capabilities.map((skill, i) => <span key={skill}><svg viewBox="0 0 140 28" preserveAspectRatio="none" aria-hidden="true"><path d="M.5.5h131l8 8v19H.5Z" /></svg><span data-fact={`profile.capabilities.${i}`}>{skill}</span></span>)}</dd>
    </dl>
  </header>
}

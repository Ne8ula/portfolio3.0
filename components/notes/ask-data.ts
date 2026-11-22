import { PROFILE } from '@/lib/portfolio/profile'
import type { Project } from '@/lib/projects/catalog'

export type PressedField = { text: string; fact: string; href?: string }
export function pressedQuestions(project?: Project): { question: string; fields: PressedField[] }[] {
  if (project) return [
    { question: 'What is this record?', fields: ['tagline', 'summary'].map(field => ({ text: project[field as 'tagline' | 'summary'], fact: `projects.${project.slug}.${field}` })) },
    { question: 'What did Alex do on it?', fields: [{ text: project.role, fact: `projects.${project.slug}.role` }, ...project.contributions.map((text, i) => ({ text, fact: `projects.${project.slug}.contributions.${i}` }))] },
    { question: 'What came of it?', fields: project.outcomes.map((text, i) => ({ text, fact: `projects.${project.slug}.outcomes.${i}` })) },
  ]
  return [
    { question: 'Who is Alex?', fields: [{ text: PROFILE.summary, fact: 'profile.summary' }] },
    { question: 'What does he do?', fields: [{ text: PROFILE.targetRole, fact: 'profile.targetRole' }, ...PROFILE.capabilities.map((text, i) => ({ text, fact: `profile.capabilities.${i}` }))] },
    ...(PROFILE.about ? [
      { question: 'How did he get here from games?', fields: [{ text: PROFILE.about[1]!, fact: 'profile.about.1' }] },
      { question: 'What is he building now?', fields: [{ text: PROFILE.about[2]!, fact: 'profile.about.2' }] },
    ] : []),
    { question: 'How do I reach him?', fields: [...PROFILE.links.map((link, i) => ({ text: link.label, href: link.href, fact: `profile.links.${i}.label` })), ...(PROFILE.email ? [{ text: PROFILE.email, href: `mailto:${PROFILE.email}`, fact: 'profile.email' }] : [])] },
  ]
}
export const UNAVAILABLE_ANSWER = 'IMPROVISED ANSWERS ARE NOT CUT YET · THE PRESSED TRACKS STILL PLAY'

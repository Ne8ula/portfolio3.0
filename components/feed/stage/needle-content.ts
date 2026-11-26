import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS, type Project } from '@/lib/projects/catalog'

export type FactRow = { fact: string; text: string; href?: string }
export const QUESTIONS = [
  'Who is Alex?', 'What does he do?', 'How did he get here from games?',
  'What is he building now?', 'How do I reach him?', 'What is this record?',
  'What did Alex do on it?', 'What came of it?',
] as const
const FIELDS = [
  ['category', 'date', 'status', 'tagline', 'summary'], ['problem', 'constraints', 'team'],
  ['role', 'contributions'], ['outcomes'], ['tools', 'skills', 'links'],
] as const
export function projectRows(project: Project, fields: readonly (keyof Project)[]): FactRow[] {
  return fields.flatMap(field => {
    const value = project[field], fact = `projects.${project.slug}.${field}`
    if (typeof value === 'string') return [{ fact, text: value }]
    if (!Array.isArray(value)) return []
    return value.map((item, i) => typeof item === 'string' ? { fact: `${fact}.${i}`, text: item } : { fact: `${fact}.${i}.label`, text: item.label, href: item.href })
  })
}
export const trackRows = (record: number, band: number, catalogue: readonly Project[] = PROJECTS) => projectRows(catalogue[record]!, FIELDS[band])
export function answerRows(id: number, record: number | null, catalogue: readonly Project[] = PROJECTS): FactRow[] {
  const profile = (field: 'summary' | 'targetRole' | 'email') => PROFILE[field] ? [{ fact: `profile.${field}`, text: PROFILE[field]! }] : []
  if (id === 1) return profile('summary')
  if (id === 2) return [...profile('targetRole'), ...PROFILE.capabilities.map((text, i) => ({ fact: `profile.capabilities.${i}`, text }))]
  if (id === 3 || id === 4) return PROFILE.about?.[id - 2] ? [{ fact: `profile.about.${id - 2}`, text: PROFILE.about[id - 2] }] : []
  if (id === 5) return [...PROFILE.links.map((link, i) => ({ fact: `profile.links.${i}.label`, text: link.label, href: link.href })), ...profile('email')]
  if (record === null) return []
  return projectRows(catalogue[record]!, id === 6 ? ['tagline', 'summary'] : id === 7 ? ['role', 'contributions'] : id === 8 ? ['outcomes'] : [])
}

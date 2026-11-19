import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { DocumentFrame, DocumentRunHead, ProjectSheet } from '@/components/print'
import { PROJECTS, catalogSlugs } from '@/lib/projects/catalog'
import { PROFILE } from '@/lib/portfolio/profile'

type Props = { params: Promise<{ slug: string }> }
export function generateStaticParams() { return catalogSlugs().map(slug => ({ slug })) }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const project = PROJECTS.find(item => item.slug === slug)
  if (!project) notFound()
  return { title: `${project.title} — ${PROFILE.name}`, description: project.summary, alternates: { canonical: `/projects/${slug}` } }
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params
  const index = PROJECTS.findIndex(item => item.slug === slug)
  const project = PROJECTS[index]
  if (!project) notFound()
  return <DocumentFrame place={`Sheet ${String(index + 1).padStart(2, '0')} / 06 — ${project.title}`} current={slug} returnTo={`/?record=${slug}`}>
    <DocumentRunHead project={project} />
    <ProjectSheet project={project} mode="page" />
  </DocumentFrame>
}

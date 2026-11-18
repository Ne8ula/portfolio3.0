// The DOM half of the tape (amendment §A1, §A2): the head panel's twin, the lip rows
// on the 24u grid, the forms that continue down the same sheet, and the proof plate.
// Every fact is text from the catalogue or the profile, unmodified.
import type { CSSProperties, MouseEvent } from 'react'

import { ContactLinks, CoverPlate, FormPerf, ListingTable, ProjectForm, ProjectSheet, Stub } from '@/components/print'
import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'

import css from './feed-stage.module.css'
import { PANEL, titleLines } from './tape'

export const sheetNumber = (record: number) => `${String(record + 1).padStart(2, '0')} / ${String(PROJECTS.length).padStart(2, '0')}`

/** A plain primary click, the kind the stage may take over; anything else stays a native link. */
export const plainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey

/**
 * The head panel as real DOM, laid out with the painter's numbers (tape.ts PANEL). It holds
 * the page's only h1. Visible as the flat sheet top until the scene has printed the same panel.
 */
export function Twin({ record }: { record: number | null }) {
  if (record === null) {
    return (
      <div className={css.panel} data-feed-twin="name">
        <h1 className={`display ${css.twinName}`}>{PROFILE.name}</h1>
      </div>
    )
  }
  const project = PROJECTS[record]
  return (
    <div className={css.panel} data-feed-twin={project.slug}>
      <div className={css.twinCover}>
        <CoverPlate key={project.slug} slug={project.slug} size={PANEL.cover} mode="poster" />
      </div>
      <p className={`label ${css.twinNumber}`}>{sheetNumber(record)}</p>
      <h1 className={`display ${css.twinTitle}`} style={{ '--k': `var(--title-k-${record}, 96)` } as CSSProperties}>
        {titleLines(project.title).map((line) => (
          <span key={line}>{line} </span>
        ))}
      </h1>
    </div>
  )
}

/** Lip rows L0–L7 (§A1). `onOpen` present: S2, the one primary stub; absent: S3, the sheet is open and the stub is spent. */
export function Lip({ record, onOpen }: { record: number | null; onOpen?: () => void }) {
  if (record === null) {
    return (
      <section className={css.lip} data-feed-lip="name">
        <p className={`label ${css.rowLabel}`}>{PROFILE.targetRole}</p>
        <p className={`lead ${css.rowLead}`}>{PROFILE.summary}</p>
      </section>
    )
  }
  const project = PROJECTS[record]
  const link = project.links[0]
  return (
    <section className={css.lip} data-feed-lip="project" data-project={project.slug}>
      <p className={`label ${css.rowLabel}`}>
        {sheetNumber(record)} · {project.category} · {project.date} · {project.status.replaceAll('-', ' ')}
      </p>
      <p className={`data ${css.rowData}`}>
        <span className="label">Role</span> {project.role}
      </p>
      <p className={`lead ${css.rowLead} ${css.rowTagline}`}>{project.tagline}</p>
      <div className={css.rowActions}>
        <Stub
          href={`/projects/${project.slug}`}
          data-feed-open=""
          disabled={!onOpen}
          onClick={(event) => {
            if (!plainClick(event)) return
            event.preventDefault()
            onOpen?.()
          }}
        >
          Open the sheet
        </Stub>
        {link && (
          <p className={`data ${css.rowLink}`}>
            <span className="label">Link</span> <a href={link.href}>{link.label}</a>
          </p>
        )}
      </div>
    </section>
  )
}

/**
 * What continues down the sheet under the lip rows: L8 is the first form's perforation.
 * S0: the listing and contact. A record: the project's forms (the print library's page with
 * its 336u head hidden by the stage; the head's facts are the panel and the lip rows).
 */
export function Rest({ record }: { record: number | null }) {
  if (record === null) {
    return (
      <>
        <ProjectForm label="01 Projects">
          <ListingTable compact />
        </ProjectForm>
        <ProjectForm label="02 Contact">
          <ContactLinks />
        </ProjectForm>
        <FormPerf label="End of sheet" />
      </>
    )
  }
  return <ProjectSheet project={PROJECTS[record]} mode="page" />
}

/** §A2: the highlighted sleeve's cover, pulled as a proof in the empty right field. One link. */
export function ProofPlate({ record, onPick }: { record: number; onPick: (record: number) => void }) {
  const project = PROJECTS[record]
  return (
    <a
      className={css.proof}
      href={`/?record=${project.slug}`}
      data-feed-proof={project.slug}
      onClick={(event) => {
        if (!plainClick(event)) return
        event.preventDefault()
        onPick(record)
      }}
    >
      <span className={`label ${css.proofLabel}`}>Sleeve {sheetNumber(record)}</span>
      <CoverPlate key={project.slug} slug={project.slug} size={288} mode="poster" />
      <span className={`display ${css.proofTitle}`}>{project.title}</span>
      <span className={`label ${css.proofLabel}`}>
        {project.category} · {project.date}
      </span>
    </a>
  )
}

// The DOM half of the tape (amendment §A1, §A2): the head panel's twin, the lip rows
// on the 24u grid, the forms that continue down the same sheet, and the proof plate.
// Every fact is text from the catalogue or the profile, unmodified.
import type { CSSProperties, MouseEvent } from 'react'

import { ContactLinks, CoverPlate, FormPerf, ListingTable, ProjectForm, ProjectForms, Stub } from '@/components/print'
import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'

import css from './feed-stage.module.css'
import { PANEL, titleBand, titleLines } from './tape'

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
        <p className={`label ${css.twinRole}`}>{PROFILE.targetRole}</p>
      </div>
    )
  }
  const project = PROJECTS[record]
  // amendment 03 C4: the cover is unlettered; on a band the title's line boxes are the band's (tape.ts titleBox)
  const band = titleBand(record)
  const bandStyle = band && ({ '--band-x': band.x, '--band-y': band.y, '--band-w': band.width, '--band-h': band.height } as CSSProperties)
  return (
    <div className={css.panel} data-feed-twin={project.slug} data-band={band ? '' : undefined} style={bandStyle || undefined}>
      <div className={css.twinCover}>
        <CoverPlate key={project.slug} slug={project.slug} size={PANEL.cover} mode="poster" lettering={false} />
      </div>
      {band && <i className={css.twinBand} aria-hidden="true" />}
      <p className={`label ${css.twinNumber}`}>{sheetNumber(record)}</p>
      <h1 className={`display ${css.twinTitle}`} style={{ '--k': `var(--title-k-${record}, 96)` } as CSSProperties}>
        {titleLines(project.title).map((line) => (
          <span key={line}>{line} </span>
        ))}
      </h1>
    </div>
  )
}

/**
 * Lip rows L0–L7 (§A1). `onOpen` present: the one primary stub; absent: S3, the sheet is open.
 * `cue`: the stub is the state's cue (S2). In the crate the stub still opens the sheet, but the
 * cue is the crate's callout.
 */
export function Lip({ record, onOpen, cue = false }: { record: number | null; onOpen?: () => void; cue?: boolean }) {
  if (record === null) {
    return (
      <section className={css.lip} data-feed-lip="name">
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
        {onOpen ? (
          <Stub
            href={`/projects/${project.slug}`}
            data-feed-open=""
            data-feed-cue={cue ? '' : undefined}
            onClick={(event) => {
              if (!plainClick(event)) return
              event.preventDefault()
              onOpen()
            }}
          >
            Open the sheet
          </Stub>
        ) : (
          // S3: the spent stub's place holds the state's cue, as a mark, not a control (no `.stub`).
          // Same 14 characters of mono as the stub, so the row does not move.
          <p className={`label ${css.openMark}`} data-feed-cue="">
            Scroll to read
            <svg aria-hidden="true" width="8" height="8" viewBox="0 0 8 8" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4 1v6M1 4l3 3 3-3" />
            </svg>
          </p>
        )}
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
 * S0: the listing and contact. A record: the project's forms alone (no head, no second h1:
 * the head's facts are the panel and the lip rows), `01 SUMMARY` first.
 */
export function Rest({ record }: { record: number | null }) {
  if (record === null) {
    return (
      <>
        {/* as on the library's summary sheet: the ticket rows run from tear perforation to tear
            perforation (amendment 03 C2), so the listing is not inside a form's 44u inset */}
        <section className={css.listing} aria-labelledby="form-01-projects">
          <FormPerf label="01 Projects" id="form-01-projects" />
          <ListingTable compact />
        </section>
        <ProjectForm label="02 Contact">
          <ContactLinks />
        </ProjectForm>
        <FormPerf label="End of sheet" />
      </>
    )
  }
  // the bail's stub is the state's one return (amendment 02): no second one at the sheet's foot
  return <ProjectForms project={PROJECTS[record]} showReturn={false} />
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

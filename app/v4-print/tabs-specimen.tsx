'use client'

import { useState } from 'react'
import { Bail, Sheet, Stub, Tabs } from '@/components/print'
import { PROJECTS } from '@/lib/projects/catalog'

export function TabsSpecimen({ compact = false }: { compact?: boolean }) {
  const [current, setCurrent] = useState<number | null>(2)
  const [highlighted, setHighlighted] = useState<number | null>(null)
  return <>
    <Bail place="Print system — tab controls" returnTo="/v4-print" />
    <main className="specimen-main">
      <Sheet className={`specimen-chrome${compact ? ' compact-tabs-specimen' : ''}`} data-tab-specimen="" data-current={current ?? 'desk'} data-highlighted={highlighted ?? 'none'}>
        <div className="sheet-inset specimen-title">
          <h1 className="display">{compact ? 'Compact tabs' : 'Tab controls'}</h1>
          {compact && <p className="label">20px tabs · 1px gaps · 11px type · 8u offset</p>}
          <Stub plain onClick={() => setHighlighted(0)}>Scene highlight</Stub>
        </div>
        <div className="sheet-tabs-rail"><Tabs compact={compact} current={current} highlighted={highlighted} onPick={setCurrent} onHover={setHighlighted}
          hrefFor={index => index === null ? '/' : `/?record=${PROJECTS[index]!.slug}`} /></div>
      </Sheet>
    </main>
  </>
}

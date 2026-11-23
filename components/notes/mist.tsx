'use client'

import { useEffect, useRef, useState } from 'react'
import './mist.css'

/** One mist layer shared by contact and ASK, including the canvas-free pages. */
export function Mist({ ask = false, onClose }: { ask?: boolean; onClose?: () => void }) {
  const node = useRef<HTMLDivElement>(null)
  const [contact, setContact] = useState(false)
  useEffect(() => {
    const frame = node.current!.closest('.notes')!
    const sync = () => setContact(frame.hasAttribute('data-contact-open'))
    const observer = new MutationObserver(sync)
    observer.observe(frame, { attributes: true, attributeFilter: ['data-contact-open'] }); sync()
    return () => observer.disconnect()
  }, [])
  return <div ref={node} className="notes-mist" data-mist data-open={ask || contact} data-clearing={ask && !contact} aria-hidden="true" onClick={contact ? undefined : onClose}><i /><i /><i /></div>
}

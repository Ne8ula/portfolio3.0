import { PROFILE } from '@/lib/portfolio/profile'
import { Stub } from './stub'

export function ContactLinks() {
  return <div className="contact-links">
    {PROFILE.links.map(link => <Stub key={link.href} href={link.href}>{link.label}</Stub>)}
    {PROFILE.resumeUrl && <Stub href={PROFILE.resumeUrl}>Résumé (PDF)</Stub>}
  </div>
}

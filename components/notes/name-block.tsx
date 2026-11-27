import { PROFILE } from '@/lib/portfolio/profile'
import './name-block.css'

export function NameBlock() {
  return <header className="notes-name-block" data-device="name-block">
    <span className="name-block-han" lang="zh-Hans" data-fact-excerpt="profile.chineseName">{PROFILE.chineseName[0]}</span>
    <div className="name-block-heading">
      <h1 data-fact="profile.name">{PROFILE.name}</h1>
      <p className="name-block-role" data-fact="profile.targetRole">{PROFILE.targetRole}</p>
    </div>
  </header>
}

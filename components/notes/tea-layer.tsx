import { PROFILE } from '@/lib/portfolio/profile'

export function TeaLayer({ index }: { index: number }) {
  const paragraph = PROFILE.about?.[index]
  return <>
    {index === 0 && <header className="tea-head">
      <span className="notes-han" lang="zh-Hans" data-fact="profile.chineseName">{PROFILE.chineseName}</span>
      <h1 data-fact="profile.name">{PROFILE.name}</h1><i aria-hidden="true" />
      <p data-fact="profile.targetRole">{PROFILE.targetRole}</p>
    </header>}
    {index > 0 && <h2 className="tea-label">{index === 1 ? 'SKILLS' : 'NOW'}</h2>}
    {index === 1 && <ul className="tea-capabilities">{PROFILE.capabilities.map((title, i) => <li key={title} data-fact={`profile.capabilities.${i}`}>{title}</li>)}</ul>}
    {paragraph && <p className="tea-paragraph" data-fact={`profile.about.${index}`}>{paragraph}</p>}
  </>
}

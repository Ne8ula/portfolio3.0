import './shore-label.css'

export function ShoreLabel({ label }: { label: string }) {
  if (!label) return null
  const [word, action] = label.split(' · ')
  return <div className="shore-label" data-shore-label aria-hidden="true">
    <span data-shore-run>{word}<i data-baseline /></span>
    {action && <span data-shore-run className="shore-label-action"> · {action}<i data-baseline /></span>}
  </div>
}

import type { CSSProperties, ReactNode } from 'react'

const ink = (token: string) => `var(--nd-${token})`
export type ObjectKind = 'crate' | 'kettle' | 'cup' | 'single' | 'desk' | 'lantern'

export function Picture({ width, height, viewBox, children, name, floor, axis = 'height', className = '' }: { width: number; height: number; viewBox?: string; children: ReactNode; name: string; floor: number; axis?: string; className?: string }) {
  return <svg className={`bo-picture ${className}`} width={width} height={height} viewBox={viewBox ?? `0 0 ${width} ${height}`} data-picture={name} data-floor={floor} data-axis={axis} aria-hidden="true">{children}</svg>
}

export function Disc({ size, han = '', hanSize = 22, pressing = '', tracks = false, band = -1 }: { size: number; han?: string; hanSize?: number; pressing?: string; tracks?: boolean; band?: number }) {
  const c = size / 2
  return <Picture width={size} height={size} name="label disc" floor={size === 96 ? 88 : 64} axis="width" className={`bo-disc ${pressing}`}>
    <circle className="bo-vinyl" cx={c} cy={c} r={c - .75} />
    <circle className="bo-rim" cx={c} cy={c} r={c * .97} fill="none" strokeWidth={size * .03} />
    {tracks && band >= 0 && <circle cx={c} cy={c} r={c * [.94, .84, .755, .66][band]} fill="none" stroke={ink('jade')} strokeWidth={size * .04} />}
    {(tracks ? [.88, .80, .71] : [.94, .86, .80, .68]).map(r => <circle className="bo-groove" key={r} cx={c} cy={c} r={c * r} fill="none" strokeWidth={tracks ? 2 : 1.5} />)}
    <circle cx={c} cy={c} r={c * .62} fill="none" stroke={ink('ink')} strokeWidth={size * .02} />
    <circle className="bo-label" cx={c} cy={c} r={c * .56} />
    {han && <text className="bo-han bo-label-text" x={c} y={c} fontSize={hanSize} dominantBaseline="central" textAnchor="middle">{han}</text>}
  </Picture>
}

export function ArmDrawing({ length }: { length: number }) {
  return <g>
    <rect x="1" y="7" width="22" height="30" fill={ink('ink')} />
    <path d="M7 9v26m10-26v26" fill="none" stroke={ink('rule')} />
    <circle cx="32" cy="22" r="10" fill={ink('topShade')} />
    <circle cx="32" cy="22" r="6" fill={ink('sheet')} />
    <path className="bo-arm-tube" d={`M29 19.5 H${length - 22} V24.5 H29 Z`} />
    <path d={`M${length - 47} 14v16m-5-16h10`} fill="none" stroke={ink('row')} />
    <g transform={`translate(${length - 18} 22) rotate(-68)`}>
      <path d="M-7-12H7V12H-7Z" fill={ink('sheet')} />
      <path d="M-4-7v11h8" fill="none" stroke={ink('ink')} />
      <rect x="-3" y="12" width="6" height="6" fill={ink('warm')} />
    </g>
  </g>
}

export function Arm({ length = 168, className = '' }: { length?: number; className?: string }) {
  return <Picture width={length} height={44} name="tonearm" floor={length === 168 ? 132 : 64} axis="width" className={className}><ArmDrawing length={length} /></Picture>
}

export function Sleeve({ size = 80 }: { size?: number }) {
  return <Picture width={size * 1.55} height={size * 1.1625} viewBox="0 0 124 93" name="sleeve and record" floor={64}>
    <g transform="translate(6 7)">
      <circle className="bo-sleeve-record" cx="78" cy="38" r="36" />
      {[33, 30, 25].map(r => <circle key={r} cx="78" cy="38" r={r} fill="none" stroke={ink('row')} />)}
      <circle cx="78" cy="38" r="16" fill={ink('sheet')} />
      <g transform="rotate(-8 40 40)">
        <path d="M0 0H80V80H0Z" fill={ink('row')} />
        <path d="M0 0H80V11.2H0Z" fill={ink('sheet')} />
        <path d="M3 15v62h74" fill="none" stroke={ink('topShade')} />
        <path d="M80 16q-7 9 0 18" fill="none" stroke={ink('ink')} />
      </g>
    </g>
  </Picture>
}

export function SleeveBars({ width, count = 14, className = '' }: { width: number; count?: number; className?: string }) {
  const height = count * 5 + 12
  return <Picture width={width} height={height} name="sleeve tops" floor={44} axis="width" className={className}>
    {Array.from({ length: count }, (_, n) => count - n - 1).map(i => <rect key={i} x={i * 6 + .75} y={(count - 1 - i) * 5 + .75} width={width - i * 6 - 1.5} height={[6, 10, 7, 12, 8][i % 5]} fill={ink(['row', 'top', 'topShade'][i % 3])} />)}
  </Picture>
}

function Steam() {
  return <g className="bo-steam" fill={ink('sheet')} stroke="none">
    <path d="M35 44C46 25 20 22 36 5C28 23 53 25 35 44Z" />
    <path d="M44 37C40 23 60 17 51 0C68 18 43 25 44 37Z" />
  </g>
}

export function CupDrawing({ han = '', steam = true }: { han?: string; steam?: boolean }) {
  return <g>
    {steam && <Steam />}
    <path d="M4 49Q7 72 15 89Q36 101 57 89Q65 72 68 49Z" fill={ink('sheet')} />
    <ellipse cx="36" cy="49" rx="32" ry="10" fill={ink('sheet')} />
    <ellipse className="bo-tea" cx="36" cy="49" rx="26" ry="6.5" fill={ink('jadeDeep')} stroke={ink('rule')} />
    <path d="M16 89q20 7 40 0" fill="none" stroke={ink('rule')} />
    {han && <text className="bo-han bo-label-text" x="36" y={han.length > 1 ? 74 : 77} dominantBaseline="central" textAnchor="middle" fontSize={26}>{han}</text>}
  </g>
}

function CrateDrawing({ han = '唱片' }: { han?: string }) {
  return <g>
    <path d="M4 44L75 21L106 111L24 130L3 118Z" fill={ink('topShade')} />
    <path d="M3 44L24 130L3 118Z" fill={ink('top')} />
    {[0, 1, 2, 3, 4].map(i => <path key={i} d={`M${8 + i * 2} ${3 + i * 7}L${79 + i * 2} ${1 + i * 7}L${91 + i * 2} ${94 + i * 5}L${20 + i * 2} ${105 + i * 4}Z`} fill={ink(i % 2 ? 'top' : 'row')} />)}
    <path d="M16 31L87 27L101 113L29 125Z" fill={ink('row')} />
    <path d="M16 31L87 27L92 60L21 65Z" fill={ink('sheet')} />
    <text className="bo-han bo-label-text" x="55" y="47" fontSize="30" textAnchor="middle" dominantBaseline="central" transform="rotate(-4 55 47)">{han}</text>
    <path d="M24 126L106 111V119L24 132L3 122V116Z" fill={ink('ink')} />
    <path d="M24 126v6" fill="none" />
  </g>
}

function KettleDrawing() {
  return <g>
    <path d="M31 44C28 1 79 0 80 44L70 46C72 15 40 12 41 45Z" fill={ink('ink')} />
    <path d="M32 40C24 49 22 58 23 67L9 54L1 47L3 62L23 78C29 99 72 101 89 83C104 65 90 42 78 38Z" fill={ink('ink')} />
    <path d="M4 50L12 57L9 64" fill={ink('topShade')} />
    <ellipse cx="57" cy="41" rx="25" ry="8" fill={ink('topShade')} stroke={ink('rule')} />
    <path d="M38 39Q56 20 76 39Q58 48 38 39Z" fill={ink('ink')} stroke={ink('rule')} />
    <ellipse cx="57" cy="30" rx="5" ry="4" fill={ink('top')} />
    <path d="M30 79Q51 97 79 82" fill="none" stroke={ink('rule')} />
  </g>
}

function LanternDrawing({ miniature = false }: { miniature?: boolean }) {
  return <g>
    <path d="M10 126L15 2L100 23L99 29L22 10L18 126Z" fill={ink('ink')} />
    <path d="M95 27L92 53" fill="none" stroke={ink('ink')} strokeWidth="3" />
    {!miniature && <g className="bo-halo" fill={ink('glow')}>
      <path d="M60 43Q37 62 45 93Q52 118 82 118Q116 117 124 91Q131 63 110 43Q85 35 60 43Z" stroke={ink('topShade')} strokeWidth="1.5" />
      <path d="M64 51Q47 67 53 88Q58 109 82 110Q109 109 116 88Q121 67 106 51Q84 43 64 51Z" stroke={ink('bed')} strokeWidth="1.5" />
    </g>}
    <path d="M68 59Q59 69 60 80Q62 98 82 102Q103 101 108 85Q111 70 101 59Z" fill={ink('warm')} />
    <path d="M72 61Q65 80 75 97M96 61Q104 80 94 98" fill="none" stroke={ink('rule')} />
    <ellipse cx="85" cy="58" rx="17" ry="4" fill={ink('warm')} />
    <path d="M78 53H93V57H78ZM77 102H94V107H77Z" fill={ink('ink')} />
    <path d="M85 108V117M82 116L79 131M85 116V132M88 116L91 130" fill="none" stroke={ink('warm')} strokeWidth="3" />
  </g>
}

function DeskDrawing() {
  return <g>
    <path d="M25 82L46 80V128L29 131Z" fill={ink('top')} />
    <path d="M135 73L155 70L149 116L133 119Z" fill={ink('top')} />
    <path d="M46 80L52 84V119L46 128ZM129 77L135 73L133 119L123 106Z" fill={ink('topShade')} />
    <path d="M43 111L131 101L132 108L43 120Z" fill={ink('topShade')} />
    <path d="M1 65L143 43L167 76L25 95Z" fill={ink('top')} />
    <path d="M1 65L25 95V101L1 72ZM25 95L167 76V82L25 101Z" fill={ink('topShade')} />
    <path d="M10 58L91 47L110 72L29 84Z" fill={ink('topShade')} />
    <path d="M29 84L110 72V79L29 91L10 65V58Z" fill={ink('top')} />
    <ellipse className="bo-desk-platter" cx="58" cy="64" rx="32" ry="15" fill={ink('jadeDeep')} />
    <ellipse cx="58" cy="64" rx="10" ry="5" fill={ink('sheet')} />
    <path d="M19 53L43 74L48 72L24 51Z" fill={ink('sheet')} />
    <path d="M44 74l5-2" stroke={ink('warm')} strokeWidth="3" />
    <g transform="translate(111 1) scale(.4)"><LanternDrawing miniature /></g>
  </g>
}

export function DeskObject({ kind, height = 96, han, steam = true }: { kind: ObjectKind; height?: number; han?: string; steam?: boolean }) {
  const sizes: Record<ObjectKind, [number, number]> = { crate: [112, 132], kettle: [100, 96], cup: [72, 96], single: [100, 96], desk: [168, 132], lantern: [120, 132] }
  const [w, h] = sizes[kind]
  const isCupRow = kind === 'cup' && height === 56
  const width = isCupRow ? 72 : height * w / h
  return <span className={`bo-object bo-object-${kind}`} style={{ width, height } as CSSProperties}>
    <Picture width={width} height={height} viewBox={isCupRow ? '0 40 72 56' : `0 0 ${w} ${h}`} name={kind} floor={kind === 'desk' ? 132 : height === 96 ? 88 : 56} axis={kind === 'desk' ? 'width' : 'height'}>
      <g className="bo-object-ink">
        {kind === 'crate' && <CrateDrawing han={han} />}
        {kind === 'kettle' && <KettleDrawing />}
        {kind === 'cup' && <CupDrawing han={han} steam={steam} />}
        {kind === 'single' && <>
          <path d="M17 70H80L92 94H9Z" fill={ink('ink')} />
          <path d="M17 70L9 94H92V89H15Z" fill={ink('topShade')} />
          <ellipse cx="50" cy="40" rx="47" ry="39" fill={ink('jadeDeep')} />
          <ellipse cx="50" cy="40" rx="18" ry="16" fill={ink('sheet')} />
          <text className="bo-han bo-label-text" x="50" y="40" fontSize="28" textAnchor="middle" dominantBaseline="central">问</text>
        </>}
        {kind === 'lantern' && <LanternDrawing />}
        {kind === 'desk' && <DeskDrawing />}
      </g>
    </Picture>
    <svg className="bo-object-ground" aria-hidden="true" width={width * 1.2} height={height * .18} viewBox={`0 0 ${width * 1.2} ${height * .18}`}><ellipse cx={width * .6} cy={height * .09} rx={width * .6} ry={height * .09} /></svg>
  </span>
}

export function Bamboo({ height = 280, progress = .4 }: { height?: number; progress?: number }) {
  const place = 28 + progress * (height - 56)
  return <Picture width={120} height={height} name="bamboo" floor={56}>
    {[0, 1, 2, 3].map(i => <path key={i} d={`M72 ${i * height / 4 + 1.5}Q69 ${i * height / 4 + height / 8} 72 ${(i + 1) * height / 4 - 1.5}H84Q81 ${i * height / 4 + height / 8} 84 ${i * height / 4 + 1.5}Z`} fill={ink('jadeDeep')} stroke="none" />)}
    <g className="bo-leaves" transform={`translate(77 ${place})`} fill={ink('jade')} stroke="none">
      <path d="M0 0Q-35-32-64-17Q-30-9 0 0ZM0 0Q-41-4-53 31Q-22 19 0 0ZM0 0Q19-31 36-41Q34-12 0 0Z" />
    </g>
  </Picture>
}

export function NeedlePlace({ progress }: { progress: number }) {
  const tipX = 60 + 15 * Math.cos(22 * Math.PI / 180), tipY = 15 * Math.sin(22 * Math.PI / 180)
  const distance = Math.hypot(72, -74), radius = 48 * (.97 - .31 * progress), lever = Math.hypot(tipX, tipY)
  const angle = Math.atan2(74, -72) - Math.acos((distance ** 2 + lever ** 2 - radius ** 2) / (2 * distance * lever)) - Math.atan2(tipY, tipX)
  return <span className="bo-needle-place">
    <span className="bo-place-disc"><Disc size={96} /></span>
    <Picture width={166} height={160} name="playing arm" floor={64} axis="width" className="bo-place-arm"><g transform={`translate(120 14) rotate(${angle * 180 / Math.PI}) translate(-32 -22)`}><ArmDrawing length={110} /></g></Picture>
  </span>
}

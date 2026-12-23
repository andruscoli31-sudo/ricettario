/** Ogni piatto diventa una composizione geometrica. I toni arrivano dalla cucina, con le variabili CSS --g1…--g4. */
import type { ReactNode } from 'react'
import { caso } from '../../comune/piatti.tsx'

const G1 = 'var(--g1)', G2 = 'var(--g2)', G3 = 'var(--g3)', G4 = 'var(--g4)'
const griglia = (col: number, rig: number, f: (x: number, y: number, i: number) => ReactNode) =>
  Array.from({ length: col * rig }, (_, i) => f(i % col, Math.floor(i / col), i))

/** Ceci: cerchi e mezzi cerchi in griglia. */
function Hummus() {
  const c = caso(8)
  return <>{griglia(5, 6, (x, y, i) => {
    const k = c(), cx = x * 80 + 40, cy = y * 80 + 40
    return (
      <g key={i} transform={`translate(${cx} ${cy}) rotate(${Math.floor(c() * 4) * 90})`}>
        <rect x="-40" y="-40" width="80" height="80" fill={(x + y) % 2 ? G2 : G1} />
        {k < 0.45 ? <circle r="33" fill={k < 0.2 ? G4 : G3} />
          : k < 0.8 ? <path d="M-40 0a40 40 0 0 1 80 0Z" fill={k < 0.6 ? G4 : G3} />
          : <><circle r="33" fill={G4} /><circle r="15" fill={G1} /></>}
      </g>
    )
  })}</>
}
/** Tofu: cubi in assonometria. */
function Mapo() {
  const L = 50, H = 28.87
  return <>{Array.from({ length: 7 }, (_, y) => Array.from({ length: 6 }, (_, x) => {
    const cx = x * L * 2 + (y % 2 ? L : 0) - 25, cy = y * H * 3
    const vuoto = (x * 3 + y * 5) % 7 === 0
    return (
      <g key={`${x}-${y}`} transform={`translate(${cx} ${cy})`}>
        <path d={`M0 0 ${L} ${-H} 0 ${-2 * H} ${-L} ${-H}Z`} fill={vuoto ? G3 : G4} />
        <path d={`M0 0V${2 * H}L${-L} ${H}V${-H}Z`} fill={vuoto ? G2 : G3} />
        <path d={`M0 0V${2 * H}L${L} ${H}V${-H}Z`} fill={vuoto ? G1 : G2} />
      </g>
    )
  }))}</>
}
/** Focaccia: fossette in file sfalsate, con qualche ago di rosmarino. */
function Focaccia() {
  return <>
    <rect width="400" height="480" fill={G2} />
    {griglia(5, 7, (x, y, i) => {
      const cx = x * 92 + (y % 2 ? 46 : 0), cy = y * 74 + 18
      return <g key={i}><ellipse cx={cx} cy={cy} rx="38" ry="29" fill={G1} /><path d={`M${cx - 38} ${cy}a38 29 0 0 0 76 0Z`} fill={i % 3 ? G3 : G4} /></g>
    })}
    {griglia(4, 5, (x, y, i) => i % 3 === 0 && (
      <path key={`r${i}`} transform={`translate(${x * 104 + 46} ${y * 104 + 54}) rotate(${i * 37})`} stroke={G4} strokeWidth="7" strokeLinecap="round" d="M-24 0h48M-10 0l-10-14M4 0l-10 14M14 0l10-14" />
    ))}
  </>
}
/** Tortilla: un disco a cerchi concentrici, con uno spicchio spostato. */
function Tortilla() {
  const settore = 'M0 0 173 -100A200 200 0 0 1 173 100Z'
  return <>
    <rect width="400" height="480" fill={G1} />
    <g transform="translate(176 244)">
      <circle r="200" fill={G3} /><circle r="158" fill={G4} /><circle r="112" fill={G3} /><circle r="64" fill={G2} />
      <path d={settore} fill={G1} />
      <g transform="translate(48 0)"><path d={settore} fill={G4} /><path d="M0 0 137-79A158 158 0 0 1 137 79Z" fill={G2} /><path d="M0 0 97-56A112 112 0 0 1 97 56Z" fill={G4} /></g>
    </g>
  </>
}
/** Mango e riso: fette curve sopra, chicchi sotto. */
function Mango() {
  const c = caso(21)
  return <>
    <rect width="400" height="480" fill={G1} />
    {[0, 1, 2, 3, 4].map((i) => <path key={i} transform={`translate(0 ${i * 52 - 6})`} d="M-10 60C90-50 310-50 410 60 310 20 90 20-10 60Z" fill={i % 2 ? G4 : G3} />)}
    <rect y="288" width="400" height="192" fill={G2} />
    {griglia(9, 5, (x, y, i) => <rect key={i} x="-17" y="-7.5" width="34" height="15" rx="7.5" fill={c() < 0.25 ? G4 : G1} transform={`translate(${x * 48 + (y % 2 ? 24 : 6)} ${310 + y * 40}) rotate(${Math.round(c() * 160 - 80)})`} />)}
  </>
}

const DISEGNI: Record<string, () => ReactNode> = {
  hummus: Hummus, 'mapo-tofu': Mapo, 'focaccia-in-teglia': Focaccia, 'tortilla-de-patatas': Tortilla, 'riso-mango-e-cocco': Mango,
}
export function Geometria({ id }: { id: string }) {
  const D = DISEGNI[id] ?? Hummus
  return <svg className="geometria" viewBox="0 0 400 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><D /></svg>
}

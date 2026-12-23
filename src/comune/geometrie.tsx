/** Un motivo geometrico per ogni cucina. I toni arrivano dalle variabili CSS --g1…--g4 (src/stile/cucine.css). */
import { memo, type ReactNode } from 'react'
import { caso } from './piatti.tsx'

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


/** Motivi a piastrelle: ogni funzione disegna un quadrato 80 × 80 centrato sullo zero. */
type Piastrella = (x: number, y: number, i: number) => ReactNode
const Q = (f: string) => <rect x="-40.5" y="-40.5" width="81" height="81" fill={f} />
const piastrelle = (f: Piastrella, fondo = G1) => () => <><rect width="400" height="480" fill={fondo} />{griglia(5, 6, (x, y, i) => <g key={i} transform={`translate(${x * 80 + 40} ${y * 80 + 40})`}>{f(x, y, i)}</g>)}</>

const francia = piastrelle((x, y) => <g transform={`rotate(${((x + y * 2) % 4) * 90})`}>{Q((x + y) % 2 ? G2 : G1)}<path d="M-40 40A80 80 0 0 1 40-40V40Z" fill={G4} /><path d="M-10 40A50 50 0 0 1 40-10V40Z" fill={G3} /></g>)
const grecia = piastrelle((_, y) => <>{Q(y % 2 ? G4 : G1)}<path d="M-40-26H26V26H-14V-2H6" fill="none" stroke={y % 2 ? G2 : G4} strokeWidth="13" /></>)
const turchia = piastrelle((x, y) => <>{Q((x + y) % 2 ? G1 : G2)}<path d="M0 34C-30 20-26-14-14-32L0-14 14-32C26-14 30 20 0 34Z" fill={(x + y) % 2 ? G3 : G4} /><path d="M0 24C-10 14-8 0 0-6 8 0 10 14 0 24Z" fill={G1} /></>)
const maghreb = piastrelle((x, y) => <>{Q(G4)}<rect x="-27" y="-27" width="54" height="54" fill={(x + y) % 2 ? G2 : G1} /><rect x="-27" y="-27" width="54" height="54" fill={(x + y) % 2 ? G2 : G1} transform="rotate(45)" /><rect x="-13" y="-13" width="26" height="26" fill={G3} transform="rotate(45)" /></>)
const india = piastrelle((x, y) => <>{Q((x + y) % 2 ? G1 : G2)}{[0, 45, 90, 135, 180, 225, 270, 315].map((g) => <path key={g} d="M0 0C-12-14-8-30 0-37 8-30 12-14 0 0Z" fill={g % 90 ? G3 : G4} transform={`rotate(${g})`} />)}<circle r="8" fill={G1} /></>)
const giappone = () => <><rect width="400" height="480" fill={G1} />{Array.from({ length: 13 }, (_, y) => Array.from({ length: 6 }, (_, x) => <g key={`${x}-${y}`} transform={`translate(${x * 80 + (y % 2 ? 40 : 0)} ${y * 40 + 20})`}><circle r="40" fill={G4} /><circle r="31" fill={G2} /><circle r="22" fill={G4} /><circle r="13" fill={(x + y) % 5 ? G1 : G3} /></g>))}</>
const corea = () => <>{Array.from({ length: 16 }, (_, i) => <rect key={i} x="0" y={i * 30} width="400" height="31" fill={[G1, G4, G2, G3, G1, G3, G4, G2][i % 8]} />)}<rect x="130" width="140" height="480" fill={G1} />{Array.from({ length: 8 }, (_, i) => <circle key={i} cx="200" cy={i * 60 + 30} r="22" fill={i % 2 ? G3 : G4} />)}</>
const vietnam = piastrelle((x, y) => <>{Q((x + y) % 2 ? G2 : G1)}<path d="M-36 22 0-28 36 22Q0 36-36 22Z" fill={(x + y) % 2 ? G4 : G3} /><path d="M-18 10Q0 17 18 10M-9-6Q0-2 9-6" stroke={G1} strokeWidth="4" fill="none" /></>)
const messico = piastrelle((_, y) => <>{Q(y % 2 ? G1 : G2)}<path d="M-40 40V20H-24V4H-8V-12H8V4H24V20H40V40Z" fill={y % 2 ? G3 : G4} /><rect x="-7" y="18" width="14" height="14" fill={G1} /></>)
const peru = piastrelle((x, y) => <>{Q((x + y) % 2 ? G1 : G2)}<path d="M-12-36H12V-12H36V12H12V36H-12V12H-36V-12H-12Z" fill={(x + y) % 2 ? G3 : G4} /><rect x="-10" y="-10" width="20" height="20" fill={(x + y) % 2 ? G2 : G1} /></>)
const brasile = piastrelle((x, y) => <g transform={`rotate(${(x + y) % 2 ? 90 : 0})`}>{Q((x + y) % 2 ? G1 : G2)}<path d="M-38 38C-44-14-14-44 38-38 44 14 14 44-38 38Z" fill={(x + y) % 2 ? G2 : G3} /><path d="M-32 32 28-28M-10 10V-14M-10 10H14M6-6V-24M6-6H24" stroke={G4} strokeWidth="5" strokeLinecap="round" /></g>)
const africaOccidentale = piastrelle((x, y) => (x + y) % 2 ? <>{[0, 1, 2, 3].map((k) => <rect key={k} x="-40.5" y={-40 + k * 20} width="81" height="20.5" fill={[G1, G3, G2, G4][k]} />)}</> : <>{Q(G2)}<path d="M-40-40H40L0 0ZM-40 40H40L0 0Z" fill={G3} /><path d="M-16 0 0-16 16 0 0 16Z" fill={G1} /></>)
const etiopia = piastrelle((x, y) => <>{Q((x + y) % 2 ? G1 : G2)}<path d="M-9-36H9V-9H36V9H9V36H-9V9H-36V-9H-9Z" fill={G4} /><path d="M0-22 22 0 0 22-22 0Z" fill="none" stroke={G3} strokeWidth="8" /></>)
const ungheria = piastrelle((x, y) => <>{Q((x + y) % 2 ? G4 : G1)}{[0, 90, 180, 270].map((g) => <path key={g} d="M0-4C-20-14-22-34-9-36-3-37 0-32 0-29 0-32 3-37 9-36 22-34 20-14 0-4Z" fill={(x + y) % 2 ? G2 : G3} transform={`rotate(${g})`} />)}<circle r="7" fill={(x + y) % 2 ? G3 : G4} /></>)
const regnoUnito = () => <><rect width="400" height="480" fill={G1} />{[0, 1, 2, 3].map((i) => <g key={i}><rect x={i * 120 - 10} width="50" height="480" fill={G2} opacity=".75" /><rect y={i * 120 + 10} width="400" height="50" fill={G2} opacity=".75" /></g>)}{[0, 1, 2, 3].map((i) => <g key={i}><rect x={i * 120 + 60} width="8" height="480" fill={G3} /><rect y={i * 120 + 80} width="400" height="8" fill={G3} /><rect x={i * 120 + 13} width="4" height="480" fill={G4} /><rect y={i * 120 + 33} width="400" height="4" fill={G4} /></g>)}</>
const statiUniti = piastrelle((x, y) => <>{Q((x + y) % 2 ? G4 : G1)}<path d="M-40-40 0-20 40-40 20 0 40 40 0 20-40 40-20 0Z" fill={(x + y) % 2 ? G2 : G3} /><rect x="-13" y="-13" width="26" height="26" fill={(x + y) % 2 ? G3 : G4} transform="rotate(45)" /></>)
const nord = piastrelle((x, y) => <>{Q((x + y) % 2 ? G2 : G1)}<path d="M0-36 9-9 36 0 9 9 0 36-9 9-36 0-9-9Z" fill={G4} /><circle r="7" fill={G3} /></>)
const isole = piastrelle((x, y) => <>{Q((x + y) % 2 ? G1 : G2)}<path d="M-40 10Q-20-20 0 10T40 10V40H-40Z" fill={G3} /><path d="M-40 26Q-20-4 0 26T40 26V40H-40Z" fill={G4} /></>)
const persia = piastrelle((x, y) => <>{Q((x + y) % 2 ? G2 : G1)}<path d="M0-38 11-11 38 0 11 11 0 38-11 11-38 0-11-11Z" fill={G3} transform="rotate(45)" /><path d="M0 24C-22 12-18-10 0-26 18-10 22 12 0 24Z" fill={G4} /><circle cy="4" r="7" fill={G1} /></>)

const MOTIVI: Record<string, () => ReactNode> = {
  levante: Hummus, cina: Mapo, italia: Focaccia, spagna: Tortilla, thailandia: Mango,
  francia, grecia, turchia, maghreb, india, giappone, corea, vietnam, messico, peru, brasile, 'africa-occidentale': africaOccidentale,
  etiopia, ungheria, 'regno-unito': regnoUnito, 'stati-uniti': statiUniti, scandinavia: nord, caraibi: isole, indonesia: isole, iran: persia,
}
export const Geometria = memo(function Geometria({ cucina }: { cucina: string }) {
  const M = MOTIVI[cucina] ?? Hummus
  return <svg className="geometria" viewBox="0 0 400 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><M /></svg>
})

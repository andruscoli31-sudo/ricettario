/** Illustrazioni originali dei piatti, visti dall'alto. Riquadro 400 × 400. */
import type { ReactNode } from 'react'

/** Numeri pseudo-casuali sempre uguali: il disegno non cambia a ogni apertura. */
export function caso(seme: number) {
  let s = seme
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
}
const r1 = (n: number) => Math.round(n * 10) / 10

/** Punti distribuiti in un cerchio senza sovrapporsi troppo. */
function sparsi(n: number, cx: number, cy: number, raggio: number, minimo: number, seme: number) {
  const c = caso(seme)
  const punti: { x: number; y: number; g: number }[] = []
  for (let i = 0; i < n * 40 && punti.length < n; i++) {
    const a = c() * Math.PI * 2, d = Math.sqrt(c()) * raggio
    const p = { x: r1(cx + Math.cos(a) * d), y: r1(cy + Math.sin(a) * d), g: Math.round(c() * 360) }
    if (punti.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > minimo)) punti.push(p)
  }
  return punti
}

function Piatto({ r = 178, bordo, dentro, filo }: { r?: number; bordo: string; dentro: string; filo?: string }) {
  return (
    <>
      <circle cx="204" cy="212" r={r} fill="#000" opacity=".14" />
      <circle cx="200" cy="200" r={r} fill={bordo} />
      {filo && <circle cx="200" cy="200" r={r - 9} fill="none" stroke={filo} strokeWidth="5" />}
      <circle cx="200" cy="200" r={r - 26} fill={dentro} />
    </>
  )
}
const Fogliolina = ({ x, y, g, s = 1, c = '#2f7d3b' }: { x: number; y: number; g: number; s?: number; c?: string }) => (
  <path transform={`translate(${x} ${y}) rotate(${g}) scale(${s})`} fill={c}
    d="M0 9C-3 5-9 6-10 1c-1-4 3-5 5-4-1-4 1-8 5-8s6 4 5 8c2-1 6 0 5 4-1 5-7 4-10 8Z" />
)

function Hummus() {
  return (
    <>
      <Piatto bordo="#2b6f8f" dentro="#f7f3e8" filo="#f7f3e8" />
      <path fill="#e3c48c" d="M200 66c58-4 118 34 130 92 12 60-14 124-72 152-56 26-128 12-162-38-36-52-34-122 6-166 26-28 60-38 98-40Z" />
      <path fill="#efd7a8" d="M204 82c50 0 98 32 108 82 9 50-14 104-62 126-48 20-106 8-136-34-28-42-26-102 8-136 22-24 50-38 82-38Z" />
      <path fill="none" stroke="#d3ae6f" strokeWidth="9" strokeLinecap="round" d="M150 128c44-34 118-20 136 36 15 48-18 98-70 104-46 5-84-28-82-70 2-36 34-62 68-56 30 5 48 34 38 60-8 20-32 28-48 14" />
      <path fill="#b9a51f" opacity=".85" d="M208 156c30 0 54 20 52 48-3 28-26 42-52 40-28-2-46-22-44-46 2-26 20-42 44-42Z" />
      <path fill="#d6c543" d="M196 172c14-8 40-4 48 12-12-6-32-8-48-12Z" />
      {sparsi(9, 206, 202, 36, 17, 11).map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.g})`}><ellipse rx="11" ry="10" fill="#d99a3d" /><path d="M-6-3Q0-8 6-3" stroke="#f3c878" strokeWidth="3" fill="none" strokeLinecap="round" /></g>
      ))}
      {sparsi(46, 200, 196, 118, 9, 5).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={i % 3 ? 2 : 3} fill="#b5402a" />)}
      {sparsi(9, 200, 198, 102, 34, 23).map((p, i) => <Fogliolina key={i} {...p} s={1.1} />)}
    </>
  )
}

function Mapo() {
  return (
    <>
      <Piatto bordo="#20333f" dentro="#a32414" filo="#3d5a6a" />
      <path fill="#c43a1d" d="M110 130c40-44 130-52 176 0 40 46 34 124-14 158-50 34-130 24-164-24-28-42-28-98 2-134Z" />
      <path fill="#e2622a" opacity=".7" d="M96 220c10 44 50 78 98 80-40-10-74-40-98-80ZM300 150c14 24 18 60 4 90 2-32 0-62-4-90Z" />
      {sparsi(24, 200, 200, 126, 42, 9).map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.g % 70 - 35})`}>
          <rect x="-19" y="-15" width="40" height="38" rx="8" fill="#7d160c" opacity=".55" />
          <rect x="-20" y="-20" width="40" height="38" rx="8" fill="#ecd9bd" />
          <rect x="-20" y="-20" width="40" height="30" rx="8" fill="#fff6e6" />
          {i % 2 === 0 && <path d="M-20 4c10-6 20 6 40-3v9a8 8 0 0 1-8 8h-24a8 8 0 0 1-8-8Z" fill="#d44a22" opacity=".55" />}
        </g>
      ))}
      {sparsi(40, 200, 200, 138, 17, 31).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={3 + (i % 3) * 1.6} fill="#5a1d10" />)}
      {sparsi(17, 200, 200, 120, 30, 47).map((p, i) => (
        <ellipse key={i} cx={p.x} cy={p.y} rx="9" ry="7" transform={`rotate(${p.g} ${p.x} ${p.y})`} fill="none" stroke={i % 3 ? '#5fa53a' : '#b9d98a'} strokeWidth="5" />
      ))}
    </>
  )
}

function Focaccia() {
  const fossette: ReactNode[] = []
  const c = caso(77)
  for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) {
    const px = r1(72 + x * 51 + (y % 2 ? 12 : -4) + c() * 12), py = r1(104 + y * 48 + c() * 12)
    if (px > 340) continue
    fossette.push(
      <g key={`${x}-${y}`}>
        <ellipse cx={px} cy={py + 2} rx="18" ry="14" fill="#f4c56c" /><ellipse cx={px} cy={py} rx="16" ry="12" fill="#cf8a2c" /><ellipse cx={px} cy={py + 3} rx="12" ry="7.5" fill="#d99c38" />
        <path d={`M${px - 5} ${py + 6}q5 3 10 0`} stroke="#f9e08e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </g>)
  }
  return (
    <>
      <rect x="20" y="54" width="368" height="308" rx="30" fill="#000" opacity=".14" />
      <rect x="16" y="44" width="368" height="308" rx="30" fill="#3b4348" /><rect x="28" y="56" width="344" height="284" rx="22" fill="#566168" />
      <path fill="#c97a24" d="M50 68c40-8 90 2 150 0s110-6 146 2c16 6 18 30 16 62s4 76 0 128c-2 40 0 60-18 66-40 8-100 0-150 2s-108 6-144-2c-18-8-14-40-14-76s-4-70 0-112c2-36-4-62 14-70Z" />
      <path fill="#e7a945" d="M62 80c40-6 86 2 140 0s98-4 130 2c14 4 14 26 12 56s4 68 0 114c-2 36 0 56-14 60-38 6-90 0-134 2s-98 4-130-2c-14-6-12-36-12-68s-4-62 0-100c2-34-6-58 8-64Z" />
      {fossette}
      {sparsi(20, 200, 200, 128, 32, 13).map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.g})`} stroke={i % 2 ? '#2f6b35' : '#4b8a3f'} strokeWidth="4" strokeLinecap="round"><path d="M-10 0H10M-4 0l-5-7M2 0l-4 8M6 0l4-7" /></g>
      ))}
      {sparsi(46, 200, 200, 138, 14, 99).map((p, i) => <rect key={i} x={p.x} y={p.y} width="5" height="5" rx="1" fill="#fff" transform={`rotate(${p.g} ${p.x} ${p.y})`} />)}
    </>
  )
}

function Tortilla() {
  return (
    <>
      <Piatto bordo="#f3efe6" dentro="#ffffff" filo="#2450a0" />
      <path fill="#c98414" d="M200 200 322 254A134 134 0 1 1 330 168Z" transform="translate(0 6)" />
      <path fill="#f2b62c" d="M200 196 318 248A130 130 0 1 1 326 164Z" />
      <path fill="#db8a1c" opacity=".75" d="M120 120c30-26 76-30 96-12s-14 30-44 34-30 30-54 22-20-26 2-44ZM214 232c26-10 60 0 62 22s-28 44-58 46-46-12-44-32 18-28 40-36ZM102 200c14-6 34 4 34 24s-10 34-24 30-26-46-10-54Z" />
      <path fill="#a9590f" opacity=".6" d="M140 128c16-12 44-14 50-6s-16 14-32 18-30 0-18-12ZM214 252c14-6 36 0 36 12s-24 20-40 18-14-24 4-30ZM250 128c12-4 30 6 30 18s-20 10-30 2-10-16 0-20Z" />
      <g transform="translate(26 6)">
        <path fill="#c98414" d="M208 210 322 172a126 126 0 0 1-4 82Z" transform="translate(0 7)" />
        <path fill="#fbdc7c" d="M208 210 322 172a126 126 0 0 1-4 82Z" />
        <path fill="#fff3c4" d="m240 204 76-24c4 10 5 20 5 28l-81 2ZM240 215l80 1c0 10-2 18-4 26l-74-23Z" />
        <path stroke="#e2ab2f" strokeWidth="3" d="m262 200-3 16M284 194l-2 20M304 188v24M262 220l3 8M284 220l2 14M302 219v20" />
      </g>
    </>
  )
}

function Mango() {
  const c = caso(15)
  const chicchi = Array.from({ length: 150 }, (_, i) => {
    const a = c() * Math.PI * 2, d = Math.sqrt(c())
    return <ellipse key={i} cx={r1(142 + Math.cos(a) * d * 66)} cy={r1(212 + Math.sin(a) * d * 82)} rx="10" ry="5" fill={i % 3 ? '#ffffff' : '#e9e6da'} transform={`rotate(${Math.round(c() * 180)} ${r1(142 + Math.cos(a) * d * 66)} ${r1(212 + Math.sin(a) * d * 82)})`} />
  })
  return (
    <>
      <Piatto bordo="#176b57" dentro="#1f8a6e" filo="#7cc4a4" />
      <ellipse cx="144" cy="218" rx="78" ry="94" fill="#d8d3c2" /><ellipse cx="142" cy="212" rx="75" ry="90" fill="#f4f1e6" />
      {chicchi}
      <path fill="#fffdf4" d="M96 160c24-22 74-24 92 2 10 18-8 26-6 44s14 30 0 42-26-6-42 0-28 18-40 4 4-30-2-46-18-30-2-46Z" />
      {sparsi(24, 142, 206, 44, 11, 61).map((p, i) => <ellipse key={i} cx={p.x} cy={p.y} rx="4" ry="2.4" fill={i % 2 ? '#c89a4a' : '#7a5a2a'} transform={`rotate(${p.g} ${p.x} ${p.y})`} />)}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i} transform={`translate(${246 + i * 3} ${116 + i * 33}) rotate(${-16 + i * 6})`}>
          <path d="M-34 6C-22-20 34-26 66 2 42 26-10 30-34 6Z" fill="#c96f06" transform="translate(0 6)" />
          <path d="M-34 6C-22-20 34-26 66 2 42 26-10 30-34 6Z" fill={i % 2 ? '#ffb01f' : '#ffa30f'} />
          <path d="M-18 0C0-12 30-14 48-2" stroke="#ffd672" strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>
      ))}
    </>
  )
}

const DISEGNI: Record<string, () => ReactNode> = {
  hummus: Hummus, 'mapo-tofu': Mapo, 'focaccia-in-teglia': Focaccia, 'tortilla-de-patatas': Tortilla, 'riso-mango-e-cocco': Mango,
}

export function PiattoIllustrato({ id, className }: { id: string; className?: string }) {
  const Disegno = DISEGNI[id]
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true">
      {Disegno ? <Disegno /> : <Piatto bordo="#dfe5dc" dentro="#ffffff" />}
    </svg>
  )
}

/** Disegna un piatto dalla sua descrizione (vedi src/logica/disegno.ts). Riquadro 400 × 400. */
import { memo, useId, type ReactNode } from 'react'
import { leggiDisegno, tono, type Disegno, type Strato } from '../logica/disegno.ts'
import { DISEGNI, caso, sparsi } from './piatti.tsx'

const BLOB = 'M4-118C62-122 112-74 118-14 124 50 78 112 14 118-54 124-112 78-118 12-124-54-62-114 4-118Z'

/** Grandezza di base di ogni pezzo: serve anche a distribuirli senza sovrapporli troppo. */
const MISURA: Partial<Record<Strato['tipo'], number>> = {
  cubi: 30, dischi: 40, fette: 40, spicchi: 58, foglie: 20, strisce: 34, palline: 28, punti: 7, anelli: 22, pezzi: 40,
  scaglie: 24, fagioli: 24, gamberi: 50, macchie: 40, gocce: 16, triangoli: 74, rotolini: 74, uova: 62,
}

function Pezzo({ tipo, a, b, i }: { tipo: Strato['tipo']; a: string; b: string; i: number }): ReactNode {
  const scuro = tono(a, -0.22)
  switch (tipo) {
    case 'cubi': return <><rect x="-15" y="-13" width="30" height="30" rx="5" fill={scuro} /><rect x="-15" y="-16" width="30" height="27" rx="5" fill={a} /><path d="M-9-10h12" stroke={b} strokeWidth="4" strokeLinecap="round" /></>
    case 'dischi': return <><circle cy="3" r="20" fill={scuro} /><circle r="20" fill={a} /><circle r="15" fill={b} />{[0, 72, 144, 216, 288].map((g) => <ellipse key={g} cx="0" cy="-8" rx="1.6" ry="3" fill={a} transform={`rotate(${g})`} />)}</>
    case 'fette': return <><path d="M-20 0a20 20 0 0 1 40 0Z" fill={a} /><path d="M-15-1a15 15 0 0 1 30 0Z" fill={b} /></>
    case 'spicchi': return <><path d="M-28 6Q0-26 28 6 0 24-28 6Z" fill={a} /><path d="M-21 5Q0-16 21 5Z" fill={b} /><path d="M-10 0-6 5M0-4V5M10 0 6 5" stroke={a} strokeWidth="2" /></>
    case 'foglie': return <><path d="M0 11C-9 7-11-4 0-13 11-4 9 7 0 11Z" fill={a} /><path d="M0 9V-8" stroke={b} strokeWidth="1.6" strokeLinecap="round" /></>
    case 'strisce': return <><path d={i % 2 ? 'M-20 3Q0-9 20 3' : 'M-20-2Q0 9 20-2'} stroke={scuro} strokeWidth="9" strokeLinecap="round" fill="none" transform="translate(0 2)" /><path d={i % 2 ? 'M-20 3Q0-9 20 3' : 'M-20-2Q0 9 20-2'} stroke={a} strokeWidth="8" strokeLinecap="round" fill="none" /></>
    case 'palline': return <><circle cy="2" r="14" fill={scuro} /><circle r="13.5" fill={a} /><path d="M-7-4Q-3-10 4-8" stroke={b} strokeWidth="3.4" strokeLinecap="round" fill="none" /></>
    case 'punti': return <circle r={2.2 + (i % 3) * 0.9} fill={a} />
    case 'anelli': return <ellipse rx="10" ry="8.5" fill="none" stroke={a} strokeWidth="5" />
    case 'pezzi': return <><path d="M-18-6C-14-20 6-20 16-11 24-2 17 15 4 17-10 20-22 8-18-6Z" fill={scuro} transform="translate(0 4)" /><path d="M-18-6C-14-20 6-20 16-11 24-2 17 15 4 17-10 20-22 8-18-6Z" fill={a} /><path d="M-10-6Q-2-13 8-8" stroke={b} strokeWidth="4" strokeLinecap="round" fill="none" /></>
    case 'scaglie': return <path d="M-12 3-3-6 13-3 5 5Z" fill={a} />
    case 'fagioli': return <><path d="M-13-1C-13-11 13-11 13-1 13 8 5 9 0 5-5 9-13 8-13-1Z" fill={a} /><path d="M-7-4Q0-8 6-4" stroke={b} strokeWidth="2.6" strokeLinecap="round" fill="none" /></>
    case 'gamberi': return <><path d="M17 12C24-10 4-24-12-16-24-9-22 8-10 12" fill="none" stroke={a} strokeWidth="14" strokeLinecap="round" /><path d="M14 0 22-4M8-11 13-18M-3-15-4-23M-14-10-20-16" stroke={b} strokeWidth="3" strokeLinecap="round" /><path d="M17 12 26 20M17 12 14 23" stroke={a} strokeWidth="6" strokeLinecap="round" /></>
    case 'macchie': return <path d={i % 2 ? 'M-20-3C-14-17 8-16 17-7 24 4 9 15-3 13-16 13-25 8-20-3Z' : 'M-17 4C-21-9-6-18 6-14 20-12 22 4 13 11 2 18-13 14-17 4Z'} fill={a} />
    case 'uova': return <><path d="M-29-4C-24-27 12-30 25-12 36 8 15 30-6 26-28 27-35 12-29-4Z" fill={a} /><circle r="12" fill={b} cy="1" /><path d="M-6-3Q-2-8 4-6" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity=".8" /></>
    case 'gocce': return <><circle r="8" fill={a} opacity=".6" /><path d="M-4-3Q-1-6 3-4" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity=".8" /></>
    case 'triangoli': return <><path d="M-34 20 0-30 34 20Q0 34-34 20Z" fill={scuro} transform="translate(0 4)" /><path d="M-34 20 0-30 34 20Q0 34-34 20Z" fill={a} /><path d="M-16 12Q0 18 16 12M-9-4Q0 0 9-4" stroke={b} strokeWidth="4" strokeLinecap="round" fill="none" /></>
    case 'rotolini': return <><rect x="-37" y="-13" width="74" height="30" rx="14" fill={scuro} /><rect x="-37" y="-16" width="74" height="30" rx="14" fill={a} /><path d="M-24-5H-6M4-5H24" stroke={b} strokeWidth="7" strokeLinecap="round" opacity=".85" /></>
    default: return null
  }
}

function StratoDisegnato({ s, seme, lato }: { s: Strato; seme: number; lato: number }): ReactNode {
  const a = s.colore, b = s.secondo ?? tono(a, 0.45)
  if (s.tipo === 'salsa') return <g transform={`scale(${s.scala * lato / 128})`}><path d={BLOB} fill={a} /><path d="M-82-46C-62-82-24-98 14-96" stroke={tono(a, 0.3)} strokeWidth="9" strokeLinecap="round" fill="none" opacity=".7" /></g>
  if (s.tipo === 'ricciolo') return <path transform={`scale(${s.scala * lato / 140})`} d="M-58-30C-30-76 44-70 62-18 76 30 36 76-14 68-58 60-68 12-42-14-18-36 26-24 28 6 28 26 6 34-8 24" stroke={a} strokeWidth="15" strokeLinecap="round" fill="none" />
  if (s.tipo === 'cerchio') return <><circle r={lato * s.scala} cy="4" fill={tono(a, -0.2)} /><circle r={lato * s.scala} fill={a} /><path d={`M${-lato * s.scala * 0.6} ${-lato * s.scala * 0.35}Q${-lato * s.scala * 0.3} ${-lato * s.scala * 0.75} ${lato * s.scala * 0.2} ${-lato * s.scala * 0.72}`} stroke={b} strokeWidth={Math.max(3, lato * s.scala * 0.06)} strokeLinecap="round" fill="none" opacity=".8" /></>
  if (s.tipo === 'rotolo') return <g transform="rotate(-18)"><path d="M-112-30C-60-62 66-60 112-22 122 20 70 50 0 50-72 50-124 20-112-30Z" fill={tono(a, -0.18)} transform="translate(0 8)" /><path d="M-112-30C-60-62 66-60 112-22 122 20 70 50 0 50-72 50-124 20-112-30Z" fill={a} /><path d="M-84-14C-30-38 40-36 86-12" stroke={b} strokeWidth="12" strokeLinecap="round" fill="none" /></g>
  const c = caso(seme)
  if (s.tipo === 'riso') return Array.from({ length: s.quanti }, (_, i) => {
    const g = c() * Math.PI * 2, d = Math.sqrt(c()) * lato * 0.88
    return <ellipse key={i} rx={9 * s.scala} ry={4.6 * s.scala} fill={i % 3 ? a : b} transform={`translate(${Math.round(Math.cos(g) * d)} ${Math.round(Math.sin(g) * d)}) rotate(${Math.round(c() * 180)})`} />
  })
  if (s.tipo === 'pasta') return Array.from({ length: s.quanti }, (_, i) => {
    const r = lato * (0.25 + 0.62 * (i / s.quanti)), g = Math.round(c() * 360), k = 0.7 + c() * 0.25
    const d = `M${-r} 0C${-r} ${-r * k} ${r * 0.7} ${-r} ${r} ${r * 0.2}`
    return <g key={i} transform={`rotate(${g})`} fill="none" strokeLinecap="round"><path d={d} stroke={tono(a, -0.2)} strokeWidth={9 * s.scala} /><path d={d} stroke={i % 3 ? a : b} strokeWidth={6.5 * s.scala} /></g>
  })
  const misura = (MISURA[s.tipo] ?? 24) * s.scala
  const raggio = Math.max(18, lato * 0.93 - misura / 2)
  const minimo = Math.min(misura * 0.98, (raggio * 1.75) / Math.sqrt(s.quanti))
  return sparsi(s.quanti, 0, 0, raggio, minimo, seme).map((p, i) => (
    <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${['dischi', 'palline', 'cubi', 'cerchio'].includes(s.tipo) ? (p.g % 40) - 20 : p.g}) scale(${s.scala})`}>
      <Pezzo tipo={s.tipo} a={a} b={b} i={i} />
    </g>
  ))
}

function Stoviglia({ d, ritaglio, children }: { d: Disegno; ritaglio: string; children: ReactNode }) {
  const { bordo, fondo } = d, luce = tono(bordo, 0.25), ombra = tono(fondo, -0.1)
  if (d.stoviglia === 'bicchiere') return (
    <>
      <ellipse cx="204" cy="366" rx="92" ry="14" opacity=".16" />
      <clipPath id={ritaglio}><path d="M112 92H288L268 352Q200 366 132 352Z" /></clipPath>
      <path d="M100 40H300L276 356Q200 374 124 356Z" fill={bordo} opacity=".85" />
      <g clipPath={`url(#${ritaglio})`}><rect x="90" y="92" width="220" height="280" fill={fondo} /><g transform="translate(200 200)">{children}</g></g>
      <ellipse cx="200" cy="92" rx="88" ry="13" fill={tono(fondo, 0.3)} />
      <path d="M124 62 142 330" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity=".6" />
    </>
  )
  if (d.stoviglia === 'teglia' || d.stoviglia === 'tagliere') return (
    <>
      <rect x="22" y="58" width="364" height="304" rx="28" opacity=".16" /><rect x="18" y="48" width="364" height="304" rx="28" fill={bordo} />
      <clipPath id={ritaglio}><rect x="34" y="64" width="332" height="272" rx="18" /></clipPath>
      <g clipPath={`url(#${ritaglio})`}><rect x="34" y="64" width="332" height="272" fill={fondo} /><g transform="translate(200 200) scale(1.22 1)">{children}</g></g>
      <path d="M60 56H200" stroke={luce} strokeWidth="5" strokeLinecap="round" />
    </>
  )
  const manici = d.stoviglia === 'padella' ? <path d="m318 318 70 70" stroke={tono(bordo, -0.15)} strokeWidth="34" strokeLinecap="round" />
    : d.stoviglia === 'pentola' ? <path d="M12 172v56M388 172v56" stroke={tono(bordo, -0.15)} strokeWidth="24" strokeLinecap="round" /> : null
  const interno = d.stoviglia === 'piatto' ? 146 : 156
  return (
    <>
      <circle cx="205" cy="212" r="176" opacity=".16" />{manici}
      <circle cx="200" cy="200" r="176" fill={bordo} />
      <circle cx="200" cy="200" r="166" fill="none" stroke={luce} strokeWidth="4" />
      <clipPath id={ritaglio}><circle cx="200" cy="200" r={interno} /></clipPath>
      <g clipPath={`url(#${ritaglio})`}><circle cx="200" cy="200" r={interno} fill={d.stoviglia === 'piatto' ? ombra : tono(fondo, -0.18)} /><circle cx="200" cy="203" r={interno - 3} fill={fondo} /><g transform="translate(200 200)">{children}</g></g>
    </>
  )
}

/** Stessa parola, stesso disegno: il seme viene dall'ID. */
const semeDa = (id: string) => [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 2147483000, 7) + 1

export const Illustrazione = memo(function Illustrazione({ id, disegno, className }: { id: string; disegno?: string | undefined; className?: string }) {
  const ritaglio = useId()
  const AMano = DISEGNI[id]
  const d = disegno ? leggiDisegno(disegno) : null
  return (
    <svg viewBox="0 0 400 400" className={`illustrazione ${className ?? ''}`} aria-hidden="true">
      {d ? <Stoviglia d={d} ritaglio={ritaglio}>{d.strati.map((s, i) => <StratoDisegnato key={i} s={s} seme={semeDa(id + i)} lato={d.stoviglia === 'bicchiere' ? 112 : 142} />)}</Stoviglia>
        : AMano ? <AMano /> : <Stoviglia d={leggiDisegno('piatto:#cfd8d6:#ffffff')} ritaglio={ritaglio}>{null}</Stoviglia>}
    </svg>
  )
})

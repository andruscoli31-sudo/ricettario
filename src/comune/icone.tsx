import type { ReactNode, SVGProps } from 'react'

const crea = (disegno: ReactNode) => function Icona(p: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>{disegno}</svg>
  )
}
export const IconaCasa = crea(<><path d="M4 11.5 12 4l8 7.5" /><path d="M6 10v9h12v-9" /><path d="M10 19v-5h4v5" /></>)
export const IconaRicette = crea(<><path d="M12 6.5C10 5 7 4.6 4 5v13c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.5V5c-3-.4-6 0-8 1.5Z" /><path d="M12 6.5V19.5" /></>)
export const IconaAltro = crea(<><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>)
export const IconaCerca = crea(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>)
export const IconaOrologio = crea(<><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></>)
export const IconaCuore = crea(<path d="M12 20C5 15.5 3 11.8 3.6 8.6 4.3 5.2 9 3.6 12 7.6c3-4 7.7-2.4 8.4 1C21 11.8 19 15.5 12 20Z" />)
export const IconaMeno = crea(<path d="M6 12h12" />)
export const IconaPiu = crea(<path d="M6 12h12M12 6v12" />)
export const IconaIndietro = crea(<path d="M19 12H5m6-6-6 6 6 6" />)
export const IconaAvanti = crea(<path d="M5 12h14m-6-6 6 6-6 6" />)
export const IconaChiudi = crea(<path d="m6 6 12 12M18 6 6 18" />)
export const IconaAvviso = crea(<><path d="M12 4 2.8 19.5h18.4L12 4Z" /><path d="M12 10v4.5M12 17v.1" /></>)
export const IconaFuoco = crea(<path d="M12 3c.5 4 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.5 1.5-4 2-6 1 .8 1.7 1.8 2 3 1-2 1.8-4.5 1.5-8Z" />)
export const IconaFiltri = crea(<path d="M4 7h16M7 12h10M10 17h4" />)
export const IconaCappello = crea(<><path d="M7 14.5V19h10v-4.5" /><path d="M7 14.5A4 4 0 1 1 8 6.7a4.3 4.3 0 0 1 8 0 4 4 0 1 1 1 7.8Z" /></>)
export const IconaTermometro = crea(<><path d="M10 14V5.5a2 2 0 1 1 4 0V14a4 4 0 1 1-4 0Z" /><path d="M12 9v8" /></>)
export const IconaPausa = crea(<path d="M9 6v12M15 6v12" />)
export const IconaVia = crea(<path d="M8 5.5v13l10.5-6.5L8 5.5Z" />)
